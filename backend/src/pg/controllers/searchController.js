import { prisma } from '../../config/prisma.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

// Public, unauthenticated provider-discovery search over the Discovery*
// catalogue (backend/prisma/schema.prisma's "PUBLIC PROVIDER DISCOVERY
// CATALOGUE" section) — entirely separate from the authenticated
// User/DoctorProfile/Organization/LabTestCatalog models and their own
// public listing endpoints (doctorController.js/orgController.js/
// labController.js). Nothing here is fabricated: every row returned
// carries its own source/verificationStatus/lastVerifiedAt, queried
// straight from Postgres — there is no hardcoded provider array anywhere
// in this file.

function pagination(query, defaultLimit = 20) {
  const parsedLimit = parseInt(query.limit, 10);
  const limitNum = query.limit && Number.isFinite(parsedLimit) ? Math.max(1, Math.min(50, parsedLimit)) : defaultLimit;
  const parsedPage = parseInt(query.page, 10);
  const pageNum = query.page && Number.isFinite(parsedPage) ? Math.max(1, parsedPage) : 1;
  return { limitNum, pageNum, skip: (pageNum - 1) * limitNum, take: limitNum };
}

// Resolves whatever a caller typed ("Bangalore", "New Delhi", "mumbai") to
// exactly one DiscoveryCity row, matching canonicalName, displayName, or
// any alias, case-insensitively. Returns null if nothing matches — the
// caller must then show "unknown city" rather than silently searching
// every city (Part 13 of the spec).
async function resolveCity(cityInput) {
  if (!cityInput || !cityInput.trim()) return null;
  const needle = cityInput.trim();
  const cities = await prisma.discoveryCity.findMany({ where: { isActive: true } });
  const lower = needle.toLowerCase();
  return (
    cities.find((c) => c.canonicalName.toLowerCase() === lower) ||
    cities.find((c) => c.displayName.toLowerCase() === lower) ||
    cities.find((c) => c.aliases.some((a) => a.toLowerCase() === lower)) ||
    // Loose fallback: "Delhi, India" (location-picker format) or a
    // partial match like "Bombay" inside a longer typed string.
    cities.find((c) => lower.includes(c.displayName.toLowerCase())) ||
    cities.find((c) => c.aliases.some((a) => lower.includes(a.toLowerCase()))) ||
    null
  );
}

// GET /api/pg/discovery/cities — powers the Home page's location selector.
// Always real DB rows; adding a city later is a data insert, never a
// frontend change (Part 2/13 of the spec).
export const listDiscoveryCities = asyncHandler(async (req, res) => {
  const cities = await prisma.discoveryCity.findMany({
    where: { isActive: true },
    select: { id: true, canonicalName: true, displayName: true, state: true, country: true },
    orderBy: [{ displayOrder: 'asc' }, { displayName: 'asc' }],
  });
  res.json({ cities });
});

function scoreDoctor(doc, { q, specialtyMatchedIds }) {
  let score = 0;
  const nameLower = doc.fullName.toLowerCase();
  const qLower = (q || '').toLowerCase();
  if (q) {
    if (nameLower === qLower) score += 100;
    else if (nameLower.includes(qLower)) score += 60;
  }
  if (specialtyMatchedIds?.has(doc.specialtyId)) score += 50;
  if (doc.verificationStatus === 'verified') score += 20;
  else if (doc.verificationStatus === 'provider_verified') score += 10;
  if (doc.facilityId) score += 8;
  if (typeof doc.experienceYears === 'number') score += Math.min(doc.experienceYears, 30) * 0.5;
  // Profile completeness — real, present fields only, never a fabricated
  // "completeness %". Each genuinely-filled field nudges the score.
  const completenessFields = [doc.subSpecialty, doc.qualifications, doc.locality, doc.address, doc.profileUrl];
  score += completenessFields.filter(Boolean).length * 1;
  return score;
}

// GET /api/pg/search/doctors?q=&city=&specialty=&page=&limit=
export const searchDoctors = asyncHandler(async (req, res) => {
  const { q, city, specialty } = req.query;
  const cityRow = await resolveCity(city);
  if (city && !cityRow) {
    return res.json({ doctors: [], total: 0, page: 1, limit: 0, totalPages: 1, cityResolved: null, message: `Unknown city "${city}" — not yet covered.` });
  }

  const specialties = await prisma.discoverySpecialty.findMany();
  const qLower = (q || '').trim().toLowerCase();
  // A free-text query like "heart" or "cardiologist" resolves to zero or
  // more real DiscoverySpecialty rows via their canonical name/aliases —
  // this is the "intelligently map relevant specialties" behavior from
  // Part 12, driven entirely by real taxonomy rows, not keyword hacks.
  const specialtyMatches = qLower
    ? specialties.filter((s) => s.canonicalName.toLowerCase().includes(qLower) || s.aliases.some((a) => a.toLowerCase().includes(qLower) || qLower.includes(a.toLowerCase())))
    : [];
  const specialtyMatchedIds = new Set(specialtyMatches.map((s) => s.id));

  const where = { verificationStatus: { in: ['verified', 'provider_verified'] } };
  if (cityRow) where.cityId = cityRow.id;
  if (specialty) {
    const explicit = specialties.find((s) => s.canonicalName.toLowerCase() === specialty.toLowerCase());
    if (explicit) where.specialtyId = explicit.id;
  }
  if (qLower) {
    where.OR = [
      { fullName: { contains: qLower, mode: 'insensitive' } },
      { facilityNameRaw: { contains: qLower, mode: 'insensitive' } },
      { facility: { officialName: { contains: qLower, mode: 'insensitive' } } },
      ...(specialtyMatchedIds.size ? [{ specialtyId: { in: Array.from(specialtyMatchedIds) } }] : []),
    ];
  }

  const { limitNum, pageNum } = pagination(req.query);
  const candidates = await prisma.discoveryDoctor.findMany({
    where,
    include: { specialty: true, city: true, facility: { select: { id: true, officialName: true } }, source: { select: { name: true, url: true } } },
  });

  const ranked = candidates
    .map((d) => ({ d, s: scoreDoctor(d, { q: qLower, specialtyMatchedIds }) }))
    .sort((a, b) => b.s - a.s || a.d.fullName.localeCompare(b.d.fullName));

  const total = ranked.length;
  const pageItems = ranked.slice((pageNum - 1) * limitNum, (pageNum - 1) * limitNum + limitNum).map(({ d }) => d);

  res.json({
    doctors: pageItems, total, page: pageNum, limit: limitNum, totalPages: Math.max(1, Math.ceil(total / limitNum)),
    cityResolved: cityRow ? { canonicalName: cityRow.canonicalName, displayName: cityRow.displayName } : null,
  });
});

function scoreFacility(f, { q }) {
  let score = 0;
  const qLower = (q || '').toLowerCase();
  const nameLower = f.officialName.toLowerCase();
  if (q) {
    if (nameLower === qLower) score += 100;
    else if (nameLower.includes(qLower)) score += 60;
    if (f.parentOrganization?.toLowerCase().includes(qLower)) score += 40;
    if (f.specialtiesOffered.some((s) => s.toLowerCase().includes(qLower))) score += 30;
  }
  if (f.verificationStatus === 'verified') score += 20;
  else if (f.verificationStatus === 'provider_verified') score += 10;
  const completenessFields = [f.locality, f.address, f.website, f.lat, f.accreditation?.length];
  score += completenessFields.filter(Boolean).length * 1;
  return score;
}

// GET /api/pg/search/hospitals?q=&city=&page=&limit=
export const searchHospitals = asyncHandler(async (req, res) => {
  const { q, city } = req.query;
  const cityRow = await resolveCity(city);
  if (city && !cityRow) {
    return res.json({ facilities: [], total: 0, page: 1, limit: 0, totalPages: 1, cityResolved: null, message: `Unknown city "${city}" — not yet covered.` });
  }
  const qLower = (q || '').trim().toLowerCase();
  const where = { verificationStatus: { in: ['verified', 'provider_verified'] }, facilityType: { in: ['hospital', 'clinic'] } };
  if (cityRow) where.cityId = cityRow.id;
  if (qLower) {
    where.OR = [
      { officialName: { contains: qLower, mode: 'insensitive' } },
      { parentOrganization: { contains: qLower, mode: 'insensitive' } },
      { specialtiesOffered: { hasSome: [qLower] } },
      { locality: { contains: qLower, mode: 'insensitive' } },
    ];
  }

  const { limitNum, pageNum } = pagination(req.query);
  const candidates = await prisma.discoveryFacility.findMany({ where, include: { city: true, source: { select: { name: true, url: true } } } });
  const ranked = candidates
    .map((f) => ({ f, s: scoreFacility(f, { q: qLower }) }))
    .sort((a, b) => b.s - a.s || a.f.officialName.localeCompare(b.f.officialName));

  const total = ranked.length;
  const pageItems = ranked.slice((pageNum - 1) * limitNum, (pageNum - 1) * limitNum + limitNum).map(({ f }) => f);
  res.json({
    facilities: pageItems, total, page: pageNum, limit: limitNum, totalPages: Math.max(1, Math.ceil(total / limitNum)),
    cityResolved: cityRow ? { canonicalName: cityRow.canonicalName, displayName: cityRow.displayName } : null,
  });
});

// GET /api/pg/search/labs?q=&city=&page=&limit=
// Two search modes, both real-data-backed (Part 8): a lab-name query
// matches DiscoveryFacility rows of type diagnostic_lab; a test-name
// query (e.g. "thyroid", "CBC") additionally matches DiscoveryTest's
// canonical name/aliases and surfaces which labs offer it.
export const searchLabs = asyncHandler(async (req, res) => {
  const { q, city } = req.query;
  const cityRow = await resolveCity(city);
  if (city && !cityRow) {
    return res.json({ facilities: [], matchedTests: [], total: 0, page: 1, limit: 0, totalPages: 1, cityResolved: null, message: `Unknown city "${city}" — not yet covered.` });
  }
  const qLower = (q || '').trim().toLowerCase();

  const matchedTests = qLower
    ? await prisma.discoveryTest.findMany({
      where: { OR: [{ canonicalName: { contains: qLower, mode: 'insensitive' } }, { shortCode: { equals: qLower, mode: 'insensitive' } }, { aliases: { hasSome: [qLower] } }] },
    })
    : [];
  const matchedTestIds = matchedTests.map((t) => t.id);

  const where = { verificationStatus: { in: ['verified', 'provider_verified'] }, facilityType: 'diagnostic_lab' };
  if (cityRow) where.cityId = cityRow.id;
  if (qLower) {
    where.OR = [
      { officialName: { contains: qLower, mode: 'insensitive' } },
      { parentOrganization: { contains: qLower, mode: 'insensitive' } },
      ...(matchedTestIds.length ? [{ testOfferings: { some: { testId: { in: matchedTestIds } } } }] : []),
    ];
  }

  const { limitNum, pageNum } = pagination(req.query);
  const candidates = await prisma.discoveryFacility.findMany({
    where,
    include: {
      city: true,
      source: { select: { name: true, url: true } },
      testOfferings: matchedTestIds.length ? { where: { testId: { in: matchedTestIds } }, include: { test: true } } : false,
    },
  });
  const ranked = candidates
    .map((f) => ({ f, s: scoreFacility(f, { q: qLower }) + (f.testOfferings?.length ? 25 : 0) }))
    .sort((a, b) => b.s - a.s || a.f.officialName.localeCompare(b.f.officialName));

  const total = ranked.length;
  const pageItems = ranked.slice((pageNum - 1) * limitNum, (pageNum - 1) * limitNum + limitNum).map(({ f }) => f);
  res.json({
    facilities: pageItems, matchedTests, total, page: pageNum, limit: limitNum, totalPages: Math.max(1, Math.ceil(total / limitNum)),
    cityResolved: cityRow ? { canonicalName: cityRow.canonicalName, displayName: cityRow.displayName } : null,
  });
});

// GET /api/pg/search/tests?q=&city= — pure test-taxonomy lookup (for
// autosuggest / "which labs offer this" without a lab-name query).
export const searchTests = asyncHandler(async (req, res) => {
  const { q, city } = req.query;
  const qLower = (q || '').trim().toLowerCase();
  const cityRow = await resolveCity(city);

  const tests = await prisma.discoveryTest.findMany({
    where: qLower
      ? { OR: [{ canonicalName: { contains: qLower, mode: 'insensitive' } }, { shortCode: { contains: qLower, mode: 'insensitive' } }, { aliases: { hasSome: [qLower] } }] }
      : {},
    orderBy: { canonicalName: 'asc' },
  });

  if (!cityRow) {
    return res.json({ tests, cityResolved: null });
  }

  const testIds = tests.map((t) => t.id);
  const offerings = testIds.length
    ? await prisma.discoveryFacilityTest.findMany({
      where: { testId: { in: testIds }, facility: { cityId: cityRow.id, verificationStatus: { in: ['verified', 'provider_verified'] } } },
      include: { facility: { select: { id: true, officialName: true, locality: true } } },
    })
    : [];

  // A test can be a real, canonical entry with zero verified facility
  // relationships in this city — that is an honest state, not an error.
  // Never substitute an arbitrary lab just to avoid an empty list.
  const testsWithFacilities = tests.map((t) => {
    const offeringFacilities = offerings.filter((o) => o.testId === t.id).map((o) => ({ facility: o.facility, price: o.price, lastVerifiedAt: o.lastVerifiedAt }));
    return {
      ...t,
      offeringFacilities,
      message: offeringFacilities.length ? null : `Test found, but participating facilities have not yet been verified for ${cityRow.displayName}.`,
    };
  });
  res.json({ tests: testsWithFacilities, cityResolved: { canonicalName: cityRow.canonicalName, displayName: cityRow.displayName } });
});
