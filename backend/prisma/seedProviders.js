// Explicit, standalone import for the public provider-discovery catalogue
// (Discovery* models — see schema.prisma's "PUBLIC PROVIDER DISCOVERY
// CATALOGUE" section). Deliberately NOT part of seed.js's main() or
// ensurePgDemoAccounts() — this never runs on Railway boot/restart/
// redeploy, only when explicitly invoked:
//
//   npm run seed:providers
//
// Idempotent: every row is upserted on a natural business key (never a
// random id), so re-running this file updates existing rows in place
// instead of duplicating them, and never touches any other table in the
// schema (User, DoctorProfile, Organization, LabTestCatalog, etc. are
// never read or written here).
//
// Every doctor/facility/test-offering record below was individually
// researched against an official source (hospital/lab website, or NMC/
// NABL where checked) — see docs/provider-discovery-research.md for the
// full research log (source URL + verification method + date per row).
// Nothing here is fabricated; a field with no verifiable source is
// simply omitted (defaults to null), never guessed.

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ---------------------------------------------------------------------------
// Reference taxonomy — city/specialty/test canonicalization. Phase 1 cities
// per the spec; only Delhi + Mumbai carry provider records in this pass,
// but all 8 exist now so later phases are pure data inserts, no schema or
// frontend change.
// ---------------------------------------------------------------------------

const CITIES = [
  { canonicalName: 'DELHI', displayName: 'Delhi', state: 'Delhi', aliases: ['New Delhi', 'Delhi NCR'], displayOrder: 1 },
  { canonicalName: 'MUMBAI', displayName: 'Mumbai', state: 'Maharashtra', aliases: ['Bombay'], displayOrder: 2 },
  { canonicalName: 'BENGALURU', displayName: 'Bengaluru', state: 'Karnataka', aliases: ['Bangalore'], displayOrder: 3 },
  { canonicalName: 'HYDERABAD', displayName: 'Hyderabad', state: 'Telangana', aliases: [], displayOrder: 4 },
  { canonicalName: 'CHENNAI', displayName: 'Chennai', state: 'Tamil Nadu', aliases: ['Madras'], displayOrder: 5 },
  { canonicalName: 'KOLKATA', displayName: 'Kolkata', state: 'West Bengal', aliases: ['Calcutta'], displayOrder: 6 },
  { canonicalName: 'PUNE', displayName: 'Pune', state: 'Maharashtra', aliases: ['Poona'], displayOrder: 7 },
  { canonicalName: 'AHMEDABAD', displayName: 'Ahmedabad', state: 'Gujarat', aliases: [], displayOrder: 8 },
  // Not one of the original 8 Phase 1 cities — added solely to correctly
  // house "Apollo Hospitals Gandhinagar", which is physically in
  // Gandhinagar (confirmed via gandhinagar.nic.in), not Ahmedabad proper,
  // even though Apollo247 itself search-tags that facility under
  // "Ahmedabad". The schema has no metroArea/parent-city field (and none
  // was added, per instruction not to add complexity for one record) — a
  // real, distinct, searchable city is the honest representation instead
  // of silently mislabeling the facility's city as Ahmedabad.
  { canonicalName: 'GANDHINAGAR', displayName: 'Gandhinagar', state: 'Gujarat', aliases: [], displayOrder: 9 },
];

const SPECIALTIES = [
  { canonicalName: 'General Medicine', aliases: ['general physician', 'physician', 'internal medicine'] },
  { canonicalName: 'Cardiology', aliases: ['cardiologist', 'heart', 'cardiac'] },
  { canonicalName: 'Neurology', aliases: ['neurologist', 'brain', 'nerve'] },
  { canonicalName: 'Neurosurgery', aliases: ['neurosurgeon', 'brain surgery'] },
  { canonicalName: 'Orthopedics', aliases: ['orthopedic', 'orthopaedics', 'bone', 'joint', 'orthopedist'] },
  { canonicalName: 'Pediatrics', aliases: ['pediatrician', 'paediatrics', 'child specialist', 'children'] },
  { canonicalName: 'Obstetrics & Gynecology', aliases: ['gynecologist', 'gynaecologist', 'obgyn', 'ob-gyn', 'pregnancy', 'women health'] },
  { canonicalName: 'Dermatology', aliases: ['dermatologist', 'skin'] },
  { canonicalName: 'Gastroenterology', aliases: ['gastroenterologist', 'stomach', 'liver', 'digestive'] },
  { canonicalName: 'Oncology', aliases: ['oncologist', 'cancer'] },
  { canonicalName: 'Nephrology', aliases: ['nephrologist', 'kidney'] },
  { canonicalName: 'Urology', aliases: ['urologist'] },
  { canonicalName: 'Pulmonology', aliases: ['pulmonologist', 'lung', 'chest', 'respiratory'] },
  { canonicalName: 'Endocrinology', aliases: ['endocrinologist', 'diabetes', 'thyroid specialist', 'hormone'] },
  { canonicalName: 'ENT', aliases: ['ear nose throat', 'otolaryngology', 'ent specialist'] },
  { canonicalName: 'Ophthalmology', aliases: ['ophthalmologist', 'eye specialist', 'eye doctor'] },
  { canonicalName: 'Psychiatry', aliases: ['psychiatrist', 'mental health'] },
  { canonicalName: 'General Surgery', aliases: ['general surgeon', 'surgeon'] },
];

const TESTS = [
  { canonicalName: 'Complete Blood Count', shortCode: 'CBC', category: 'Hematology', aliases: ['cbc test', 'complete haemogram', 'complete hemogram', 'full blood count'] },
  { canonicalName: 'Glycated Hemoglobin', shortCode: 'HbA1c', category: 'Diabetes', aliases: ['hba1c', 'glycosylated hemoglobin', 'a1c'] },
  { canonicalName: 'Thyroid Profile', shortCode: null, category: 'Endocrine', aliases: ['thyroid', 'thyroid function test', 'tft', 'thyroid panel'] },
  { canonicalName: 'Vitamin D', shortCode: null, category: 'Vitamins', aliases: ['vitamin d test', '25-oh vitamin d', 'vitamin d3'] },
  { canonicalName: 'Lipid Profile', shortCode: null, category: 'Cardiac', aliases: ['cholesterol test', 'lipid panel'] },
  { canonicalName: 'Liver Function Test', shortCode: 'LFT', category: 'Liver', aliases: ['lft', 'liver panel'] },
  { canonicalName: 'Kidney Function Test', shortCode: 'KFT', category: 'Kidney', aliases: ['kft', 'renal function test', 'rft'] },
  { canonicalName: 'MRI', shortCode: null, category: 'Imaging', aliases: ['magnetic resonance imaging', 'mri scan'] },
  { canonicalName: 'CT Scan', shortCode: null, category: 'Imaging', aliases: ['computed tomography', 'cat scan'] },
  { canonicalName: 'Ultrasound', shortCode: null, category: 'Imaging', aliases: ['usg', 'sonography', 'ultrasonography'] },
  { canonicalName: 'X-Ray', shortCode: null, category: 'Imaging', aliases: ['xray', 'radiograph'] },
];

// ---------------------------------------------------------------------------
// Researched provider records. Populated city-by-city as verification
// completes — see the per-city `DOCTORS_*`/`FACILITIES_*` arrays below.
// Each entry's `source` is a key into SOURCES; `city` is a CITIES
// canonicalName.
// ---------------------------------------------------------------------------

const SOURCES = {
  // key: { name, url, sourceType }
  // sourceType: govt_registry | hospital_directory | lab_website | accreditation_body
  apollo247: { name: 'Apollo 24|7 (Apollo Hospitals)', url: 'https://www.apollo247.com', sourceType: 'hospital_directory' },
  fortis: { name: 'Fortis Healthcare Official Website', url: 'https://www.fortishealthcare.com', sourceType: 'hospital_directory' },
  maxHealthcare: { name: 'Max Healthcare Official Website', url: 'https://www.maxhealthcare.in', sourceType: 'hospital_directory' },
  narayanaHealth: { name: 'Narayana Health Official Website', url: 'https://www.narayanahealth.org', sourceType: 'hospital_directory' },
  medanta: { name: 'Medanta Official Website', url: 'https://www.medanta.org', sourceType: 'hospital_directory' },
  sgrh: { name: 'Sir Ganga Ram Hospital Official Website', url: 'https://sgrh.com', sourceType: 'hospital_directory' },
  aiimsDelhi: { name: 'AIIMS New Delhi Official Website', url: 'https://www.aiimsexams.ac.in', sourceType: 'hospital_directory' },
  delhiGovtListing: { name: 'Delhi Government South-West District Public Utility Listing', url: 'https://dmsouthwest.delhi.gov.in', sourceType: 'hospital_directory' },
  lalPathLabs: { name: 'Dr Lal PathLabs Official Website', url: 'https://www.lalpathlabs.com', sourceType: 'lab_website' },
  metropolis: { name: 'Metropolis Healthcare Official Website', url: 'https://www.metropolisindia.com', sourceType: 'lab_website' },
  thyrocare: { name: 'Thyrocare Technologies Official Website', url: 'https://www.thyrocare.com', sourceType: 'lab_website' },
  agilus: { name: 'Agilus Diagnostics Official Website (formerly SRL Diagnostics)', url: 'https://agilusdiagnostics.com', sourceType: 'lab_website' },
  justdialAggregator: { name: 'Justdial (third-party aggregator — lower-confidence, not the provider\'s own site)', url: 'https://www.justdial.com', sourceType: 'hospital_directory' },
  kokilaben: { name: 'Kokilaben Dhirubhai Ambani Hospital Official Website', url: 'https://www.kokilabenhospital.com', sourceType: 'hospital_directory' },
  lilavati: { name: 'Lilavati Hospital Official Website', url: 'https://www.lilavatihospital.com', sourceType: 'hospital_directory' },
  hinduja: { name: 'P.D. Hinduja Hospital Official Website', url: 'https://www.hindujahospital.com', sourceType: 'hospital_directory' },
  jaslok: { name: 'Jaslok Hospital Official Website', url: 'https://www.jaslokhospital.net', sourceType: 'hospital_directory' },
  breachCandy: { name: 'Breach Candy Hospital Official Website', url: 'https://www.breachcandyhospital.org', sourceType: 'hospital_directory' },
  tataMemorial: { name: 'Tata Memorial Centre Official Website', url: 'https://tmc.gov.in', sourceType: 'hospital_directory' },
  // --- Phase 1B (Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad) ---
  manipalHospitals: { name: 'Manipal Hospitals Official Website', url: 'https://www.manipalhospitals.com', sourceType: 'hospital_directory' },
  bengaluruUrbanGovtListing: { name: 'Bengaluru Urban District Govt. Public-Utility Listing', url: 'https://bengaluruurban.nic.in', sourceType: 'hospital_directory' },
  yashodaHospitals: { name: 'Yashoda Hospitals Official Website', url: 'https://www.yashodahospitals.com', sourceType: 'hospital_directory' },
  careHospitals: { name: 'CARE Hospitals Official Website', url: 'https://www.carehospitals.com', sourceType: 'hospital_directory' },
  miotInternational: { name: 'MIOT International Official Website', url: 'https://www.miotinternational.com', sourceType: 'hospital_directory' },
  chennaiGovtListing: { name: 'Chennai District Govt. Public-Utility Listing', url: 'https://chennai.nic.in', sourceType: 'hospital_directory' },
  rubyHallClinic: { name: 'Ruby Hall Clinic (Grant Medical Foundation) Official Website', url: 'https://rubyhall.com', sourceType: 'hospital_directory' },
  gandhinagarGovtListing: { name: 'Gandhinagar District Govt. Public-Utility Listing', url: 'https://gandhinagar.nic.in', sourceType: 'hospital_directory' },
  cimsMarengo: { name: 'Marengo CIMS Hospital Official Website (formerly CIMS Hospital)', url: 'https://www.cims.org', sourceType: 'hospital_directory' },
  sterlingHospitals: { name: 'Sterling Hospitals Official Website', url: 'https://www.sterlinghospitals.com', sourceType: 'hospital_directory' },
};

// ---------------------------------------------------------------------------
// DELHI — researched via WebSearch/WebFetch against official hospital, lab,
// and government sources. No NMC individual-registration cross-check was
// performed (the NMC/Indian Medical Register only supports one-doctor-at-a-
// time lookups, not bulk verification), so every doctor below is
// `provider_verified` (confirmed only via the hospital's own official
// directory), never `verified`. See docs/provider-discovery-research.md.
// ---------------------------------------------------------------------------
const LAST_VERIFIED_DELHI = '2026-10-04';

const FACILITIES_DELHI = [
  {
    city: 'DELHI', officialName: 'Indraprastha Apollo Hospitals', facilityType: 'hospital',
    parentOrganization: 'Apollo Hospitals Enterprise', locality: 'Sarita Vihar',
    address: 'Sarita Vihar, Delhi Mathura Road, New Delhi 110076', website: 'https://www.apollohospitals.com',
    source: 'apollo247', sourceUrl: 'https://www.apollohospitals.com/doctors', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    // Downgraded (Phase 1A quality pass): fortishealthcare.com blocked
    // direct WebFetch (HTTP 403) on every attempt — this record's evidence
    // is a WebSearch-synthesized snippet of the official page, not a
    // directly-loaded page, so it does not meet the provider_verified bar
    // (confirmed by independently loading the provider's own page).
    city: 'DELHI', officialName: 'Fortis Escorts Heart Institute', facilityType: 'hospital',
    parentOrganization: 'Fortis Healthcare', locality: 'Okhla',
    address: 'Okhla Road, New Delhi 110025', website: 'https://www.fortishealthcare.com',
    source: 'fortis', sourceUrl: 'https://www.fortishealthcare.com/doctors/dr-ashok-seth-3761', verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    city: 'DELHI', officialName: 'Max Super Speciality Hospital, Saket', facilityType: 'hospital',
    parentOrganization: 'Max Healthcare', locality: 'Saket',
    address: '1, Press Enclave Road, Saket, New Delhi 110017', website: 'https://www.maxhealthcare.in',
    source: 'maxHealthcare', sourceUrl: 'https://www.maxhealthcare.in/hospital-network/max-super-speciality-hospital-saket', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    city: 'DELHI', officialName: 'BLK-Max Super Speciality Hospital', facilityType: 'hospital',
    parentOrganization: 'Max Healthcare', locality: 'Pusa Road, Rajendra Place',
    address: '5, Pusa Road, New Delhi 110005', website: 'https://www.blkmaxhospital.com',
    source: 'maxHealthcare', sourceUrl: 'https://www.maxhealthcare.in/hospital-network/blk-max-super-speciality-hospital-delhi', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    city: 'DELHI', officialName: 'Manipal Hospital, Dwarka', facilityType: 'hospital',
    parentOrganization: 'Manipal Health Enterprises', locality: 'Dwarka Sector 6',
    address: 'Sector 6, adjoining MTNL building, Main Rd, Dwarka, New Delhi 110075',
    source: 'delhiGovtListing', sourceUrl: 'https://dmsouthwest.delhi.gov.in/public-utility/manipal-hospital/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    city: 'DELHI', officialName: 'Dharamshila Narayana Superspeciality Hospital', facilityType: 'hospital',
    parentOrganization: 'Narayana Health', locality: 'Vasundhara Enclave',
    address: 'Vasundhara Enclave, New Ashok Nagar, New Delhi 110096', website: 'https://www.narayanahealth.org',
    source: 'narayanaHealth', sourceUrl: 'https://www.narayanahealth.org/hospitals-clinics/delhi/dharamshila-narayana-superspeciality-hospital', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    // Medanta's flagship "Medicity" hospital is in Gurugram, not Delhi — only
    // this smaller outpatient mediclinic is actually located in Delhi.
    city: 'DELHI', officialName: 'Medanta Mediclinic, Defence Colony', facilityType: 'clinic',
    parentOrganization: 'Medanta (Global Health Ltd.)', locality: 'Defence Colony',
    address: 'E-18, Defence Colony, New Delhi 110024', website: 'https://www.medanta.org',
    source: 'medanta', sourceUrl: 'https://www.medanta.org/hospitals-near-me/gurugram-hospital/south-delhi', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    city: 'DELHI', officialName: 'Sir Ganga Ram Hospital', facilityType: 'hospital',
    parentOrganization: 'Sir Ganga Ram Hospital Trust (independent)', locality: 'Rajinder Nagar',
    address: 'Sir Ganga Ram Hospital Marg, Rajinder Nagar, New Delhi 110060', accreditation: ['NABH', 'NABL (lab)'],
    website: 'https://sgrh.com', source: 'sgrh', sourceUrl: 'https://sgrh.com/en/quality-and-accreditions', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    city: 'DELHI', officialName: 'All India Institute of Medical Sciences, New Delhi (AIIMS Delhi)', facilityType: 'hospital',
    parentOrganization: 'Ministry of Health & Family Welfare, Govt. of India', locality: 'Ansari Nagar',
    address: 'Sri Aurobindo Marg, Ansari Nagar East, New Delhi 110029', emergencyAvailable: true,
    source: 'aiimsDelhi', sourceUrl: 'https://www.aiimsexams.ac.in/info/ContactUs.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
];

const LABS_DELHI = [
  {
    city: 'DELHI', officialName: 'Dr Lal PathLabs — Karol Bagh', facilityType: 'diagnostic_lab',
    parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Karol Bagh',
    address: '5B, Pusa Road, Near Karol Bagh Metro Station, New Delhi 110005', homeCollectionAvailable: true,
    website: 'https://www.lalpathlabs.com', source: 'lalPathLabs',
    sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-medical-laboratory-karol-bagh-new-delhi-288994/Home',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    city: 'DELHI', officialName: 'Dr Lal PathLabs — Connaught Place', facilityType: 'diagnostic_lab',
    parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Connaught Place',
    address: 'Shop No 1, Regal Building, Parliament Street Road, Connaught Place, New Delhi 110001', homeCollectionAvailable: true,
    source: 'lalPathLabs',
    sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-medical-laboratory-connaught-place-new-delhi-305163/Contact-Us',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    city: 'DELHI', officialName: 'Metropolis Healthcare — Mathura Road (Main Lab)', facilityType: 'diagnostic_lab',
    parentOrganization: 'Metropolis Healthcare Ltd.', locality: 'Mohan Cooperative, Badarpur',
    address: 'E-21, Mathura Rd, Mohan Cooperative Industrial Estate, Badarpur, New Delhi 110044',
    website: 'https://www.metropolisindia.com', source: 'metropolis',
    sourceUrl: 'https://labs.metropolisindia.com/metropolis-healthcare-ltd-delhi-lab-diagnostic-centre-mathura-road-new-delhi-94212/Contact-Us',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    city: 'DELHI', officialName: 'Metropolis Healthcare — Saket', facilityType: 'diagnostic_lab',
    parentOrganization: 'Metropolis Healthcare Ltd.', locality: 'Saket',
    address: 'No 65, Neb Sarai, Saidulajab, IGNOU Road, Saket, New Delhi 110068', source: 'metropolis',
    sourceUrl: 'https://labs.metropolisindia.com/metropolis-healthcare-ltd-diagnostic-centre-saket-new-delhi-109034/Contact-Us',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    // Thyrocare states its regional processing lab is NABL-accredited
    // company-wide; this specific collection-centre page does not itself
    // carry a separate accreditation number, so nablCertificateNumber stays
    // null rather than guessed.
    city: 'DELHI', officialName: 'Thyrocare Aarogyam Centre — Tughlakabad Extension', facilityType: 'diagnostic_lab',
    parentOrganization: 'Thyrocare Technologies Ltd.', locality: 'Kalkaji / Tughlakabad Extension',
    address: 'Ground Floor RZ 2080, Gali No 25, Tughlakabad Extension, Kalkaji, New Delhi 110019',
    nablAccredited: true, website: 'https://www.thyrocare.com', source: 'thyrocare',
    sourceUrl: 'https://archive.thyrocare.com/location/DELHI/DELHI/TUGHLAKABAD-EXTENSION-DEL63',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    // Company rebranded from "SRL Diagnostics" to "Agilus Diagnostics" in
    // 2023 (confirmed via agilusdiagnostics.com/about-us). Downgraded
    // (Phase 1A quality pass): the only source reachable for this specific
    // address is diagnosticcentres.in, a third-party aggregator, not
    // Agilus's own site — same evidence tier as the Punjabi Bagh entry
    // below, so this should carry the same unverified status.
    city: 'DELHI', officialName: 'Agilus Diagnostics (formerly SRL Diagnostics) — Green Park', facilityType: 'diagnostic_lab',
    parentOrganization: 'Agilus Diagnostics Ltd.', locality: 'Green Park',
    address: '15/1 Ground Floor, Mandir Lane, Yusuf Sarai, Near Green Park Metro Station, New Delhi 110016',
    website: 'https://agilusdiagnostics.com', source: 'agilus',
    sourceUrl: 'https://www.diagnosticcentres.in/diagnostic-centres/delhi/new-delhi/srl-diagnostics-green-park-.html',
    verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
  {
    // Source is a third-party aggregator (Justdial), not the lab's own
    // official site — agilusdiagnostics.com's own location finder could not
    // be reached for this specific address, so this stays `unverified`
    // rather than provider_verified.
    city: 'DELHI', officialName: 'Agilus Diagnostics (formerly SRL) — Punjabi Bagh', facilityType: 'diagnostic_lab',
    parentOrganization: 'Agilus Diagnostics Ltd.', locality: 'West Punjabi Bagh',
    address: '2, Club Rd, West Punjabi Bagh, New Delhi 110026', source: 'justdialAggregator',
    sourceUrl: 'https://www.justdial.com/Delhi/Srl-Diagnostics/nct-12144364',
    verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_DELHI,
  },
];

const DOCTORS_DELHI = [
  { city: 'DELHI', fullName: 'Dr. S K Gupta', specialty: 'Cardiology', qualifications: 'MD, DM, DIP.NB Cardio, MNAMS, FICA', experienceYears: 38, facility: 'Indraprastha Apollo Hospitals', locality: 'Sarita Vihar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Col V Hariharan', specialty: 'Cardiology', qualifications: 'MBBS, MD(Med.), DM (Cardio), FICA FISE FICC', experienceYears: 34, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Prof. Dr. Vivek Gupta', specialty: 'Cardiology', qualifications: 'MD, DM, FESC, FEAPCI, FAPSIC, FCSI, FICC, FIC France, FIEIC, FSCAI', experienceYears: 25, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Narendra Nath Khanna', specialty: 'Cardiology', qualifications: 'MD, DM, FRCP (Lond., Glasg., Edin), FACC, FSCAI, FESC, FAPSIC, FCCP, FEISI, FICC, FCSI', experienceYears: 25, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  // Downgraded (Phase 1A quality pass): sourced from a WebSearch snippet of
  // fortishealthcare.com, not a direct page load (see the Fortis facility
  // record above).
  { city: 'DELHI', fullName: 'Dr. Ashok Seth', specialty: 'Cardiology', subSpecialty: 'Interventional Cardiology', qualifications: 'MBBS (JN Medical College, AMU), MRCP (Royal Colleges of Physicians, London/Edinburgh/Ireland)', experienceYears: 40, facility: 'Fortis Escorts Heart Institute', source: 'fortis', sourceUrl: 'https://www.fortishealthcare.com/doctors/dr-ashok-seth-3761', verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Naveen Bhamri', specialty: 'Cardiology', experienceYears: 27, facility: 'Max Super Speciality Hospital, Saket', source: 'maxHealthcare', sourceUrl: 'https://www.maxhealthcare.in/doctor/cardiologists-in-delhi', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Mohan Bhargava', specialty: 'Cardiology', subSpecialty: 'Interventional Cardiology', experienceYears: 33, facility: 'Max Super Speciality Hospital, Saket', source: 'maxHealthcare', sourceUrl: 'https://www.maxhealthcare.in/doctor/cardiologists-in-delhi', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Anju Mangla', specialty: 'Dermatology', qualifications: 'MBBS, MD', experienceYears: 14, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/dermatologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr Preema Sinha', specialty: 'Dermatology', qualifications: 'MBBS, MD (Armed Forces Medical College)', experienceYears: 20, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/dermatologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Prof. Rajesh Malhotra', specialty: 'Orthopedics', qualifications: 'MBBS (AIIMS New Delhi), MS Orthopedics (AIIMS New Delhi), FRCS (Glasgow)', experienceYears: 31, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Yash Gulati', specialty: 'Orthopedics', qualifications: 'MBBS, MS(Ortho), Dip Sports Med., MCh (Ortho); Padma Shri awardee', experienceYears: 35, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. (Prof.) Anil Arora', specialty: 'Orthopedics', facility: 'Max Super Speciality Hospital, Saket', source: 'maxHealthcare', sourceUrl: 'https://www.maxhealthcare.in/doctor/orthopaedic-doctor-in-delhi', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Avinash Goswami', specialty: 'Neurology', qualifications: 'MBBS, DNB (Medicine), DrNB (Neurology), MNAMS', experienceYears: 11, facility: 'Indraprastha Apollo Hospitals', consultationFee: 1500, source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/neurologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Mukesh Kumar', specialty: 'Neurology', qualifications: 'MBBS, MD (IMS BHU Varanasi), DNB (Medicine), DM Neurology (AIIMS New Delhi)', facility: 'Max Super Speciality Hospital, Saket', source: 'maxHealthcare', sourceUrl: 'https://www.maxhealthcare.in/hospital-network/max-super-speciality-hospital-saket', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr Debnath Dwaipayan', specialty: 'Neurosurgery', qualifications: 'MBBS, MS (Gen. Surgery), DrNB (Neurosurgery)', experienceYears: 9, facility: 'Indraprastha Apollo Hospitals', consultationFee: 2000, source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/neurologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Prof Dr Pawanindra Lal', specialty: 'Gastroenterology', subSpecialty: 'Minimal Access/Surgical Gastroenterology', qualifications: 'MS, DNB, FCLS, FRCS(Ed,Glasg,Eng,Irel), FACS, FAMS, FFSTEd', experienceYears: 35, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/gastroenterologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. (Col.) Manjit Singh Paul', specialty: 'Gastroenterology', facility: 'Max Super Speciality Hospital, Saket', source: 'maxHealthcare', sourceUrl: 'https://www.maxhealthcare.in/doctor/gastroenterologists-in-shalimar-bagh', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Harmeet Malhotra', specialty: 'Obstetrics & Gynecology', qualifications: 'MBBS, MD, DGO, FICOG', experienceYears: 44, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/obstetrician-and-gynaecologists-in-delhi-ncr-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Anita Bakshi', specialty: 'Pediatrics', qualifications: 'MBBS, MD', experienceYears: 30, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Sabir Husain Ansari', specialty: 'ENT', experienceYears: 38, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/ent-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Dinesh Talwar', specialty: 'Ophthalmology', experienceYears: 32, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/ophthalmologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Prof. Dr. Ajit Saxena', specialty: 'Urology', experienceYears: 35, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/urologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Nikhil Modi', specialty: 'Pulmonology', experienceYears: 15, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/pulmonology-respiratory-medicine-specialists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Chandar Mohan Batra', specialty: 'Endocrinology', experienceYears: 30, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/endocrinologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Harsh Dua', specialty: 'Oncology', subSpecialty: 'Medical Oncology', experienceYears: 35, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/medical-oncologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Ramesh Sarin', specialty: 'Oncology', subSpecialty: 'Surgical Oncology', experienceYears: 40, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/surgical-oncologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Pratima Verma', specialty: 'General Medicine', experienceYears: 32, facility: 'Apollo network, Delhi', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/general-physician-internal-medicine-specialists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', fullName: 'Dr. Ashok Sarin', specialty: 'Nephrology', experienceYears: 40, facility: 'Indraprastha Apollo Hospitals', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/nephrologists-in-delhi-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_DELHI },
];

// ---------------------------------------------------------------------------
// MUMBAI — same research standard as Delhi above. No NMC individual
// cross-check performed; every doctor is `provider_verified`.
// ---------------------------------------------------------------------------
const LAST_VERIFIED_MUMBAI = '2026-10-04';

const FACILITIES_MUMBAI = [
  {
    city: 'MUMBAI', officialName: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', facilityType: 'hospital',
    parentOrganization: 'Reliance Foundation', locality: 'Four Bunglows, Andheri West',
    address: 'Rao Saheb Achyutrao Patwardhan Marg, Four Bunglows, Andheri West, Mumbai 400053',
    website: 'https://www.kokilabenhospital.com', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    // Direct WebFetch of fortishealthcare.com returned HTTP 403 (bot-
    // blocked); corroborated via WebSearch snippets of the official page,
    // not a direct fetch.
    city: 'MUMBAI', officialName: 'Fortis Hospital, Mulund', facilityType: 'hospital',
    parentOrganization: 'Fortis Healthcare', locality: 'Mulund West',
    address: 'Mulund Goregaon Link Road, Mulund West, Mumbai 400078', website: 'https://www.fortishealthcare.com',
    // Downgraded (Phase 1A quality pass) for the same reason as the Delhi
    // Fortis entry: search-snippet evidence only, never a direct page load.
    source: 'fortis', sourceUrl: 'https://www.fortishealthcare.com/location/fortis-hospital-mulund-mumbai',
    verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    city: 'MUMBAI', officialName: 'Lilavati Hospital & Research Centre', facilityType: 'hospital',
    parentOrganization: 'Lilavati Kirtilal Mehta Medical Trust (independent)', locality: 'Bandra West',
    address: 'A-791, Bandra Reclamation, Bandra West, Mumbai 400050', website: 'https://www.lilavatihospital.com',
    source: 'lilavati', sourceUrl: 'https://www.lilavatihospital.com/specialities/cardiology',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    city: 'MUMBAI', officialName: 'P.D. Hinduja Hospital & Medical Research Centre', facilityType: 'hospital',
    parentOrganization: 'Hinduja Healthcare Limited', locality: 'Mahim',
    address: 'Veer Savarkar Marg, Near Shivaji Park, Mahim, Mumbai 400016', website: 'https://www.hindujahospital.com',
    source: 'hinduja', sourceUrl: 'https://www.hindujahospital.com/speciality/gastroenterology-and-liver-care/',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    // NABH accreditation stated on multiple corroborating pages; NABL claim
    // not independently cross-checked against nabl-india.org.
    city: 'MUMBAI', officialName: 'Jaslok Hospital & Research Centre', facilityType: 'hospital',
    parentOrganization: 'Jaslok Hospital & Research Centre Trust (independent)', locality: 'Peddar Road',
    address: '15, Dr. Deshmukh Marg, Peddar Road, Mumbai 400026', accreditation: ['NABH'],
    website: 'https://www.jaslokhospital.net', source: 'jaslok', sourceUrl: 'https://www.jaslokhospital.net/speciality/best-nephrology-hospital-in-mumbai',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    city: 'MUMBAI', officialName: 'Breach Candy Hospital Trust', facilityType: 'hospital',
    parentOrganization: 'Breach Candy Hospital Trust (independent)', locality: 'Breach Candy',
    address: '60-A, Bhulabhai Desai Road, Breach Candy, Mumbai 400026', website: 'https://www.breachcandyhospital.org',
    source: 'breachCandy', sourceUrl: 'https://www.breachcandyhospital.org/Endocrinology',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    // Government-affiliated cancer specialty hospital; individual doctor
    // directory not structured like private chains.
    city: 'MUMBAI', officialName: 'Tata Memorial Hospital', facilityType: 'hospital',
    parentOrganization: 'Tata Memorial Centre, Dept. of Atomic Energy, Govt. of India', locality: 'Parel',
    address: 'Dr. E. Borges Road, Parel, Mumbai 400012', website: 'https://tmc.gov.in',
    source: 'tataMemorial', sourceUrl: 'https://tmc.gov.in/About',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
];

const LABS_MUMBAI = [
  {
    city: 'MUMBAI', officialName: 'Metropolis Healthcare — Vidyavihar West (HQ)', facilityType: 'diagnostic_lab',
    parentOrganization: 'Metropolis Healthcare Ltd.', locality: 'Vidyavihar West',
    address: 'Kohinoor City Mall, Commercial Building-A, 4th Floor, Off LBS Marg, Vidyavihar West, Mumbai 400070',
    website: 'https://www.metropolisindia.com', source: 'metropolis', sourceUrl: 'https://www.metropolisindia.com/contactus',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    city: 'MUMBAI', officialName: 'Metropolis Healthcare — Andheri East', facilityType: 'diagnostic_lab',
    parentOrganization: 'Metropolis Healthcare Ltd.', locality: 'Andheri East',
    address: 'Opp. Solitaire Business Park, Andheri East, Mumbai', source: 'metropolis',
    sourceUrl: 'https://www.metropolisindia.com/lab/diagnostic-centre-in-andheri-east-opposite-solitaire-business-park-mumbai',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    city: 'MUMBAI', officialName: 'Dr Lal PathLabs — Andheri West', facilityType: 'diagnostic_lab',
    parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Andheri West',
    address: 'No OB/8/1, DN Nagar, Ganesh Chowk, Andheri West, Mumbai 400053', homeCollectionAvailable: true,
    website: 'https://www.lalpathlabs.com', source: 'lalPathLabs',
    sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-diagnostic-centre-andheri-west-mumbai-416739/Contact-Us',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    city: 'MUMBAI', officialName: 'Dr Lal PathLabs — Tardeo Road', facilityType: 'diagnostic_lab',
    parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Tardeo',
    address: 'Shop No 5, Shastri Hall New Bldg, Javji Dadaji Marg, Tardeo Road, Mumbai 400007', homeCollectionAvailable: true,
    source: 'lalPathLabs', sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-diagnostic-centre-tardeo-road-mumbai-288897/Contact-Us',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    // Thyrocare's company-wide NABL claim is corroborated by independent
    // trade press (BW Healthcare World, Healthcare Radius), not just the
    // company's own site.
    city: 'MUMBAI', officialName: 'Thyrocare Aarogyam Centre — Colaba', facilityType: 'diagnostic_lab',
    parentOrganization: 'Thyrocare Technologies Ltd.', locality: 'Colaba',
    address: 'Shop No.16, Ground Floor, Hampton Court, Wodehouse Road, Colaba, Mumbai 400005', nablAccredited: true,
    website: 'https://www.thyrocare.com', source: 'thyrocare', sourceUrl: 'https://www.thyrocare.com/',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    city: 'MUMBAI', officialName: 'Agilus Diagnostics (formerly SRL) — Byculla', facilityType: 'diagnostic_lab',
    parentOrganization: 'Agilus Diagnostics Ltd.', locality: 'Byculla',
    address: 'Shop No 3, Dr BA Road, Salsette 27, Byculla, Mumbai 400027', source: 'agilus',
    sourceUrl: 'https://labs.agilusdiagnostics.com/agilus-diagnostics-byculla-mumbai-diagnostic-centre-byculla-mumbai-517952/Home',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
  {
    city: 'MUMBAI', officialName: 'Agilus Diagnostics (formerly SRL) — Andheri West (Versova)', facilityType: 'diagnostic_lab',
    parentOrganization: 'Agilus Diagnostics Ltd.', locality: 'Versova, Andheri West',
    address: 'Shop No 3, Suman CHS Ltd, Versova, Off Yari Road, Panch Marg, Andheri West, Mumbai 400061', source: 'agilus',
    sourceUrl: 'https://labs.agilusdiagnostics.com/agilus-diagnostics-versova-andheri-west-mumbai-diagnostic-centre-andheri-west-mumbai-517926/Home',
    verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI,
  },
];

const DOCTORS_MUMBAI = [
  { city: 'MUMBAI', fullName: 'Dr. Pravin Kahale', specialty: 'Cardiology', subSpecialty: 'Interventional Cardiology, Heart Failure, Heart Transplant', qualifications: 'MBBS, MD (General Medicine), DM (Cardiology), Fellowship Interventional Cardiology (Rambam Medical Center, Israel)', experienceYears: 20, facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/professionals/pravinkahale.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Jamshed Dalal', specialty: 'Cardiology', experienceYears: 45, facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/patients/findadoctor/cardiology.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Vijay Bang', specialty: 'Cardiology', qualifications: 'MD, DM, FCSI, FESC, FSCAI, FACC(USA)', experienceYears: 47, facility: 'Lilavati Hospital & Research Centre', source: 'lilavati', sourceUrl: 'https://www.lilavatihospital.com/specialities/cardiology', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Shahid A. Merchant', specialty: 'Cardiology', subSpecialty: 'Interventional Cardiology', qualifications: 'DM (Cardiology), MD (Medicine), DNB (Cardiology), FSCAI (USA)', facility: 'Lilavati Hospital & Research Centre', source: 'lilavati', sourceUrl: 'https://www.lilavatihospital.com/specialities/cardiology', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Snehal N Kothari', specialty: 'Cardiology', subSpecialty: 'Interventional Cardiology', qualifications: 'DM(Card), DNB(Card), MD(Med), FESC(EU), FACC(USA), FSCAI(USA)', facility: 'Lilavati Hospital & Research Centre', source: 'lilavati', sourceUrl: 'https://www.lilavatihospital.com/specialities/cardiology', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Rajesh N. Maniar', specialty: 'Orthopedics', subSpecialty: 'Joint Replacement', qualifications: 'M.Ch. Orth., M.S. (Orth), F.C.P.S. Orth., D. Orth, Fellow Joint Replacement', facility: 'Lilavati Hospital & Research Centre', source: 'lilavati', sourceUrl: 'https://www.lilavatihospital.com/Orthopaedics', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Sameer Ruparel', specialty: 'Orthopedics', subSpecialty: 'Arthroscopy & Sports Surgery', qualifications: 'M.S. Ortho, DNB Ortho, FASSI, FMISS (Japan), FAIMS (Aus)', facility: 'Lilavati Hospital & Research Centre', source: 'lilavati', sourceUrl: 'https://www.lilavatihospital.com/Orthopaedics', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Alaric Aroojis', specialty: 'Orthopedics', subSpecialty: 'Pediatric Orthopedics', qualifications: 'M.S. (Ortho), D\'Ortho, DNB (Ortho)', facility: 'Lilavati Hospital & Research Centre', source: 'lilavati', sourceUrl: 'https://www.lilavatihospital.com/Orthopaedics', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Anand Joshi', specialty: 'Gastroenterology', qualifications: 'MBBS, MD', facility: 'P.D. Hinduja Hospital & Medical Research Centre', source: 'hinduja', sourceUrl: 'https://www.hindujahospital.com/speciality/gastroenterology-and-liver-care/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Devendra Desai', specialty: 'Gastroenterology', qualifications: 'DNB (Gastroenterology), MD (General Medicine), MBBS', facility: 'P.D. Hinduja Hospital & Medical Research Centre', source: 'hinduja', sourceUrl: 'https://www.hindujahospital.com/speciality/gastroenterology-and-liver-care/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Philip Abraham', specialty: 'Gastroenterology', qualifications: 'MBBS, MD (Gen. Med.), FCPS (Gen. Med.), DNB (Gastro)', facility: 'P.D. Hinduja Hospital & Medical Research Centre', source: 'hinduja', sourceUrl: 'https://www.hindujahospital.com/speciality/gastroenterology-and-liver-care/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Charulata Sankhla', specialty: 'Neurology', facility: 'P.D. Hinduja Hospital & Medical Research Centre', source: 'hinduja', sourceUrl: 'https://www.hindujahospital.com/speciality/centre-neuro-care/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Abhaya Kumar', specialty: 'Neurosurgery', qualifications: 'MS (Gen. Surgery), DNB (Gen. Surgery), FRCS (Gen. Surgery), FRCS (Neurosurgery)', facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/patients/findadoctor/neurosurgery.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Akshat Kayal', specialty: 'Neurosurgery', qualifications: 'MS (Gen. Surgery), M.Ch (Neurosurgery)', facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/patients/findadoctor/neurosurgery.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Anshumala Shukla Kulkarni', specialty: 'Obstetrics & Gynecology', experienceYears: 19, facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/departments/centresofexcellence/specialists/centrefor_motherchild.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Santanu Sen', specialty: 'Pediatrics', subSpecialty: 'Pediatric Hematology-Oncology', experienceYears: 23, facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/patients/findadoctor/paediatrics.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Jawaharlal Mansukhani', specialty: 'Dermatology', qualifications: 'MBBS, MD', experienceYears: 43, facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/patients/findadoctor/dermatology.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Reshma T. Vishnani', specialty: 'Dermatology', qualifications: 'MBBS, DNB (Dermatology), USMLE Certified', facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/patients/findadoctor/dermatology.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  // Downgraded (Phase 1A quality pass): not direct-fetched from an
  // individual faculty profile page — his role/affiliation was
  // corroborated via search, not an official bio page load.
  { city: 'MUMBAI', fullName: 'Dr. Sudeep Gupta', specialty: 'Oncology', subSpecialty: 'Medical Oncology (breast & gynaecological cancers)', facility: 'Tata Memorial Hospital', source: 'tataMemorial', sourceUrl: 'https://tmc.gov.in/About', verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. M. M. Bahadur', specialty: 'Nephrology', facility: 'Jaslok Hospital & Research Centre', source: 'jaslok', sourceUrl: 'https://www.jaslokhospital.net/speciality/best-nephrology-hospital-in-mumbai', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Rushi Deshpande', specialty: 'Nephrology', facility: 'Jaslok Hospital & Research Centre', source: 'jaslok', sourceUrl: 'https://www.jaslokhospital.net/speciality/best-nephrology-hospital-in-mumbai', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Sumeet Singhania', specialty: 'Pulmonology', qualifications: 'MD (General Medicine), MRCP (UK), CCST (Respiratory & Internal Medicine, UK)', experienceYears: 20, facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/professionals/sumeetsinghania.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. H. B. Chandalia', specialty: 'Endocrinology', facility: 'Breach Candy Hospital Trust', source: 'breachCandy', sourceUrl: 'https://www.breachcandyhospital.org/Endocrinology', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Niren Dongre', specialty: 'Ophthalmology', subSpecialty: 'Retina', qualifications: 'MBBS, DO, DNB, FMRF', experienceYears: 22, facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/professionals/nirendongre.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Anuradha Rao', specialty: 'Ophthalmology', qualifications: 'MBBS, DOMS, MS (Ophthalmology)', experienceYears: 38, facility: 'Kokilaben Dhirubhai Ambani Hospital & Medical Research Institute', source: 'kokilaben', sourceUrl: 'https://www.kokilabenhospital.com/professionals/anuradharao.html', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', fullName: 'Dr. Kersi Chavda', specialty: 'Psychiatry', qualifications: 'DPM, FIPS, FIAPP, FAPA', facility: 'P.D. Hinduja Hospital & Medical Research Centre', source: 'hinduja', sourceUrl: 'https://www.hindujahospital.com/doctors/kersi-chavda/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
];

// ---------------------------------------------------------------------------
// PHASE 1B — BENGALURU, HYDERABAD, CHENNAI, KOLKATA, PUNE, AHMEDABAD
// Same methodology as Delhi/Mumbai, with the Phase 1A lesson applied from
// the start: Category C (search-snippet-only) evidence is recorded as
// 'unverified' immediately, not provider_verified-then-downgraded.
// ---------------------------------------------------------------------------
const LAST_VERIFIED_1B = '2026-10-04';

const FACILITIES_BENGALURU = [
  { city: 'BENGALURU', officialName: 'Apollo Hospitals Bannerghatta Road', facilityType: 'hospital', parentOrganization: 'Apollo Hospitals Enterprise', locality: 'Bannerghatta Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', officialName: 'Apollo Hospitals Jayanagar', facilityType: 'hospital', parentOrganization: 'Apollo Hospitals Enterprise', locality: 'Jayanagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', officialName: 'Apollo Hospitals Sheshadripuram', facilityType: 'hospital', parentOrganization: 'Apollo Hospitals Enterprise', locality: 'Sheshadripuram', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', officialName: 'Manipal Hospitals Old Airport Road', facilityType: 'hospital', parentOrganization: 'Manipal Health Enterprises', locality: 'Kodihalli', address: '98, HAL Old Airport Road, Kodihalli, Bengaluru, Karnataka 560017', emergencyAvailable: true, website: 'https://www.manipalhospitals.com', source: 'manipalHospitals', sourceUrl: 'https://www.manipalhospitals.com/oldairportroad/contact-us/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', officialName: 'Mazumdar Shaw Medical Centre (Narayana Health City)', facilityType: 'hospital', parentOrganization: 'Narayana Health', locality: 'Bommasandra', address: '258/A, Bommasandra Industrial Area, Hosur Road, Anekal Taluk, Bangalore, Karnataka 560099', specialtiesOffered: ['Cancer Care', 'Cardiac Sciences', 'Neuro Sciences', 'Gastro Sciences', 'Orthopaedics', 'Renal Sciences'], website: 'https://www.narayanahealth.org', source: 'narayanaHealth', sourceUrl: 'https://www.narayanahealth.org/hospitals-clinics/bangalore/mazumdar-shaw-medical-centre-bommasandra', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  // Downgraded at research time: fortishealthcare.com blocked WebFetch
  // (403) on every attempt; evidence is search-snippet only.
  { city: 'BENGALURU', officialName: 'Fortis Hospital, Bannerghatta Road', facilityType: 'hospital', parentOrganization: 'Fortis Healthcare', locality: 'Bannerghatta Road', address: '154/9, Bannerghatta Road, Opposite IIM-B, Bengaluru, Karnataka 560076', website: 'https://www.fortishealthcare.com', source: 'fortis', sourceUrl: 'https://www.indiacustomercare.com/fortis-hospital-bannerghatta-bengaluru-contact-no-08066214444', verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const LABS_BENGALURU = [
  { city: 'BENGALURU', officialName: 'Dr Lal PathLabs — Electronic City', facilityType: 'diagnostic_lab', parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Electronic City', address: 'No 62, 1st Floor, Sapna Complex, Neeladri Road, Phase 1, Electronic City, Bengaluru, Karnataka 560100', homeCollectionAvailable: true, website: 'https://www.lalpathlabs.com', source: 'lalPathLabs', sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-diagnostic-centre-electronic-city-bengaluru-288491/Contact-Us', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', officialName: 'Dr Lal PathLabs — HSR Layout', facilityType: 'diagnostic_lab', parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'HSR Layout', address: '184/a, basement Shop No.2, Club Rd, 22nd Cross, Sec 3, HSR Layout, Bengaluru, Karnataka 560102', homeCollectionAvailable: true, source: 'lalPathLabs', sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-diagnostic-centre-hsr-layout-bengaluru-290151/Contact-Us', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  // Downgraded at research time: metropolisindia.com blocked WebFetch (403
  // / SSL handshake failure) on every attempt; evidence is search-snippet only.
  { city: 'BENGALURU', officialName: 'Metropolis Healthcare — Koramangala', facilityType: 'diagnostic_lab', parentOrganization: 'Metropolis Healthcare Ltd.', locality: 'Koramangala', address: 'No 8, 1st Main Road, 1st Block, Jakkasandra, Koramangala, Bengaluru - 560034', website: 'https://www.metropolisindia.com', source: 'metropolis', sourceUrl: 'https://labs.metropolisindia.com/metropolis-healthcare-ltd-r-v-metropolis-lab-diagnostic-centre-koramangala-bengaluru-93469/Contact-Us', verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const DOCTORS_BENGALURU = [
  { city: 'BENGALURU', fullName: 'Dr. Ramesh B', specialty: 'Cardiology', qualifications: 'MBBS, MD (Gen. Med.), DM (Cardio)', experienceYears: 27, facility: 'Apollo Hospitals Bannerghatta Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Abhijit Vilas Kulkarni', specialty: 'Cardiology', qualifications: 'MBBS, MD, DM (Cardio)', experienceYears: 10, facility: 'Apollo Hospitals Jayanagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Ramamurthy Bingi', specialty: 'Cardiology', qualifications: 'MD (Med), DM (Cardiology)', experienceYears: 35, facility: 'Apollo Hospitals Jayanagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Surendra V H H', specialty: 'Dermatology', qualifications: 'MBBS, DVD, MD', experienceYears: 40, facility: 'Apollo Hospitals Bannerghatta Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/dermatologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Girish Panth', specialty: 'Dermatology', qualifications: 'MBBS, MD (Derma & Venereology)', experienceYears: 35, facility: 'Apollo Hospitals Bannerghatta Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/dermatologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Sanjay Pai', specialty: 'Orthopedics', qualifications: 'MBBS, MS (Ortho)', experienceYears: 38, facility: 'Apollo Hospitals Jayanagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Dilip Gopalakrishnan', specialty: 'Orthopedics', qualifications: 'MBBS, D.Ortho, MS (Ortho)', experienceYears: 36, facility: 'Apollo Hospitals Jayanagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Poonam K Shetty', specialty: 'Pediatrics', consultationFee: 1000, facility: 'Apollo Hospitals, Bengaluru', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Obul Reddy', specialty: 'Pediatrics', consultationFee: 850, facility: 'Apollo Hospitals, Bengaluru', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Praveen Kumar H R', specialty: 'Gastroenterology', experienceYears: 26, consultationFee: 800, facility: 'Apollo Hospitals Sheshadripuram', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/gastroenterologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Parvesh Kumar Jain', specialty: 'Gastroenterology', experienceYears: 11, facility: 'Apollo Hospitals Jayanagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/gastroenterologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Deepak Bolbandi', specialty: 'Urology', qualifications: 'MBBS, MS, DNB, MCh Urology', experienceYears: 24, consultationFee: 950, facility: 'Apollo Hospitals Bannerghatta Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/urologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Srinath N', specialty: 'Urology', qualifications: 'MBBS, MS, MCh Urology', experienceYears: 21, consultationFee: 1250, facility: 'Apollo Hospitals Jayanagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/urologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Sunil Narayan Dutt', specialty: 'ENT', qualifications: 'MS ENT', experienceYears: 30, facility: 'Apollo Hospitals, Bengaluru', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/ent-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. Jagadish Agadi', specialty: 'Neurology', experienceYears: 27, consultationFee: 900, facility: 'Apollo Hospitals Sheshadripuram', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/neurologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', fullName: 'Dr. B Nataraju', specialty: 'Neurology', experienceYears: 32, consultationFee: 1200, facility: 'Apollo Medical Center, Marathahalli', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/neurologists-in-bangalore-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const FACILITIES_HYDERABAD = [
  { city: 'HYDERABAD', officialName: 'Apollo Hospitals Jubilee Hills', facilityType: 'hospital', parentOrganization: 'Apollo Hospitals Enterprise', locality: 'Jubilee Hills', address: 'Road No 72, opposite Bharatiya Vidya Bhavan School, Film Nagar, Jubilee Hills, Hyderabad, Telangana 500033', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', officialName: 'Yashoda Hospitals, Somajiguda', facilityType: 'hospital', parentOrganization: 'Yashoda Hospitals', locality: 'Somajiguda', address: '6-3-905, Raj Bhavan Rd, Matha Nagar, Somajiguda, Hyderabad, Telangana 500082', specialtiesOffered: ['Oncology', 'Cardiology', 'CT Surgery', 'Gastroenterology', 'Orthopedics', 'Nephrology', 'Neurology', 'Pediatrics', 'Pulmonology', 'Urology', 'General Surgery'], website: 'https://www.yashodahospitals.com', source: 'yashodaHospitals', sourceUrl: 'https://www.yashodahospitals.com/locations/somajiguda/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', officialName: 'CARE Hospitals, HITEC City', facilityType: 'hospital', parentOrganization: 'CARE Hospitals', locality: 'HITEC City', address: 'Old Mumbai Highway, Near Cyberabad Police Commissionerate, Jayabheri Pine Valley, HITEC City, Hyderabad, Telangana 500032', specialtiesOffered: ['Cardiology', 'Cardiac Surgery', 'Neurosciences', 'Orthopedics', 'Pediatrics', 'Oncology', 'Gastroenterology', 'Nephrology', 'Pulmonology', 'Ophthalmology'], accreditation: ['NABH', 'NABL'], website: 'https://www.carehospitals.com', source: 'careHospitals', sourceUrl: 'https://www.carehospitals.com/hospital-detail/care-hospital-hi-tech-city', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  // Downgraded at research time: search-snippet evidence only, no direct
  // page fetch of a Narayana Hyderabad-own source was obtained.
  { city: 'HYDERABAD', officialName: 'Malla Reddy Narayana Multispecialty Hospital', facilityType: 'hospital', parentOrganization: 'Narayana Health', locality: 'Jeedimetla', address: '#1-1-216, Suraram X Road, Jeedimetla, Hyderabad, Telangana 500055', website: 'https://www.narayanahealth.org', source: 'narayanaHealth', sourceUrl: 'https://www.healthians.com/scan-lab-classified/malla-reddy-narayana-hospital-jeedimetla-hyderabad', verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const LABS_HYDERABAD = [
  { city: 'HYDERABAD', officialName: 'Dr Lal PathLabs — Gachibowli', facilityType: 'diagnostic_lab', parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Gachibowli', address: 'Plot No 22, Ayyappa Arcade, Jhanardhan Hills, Gachibowli, Hyderabad - 500032', homeCollectionAvailable: true, website: 'https://www.lalpathlabs.com', source: 'lalPathLabs', sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-blood-testing-service-gachibowili-hyderabad-288915/Contact-Us', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', officialName: 'Dr Lal PathLabs — Kukatpally', facilityType: 'diagnostic_lab', parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Kukatpally', address: 'House No 5/5/35/240/1/B, Vignanpuri Colony, Mythri Ngr, Kukatpally, Hyderabad, Telangana 500072', homeCollectionAvailable: true, source: 'lalPathLabs', sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-diagnostic-centre-kukatpally-hyderabad-290699/Contact-Us', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const DOCTORS_HYDERABAD = [
  { city: 'HYDERABAD', fullName: 'Dr. Manoj Kumar Agarwala', specialty: 'Cardiology', qualifications: 'MBBS, MD, DM, FACC, FACAI', experienceYears: 30, consultationFee: 1500, facility: 'Apollo Hospitals Jubilee Hills', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Pratap Chandra Rath', specialty: 'Cardiology', qualifications: 'MBBS, MD, DM, FICC, FACC, FESC', experienceYears: 35, consultationFee: 1500, facility: 'Apollo Hospitals Jubilee Hills', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Vijay Dikshit', specialty: 'Cardiology', subSpecialty: 'Cardiothoracic & Vascular Surgery', experienceYears: 45, consultationFee: 1500, facility: 'Apollo Hospitals, Hyderabad', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Jairam Chandra Pingle', specialty: 'Orthopedics', experienceYears: 45, consultationFee: 1500, facility: 'Apollo Hospitals Jubilee Hills', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Deepthi Nandan Reddy', specialty: 'Orthopedics', experienceYears: 30, consultationFee: 1000, facility: 'Apollo Hospitals, Financial District, Hyderabad', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Balvardhan Reddy', specialty: 'Orthopedics', experienceYears: 25, consultationFee: 1500, facility: 'Apollo Hospitals Jubilee Hills', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. S Madhuri', specialty: 'Dermatology', qualifications: 'MBBS, MD, DVL, DNB', experienceYears: 10, consultationFee: 700, facility: 'Apollo Hospitals, Secunderabad', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/dermatologists-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Vijaya Gowri Bandaru', specialty: 'Dermatology', qualifications: 'MBBS, DDVL, DNB (DVL)', experienceYears: 20, consultationFee: 1000, facility: 'Apollo Hospitals, Financial District, Hyderabad', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/dermatologists-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Saguna Puttoo', specialty: 'Dermatology', qualifications: 'MBBS (Hons), DVD, DNB', experienceYears: 26, consultationFee: 1200, facility: 'Apollo Medical Centre, Kondapur', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/dermatologists-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Sharmila Pendyala', specialty: 'Pediatrics', qualifications: 'MBBS, MD Pediatrics', experienceYears: 23, consultationFee: 1000, facility: 'Apollo Hospitals, Hyderabad', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Narsing Rao J', specialty: 'Pediatrics', experienceYears: 12, consultationFee: 800, facility: 'Apollo Hospitals, Hyderabad', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Tarang K Vora', specialty: 'Neurosurgery', subSpecialty: 'Pediatric Neurosurgery', experienceYears: 11, consultationFee: 1500, facility: 'Apollo Hospitals, Hyderabad', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', fullName: 'Dr. Durga Padmaja', specialty: 'Pediatrics', experienceYears: 20, consultationFee: 500, facility: 'Apollo Hospitals, Hyderabad', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-hyderabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const FACILITIES_CHENNAI = [
  { city: 'CHENNAI', officialName: 'Apollo Hospitals Greams Road', facilityType: 'hospital', parentOrganization: 'Apollo Hospitals Enterprise', locality: 'Thousand Lights', address: 'Greams Lane, 21, Greams Rd, Thousand Lights West, Chennai, Tamil Nadu 600006', specialtiesOffered: ['Cardiology', 'Neurology', 'Orthopaedics', 'Oncology', 'Gastroenterology', 'General Medicine'], accreditation: ['NABH'], website: 'https://www.apollohospitals.com', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/hospital/apollo-hospitals-greams-road-in-chennai-7fc430f1-249f-4440-81b4-9d0e3c4565f7', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  // Govt listing corroborates existence/address (Category B); not the
  // provider's own fortishealthcare.com site (consistently 403-blocked).
  { city: 'CHENNAI', officialName: 'Fortis Malar Hospital', facilityType: 'hospital', parentOrganization: 'Fortis Healthcare', locality: 'Adyar', address: 'No. 52, 1st Main Rd, Gandhi Nagar, Adyar, Chennai, Tamil Nadu 600020', source: 'chennaiGovtListing', sourceUrl: 'https://chennai.nic.in/public-utility/fortis-malar-hospital/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', officialName: 'MIOT International', facilityType: 'hospital', parentOrganization: 'MIOT International (independent)', locality: 'Manapakkam', address: '4/112, Mount Poonamallee Road, Manapakkam, Chennai – 600089', emergencyAvailable: true, website: 'https://www.miotinternational.com', source: 'miotInternational', sourceUrl: 'https://www.miotinternational.com/contact-us/get-in-touch/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const LABS_CHENNAI = [
  { city: 'CHENNAI', officialName: 'Dr Lal PathLabs — Adyar', facilityType: 'diagnostic_lab', parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Adyar', address: 'No 14/1, Ground Floor, Gandhi Nagar, Canal Bank Road, Adyar, Chennai, Tamil Nadu 600020', homeCollectionAvailable: true, website: 'https://www.lalpathlabs.com', source: 'lalPathLabs', sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-diagnostic-centre-adyar-chennai-387123/Contact-Us', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const DOCTORS_CHENNAI = [
  { city: 'CHENNAI', fullName: 'Dr. Robert Mao', specialty: 'Cardiology', experienceYears: 35, facility: 'Apollo Hospitals Greams Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Rajeshwari Nayak', specialty: 'Cardiology', experienceYears: 24, facility: 'Apollo Hospitals Greams Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Anand Gnanaraj', specialty: 'Cardiology', experienceYears: 33, facility: 'Apollo Hospitals Greams Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Madan Mohan Reddy', specialty: 'Orthopedics', qualifications: 'MBBS, MS, MD, FRCS', experienceYears: 25, consultationFee: 2000, facility: 'Apollo Hospitals Greams Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Arun Kumar Ramanathan', specialty: 'Orthopedics', subSpecialty: 'Foot & Ankle Surgery, Joint Replacement', experienceYears: 25, consultationFee: 1500, facility: 'Apollo Hospitals, OMR, Chennai', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Venkataramanan Swaminathan', specialty: 'Orthopedics', qualifications: 'MBBS, MS, D Orth', experienceYears: 24, consultationFee: 1500, facility: 'Apollo Medical Centre, Kotturpuram', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Satheesh Chitapuram', specialty: 'Pediatrics', experienceYears: 36, facility: 'Apollo Hospitals Greams Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Latha Vishwanathan', specialty: 'Pediatrics', experienceYears: 30, facility: 'Apollo Hospitals Greams Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Dolly Lakhani', specialty: 'Pediatrics', experienceYears: 21, facility: 'Apollo Hospitals Greams Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Pushpa Gnanaraj', specialty: 'Dermatology', experienceYears: 20, facility: 'Apollo Hospitals Greams Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/dermatologists-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'CHENNAI', fullName: 'Dr. Murlidhar Rajagopalan', specialty: 'Dermatology', experienceYears: 33, facility: 'Apollo Hospitals Greams Road', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/dermatologists-in-chennai-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const FACILITIES_KOLKATA = [
  { city: 'KOLKATA', officialName: 'Apollo Multispeciality Hospitals (Apollo Gleneagles)', facilityType: 'hospital', parentOrganization: 'Apollo Hospitals Enterprise', locality: 'Kankurgachi', address: '58, Canal Circular Rd, Kadapara, Phool Bagan, Kankurgachi, Kolkata, West Bengal 700054', specialtiesOffered: ['Cardiology', 'Neurology', 'Oncology', 'Gastroenterology', 'Orthopedics', 'General Surgery'], accreditation: ['JCI', 'NABH'], source: 'apollo247', sourceUrl: 'https://www.apollo247.com/hospital/apollo-multispeciality-hospitals-kolkata-in-kolkata-2fdb5332-6678-4fbb-bfd2-6ca6f77cfbcb', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  // Downgraded at research time: search-snippet/aggregator evidence only.
  { city: 'KOLKATA', officialName: 'AMRI Hospitals, Salt Lake', facilityType: 'hospital', parentOrganization: 'AMRI Hospitals', locality: 'Salt Lake, Sector III', address: '17 Lane, Central Park Road, JC Block, Sector III, Bidhan Nagar, Kolkata, West Bengal 700098', source: 'justdialAggregator', sourceUrl: 'https://www.myupchar.com/en/hospitals/kolkata/amri-hospitals-ltd-813', verificationStatus: 'unverified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const LABS_KOLKATA = [
  { city: 'KOLKATA', officialName: 'Dr Lal PathLabs — Rajarhat', facilityType: 'diagnostic_lab', parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Rajarhat', address: 'No G 5B, Centrus Mall, Newtown, Action Area 2, Rajarhat, Kolkata, West Bengal 700156', homeCollectionAvailable: true, website: 'https://www.lalpathlabs.com', source: 'lalPathLabs', sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-diagnostic-centre-rajarhat-kolkata-288111/Contact-Us', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const DOCTORS_KOLKATA = [
  { city: 'KOLKATA', fullName: 'Dr. Ashfaque Ahmed', specialty: 'Cardiology', consultationFee: 2000, facility: 'Apollo Multispeciality Hospitals, Kolkata', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-kolkata-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'KOLKATA', fullName: 'Dr. A K Bardhan', specialty: 'Cardiology', experienceYears: 42, facility: 'Apollo Multispeciality Hospitals, Kolkata', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-kolkata-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'KOLKATA', fullName: 'Dr. Nabarun Roy', specialty: 'Cardiology', experienceYears: 11, facility: 'Apollo Multispeciality Hospitals, Kolkata', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-kolkata-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'KOLKATA', fullName: 'Dr. Kushal Nag', specialty: 'Orthopedics', subSpecialty: 'Foot & Ankle Surgery', experienceYears: 20, consultationFee: 1700, facility: 'Apollo Multispeciality Hospitals, Kolkata', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-kolkata-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'KOLKATA', fullName: 'Dr. Krishna Shankar Singh', specialty: 'Orthopedics', subSpecialty: 'Orthopedic Trauma', experienceYears: 12, consultationFee: 1500, facility: 'Apollo Multispeciality Hospitals, Kolkata', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-kolkata-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'KOLKATA', fullName: 'Dr. Soumen Kar', specialty: 'Orthopedics', subSpecialty: 'Joint Replacement', experienceYears: 13, consultationFee: 1000, facility: 'Apollo Multispeciality Hospitals, Kolkata', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-kolkata-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'KOLKATA', fullName: 'Dr. Avishek Poddar', specialty: 'Pediatrics', experienceYears: 10, consultationFee: 800, facility: 'Apollo Multispeciality Hospitals, Kolkata', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-kolkata-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'KOLKATA', fullName: 'Dr. Agni Sekhar Saha', specialty: 'Pediatrics', experienceYears: 32, consultationFee: 1000, facility: 'Apollo Multispeciality Hospitals, Kolkata', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-kolkata-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'KOLKATA', fullName: 'Dr. Nikhil Sonthalia', specialty: 'Gastroenterology', qualifications: 'MBBS, MD, DM (Gastro), DNB (Gastro)', experienceYears: 15, consultationFee: 2500, facility: 'Apollo Multispeciality Hospitals, Kolkata', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/gastroenterologists-in-kolkata-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const FACILITIES_PUNE = [
  { city: 'PUNE', officialName: 'Apollo Hospitals, Pune', facilityType: 'hospital', parentOrganization: 'Apollo Hospitals Enterprise', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-pune-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'PUNE', officialName: 'Grant Medical Foundation — Ruby Hall Clinic', facilityType: 'hospital', parentOrganization: 'Grant Medical Foundation', locality: 'Sangamvadi', address: '40, Sassoon Road, Sangamvadi, Pune, Maharashtra 411001', specialtiesOffered: ['Cardiac Sciences', 'Cancer Services', 'Neurosciences', 'Orthopedic Surgery', 'Transplantation', 'Pediatrics'], accreditation: ['NABH', 'NABL', 'CAHO', 'Green OT'], website: 'https://rubyhall.com', source: 'rubyHallClinic', sourceUrl: 'https://rubyhall.com/contact-us/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const LABS_PUNE = [
  { city: 'PUNE', officialName: 'Dr Lal PathLabs — Viman Nagar', facilityType: 'diagnostic_lab', parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Viman Nagar', address: 'Ground Floor, Anand Emerald, New Airport Rd, Sakore Nagar, Viman Nagar, Pune, Maharashtra 411014', homeCollectionAvailable: true, website: 'https://www.lalpathlabs.com', source: 'lalPathLabs', sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-medical-laboratory-viman-nagar-pune-289022/Contact-Us', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const DOCTORS_PUNE = [
  { city: 'PUNE', fullName: 'Dr. Mandar Deo', specialty: 'Cardiology', experienceYears: 26, consultationFee: 1200, facility: 'Apollo Hospitals, Pune', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-pune-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'PUNE', fullName: 'Dr. Swapnil Mate', specialty: 'Cardiology', experienceYears: 9, facility: 'Apollo Clinic, Viman Nagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-pune-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'PUNE', fullName: 'Dr. Bhushan Ashok Bari', specialty: 'Cardiology', experienceYears: 15, consultationFee: 1000, facility: 'Apollo Clinic, Wanowrie', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-pune-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'PUNE', fullName: 'Dr. Nishit Shah', specialty: 'Orthopedics', qualifications: 'MCh (Hip/Knee)', subSpecialty: 'Shoulder Surgery, Sports Injuries', experienceYears: 10, consultationFee: 1000, facility: 'Apollo Hospitals, Pune', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-pune-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'PUNE', fullName: 'Dr. Chaitrali Gundawar', specialty: 'Orthopedics', consultationFee: 800, facility: 'Apollo Hospitals, Pune', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-pune-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'PUNE', fullName: 'Dr. Sameer Desai', specialty: 'Orthopedics', experienceYears: 25, consultationFee: 800, facility: 'Apollo Hospitals, Pune', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-pune-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'PUNE', fullName: 'Dr. Abhijit Bagde', specialty: 'Pediatrics', qualifications: 'MBBS, DNB Pediatrics', experienceYears: 18, consultationFee: 1700, facility: 'Apollo Hospitals, Pune', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-pune-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'PUNE', fullName: 'Dr. Shirish Kankariya', specialty: 'Pediatrics', experienceYears: 21, consultationFee: 800, facility: 'Apollo Hospitals, Pune', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-pune-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const FACILITIES_AHMEDABAD = [
  // Note: this facility's real address is in Gandhinagar, the adjacent
  // capital city, not Ahmedabad proper — the same honest caveat applied to
  // Delhi's Medanta/Gurugram entry in Phase 1A. Apollo247 itself markets
  // and search-tags this facility under "Ahmedabad".
  { city: 'GANDHINAGAR', officialName: 'Apollo Hospitals Gandhinagar', facilityType: 'hospital', parentOrganization: 'Apollo Hospitals Enterprise', locality: 'GIDC Estate, Gandhinagar', address: 'Plot No.1A, Sarkhej - Gandhinagar Highway, Bhat, G.I.D.C. Estate, Gandhinagar, Gujarat 382424', source: 'gandhinagarGovtListing', sourceUrl: 'https://gandhinagar.nic.in/public-utility/apollo-hospital/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'AHMEDABAD', officialName: 'Marengo CIMS Hospital (formerly CIMS Hospital)', facilityType: 'hospital', parentOrganization: 'Marengo Asia Healthcare', locality: 'Sola', address: 'Plot No. 67/1, Opp. Panchamrut Bunglows, Near Shukan Mall, Off Science City Road, Sola, Ahmedabad – 380060', accreditation: ['JCI', 'Green Hospital'], website: 'https://www.cims.org', source: 'cimsMarengo', sourceUrl: 'https://www.cims.org/contact/', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'AHMEDABAD', officialName: 'Sterling Hospitals, Memnagar', facilityType: 'hospital', parentOrganization: 'Sterling Hospitals', locality: 'Memnagar', address: 'Sterling Hospital Rd, near Maharaja Agrasen Vidhyalaya, Memnagar, Ahmedabad, Gujarat 380052', accreditation: ['NABH'], emergencyAvailable: true, website: 'https://www.sterlinghospitals.com', source: 'sterlingHospitals', sourceUrl: 'https://www.sterlinghospitals.com/contactus', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const LABS_AHMEDABAD = [
  { city: 'AHMEDABAD', officialName: 'Dr Lal PathLabs — Ambawadi', facilityType: 'diagnostic_lab', parentOrganization: 'Dr Lal PathLabs Ltd.', locality: 'Ambawadi', address: 'No A 103/104, Aasthan Complex, Ambawadi, Ahmedabad, Gujarat 380015', homeCollectionAvailable: true, website: 'https://www.lalpathlabs.com', source: 'lalPathLabs', sourceUrl: 'https://labs.lalpathlabs.com/dr-lal-pathlabs-patient-service-centre-diagnostic-centre-ambawadi-ahmedabad-288923/Contact-Us', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const DOCTORS_AHMEDABAD = [
  { city: 'GANDHINAGAR', fullName: 'Dr. Lal Daga', specialty: 'Cardiology', qualifications: 'MBBS, DNB (Medicine & Cardiology), FESC', experienceYears: 20, consultationFee: 1700, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Sameer Dani', specialty: 'Cardiology', qualifications: 'MBBS, MD, DM (Cardiology)', experienceYears: 27, consultationFee: 1100, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Jayesh Prajapati', specialty: 'Cardiology', qualifications: 'MBBS, MD (Medicine), DM (Cardiology)', experienceYears: 19, consultationFee: 2300, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Hasit Joshi', specialty: 'Cardiology', qualifications: 'MBBS, MD (Medicine), DM (Cardiology)', experienceYears: 19, consultationFee: 1600, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Subir Ghosh', specialty: 'Cardiology', qualifications: 'MBBS, MD (Medicine), DM (Cardiology)', experienceYears: 16, consultationFee: 1600, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Sharad Jain', specialty: 'Cardiology', qualifications: 'MBBS, MD (Medicine), DM (Cardiology)', experienceYears: 21, consultationFee: 1800, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/cardiologists-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Krunal Soni', specialty: 'Orthopedics', experienceYears: 14, consultationFee: 1200, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Jatin Vakhariya', specialty: 'Orthopedics', experienceYears: 15, consultationFee: 1200, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Daria Singh', specialty: 'Orthopedics', experienceYears: 25, consultationFee: 2000, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Navneet Saraiya', specialty: 'Neurosurgery', subSpecialty: 'Spine Surgery', experienceYears: 19, consultationFee: 1700, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/orthopaedics-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'GANDHINAGAR', fullName: 'Dr. Deepti Pai Dave', specialty: 'General Surgery', subSpecialty: 'Pediatric Surgery', qualifications: 'M.Ch (PGI Chandigarh)', experienceYears: 7, consultationFee: 800, facility: 'Apollo Hospitals Gandhinagar', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'AHMEDABAD', fullName: 'Dr. Bansal Lanukiya', specialty: 'Pediatrics', qualifications: 'MD Pediatrics', experienceYears: 5, consultationFee: 400, facility: 'Sharda Children Hospital', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'AHMEDABAD', fullName: 'Dr. Parthiv Shah', specialty: 'Pediatrics', qualifications: 'MD Pediatrics', experienceYears: 23, consultationFee: 500, facility: 'Hitarth Children Hospital', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'AHMEDABAD', fullName: 'Dr. Kairav Arvind Kothari', specialty: 'Pediatrics', qualifications: 'MD Pediatrics', experienceYears: 27, consultationFee: 600, facility: 'Kothari Children Hospital', source: 'apollo247', sourceUrl: 'https://www.apollo247.com/doctors/paediatricians-in-ahmedabad-scity', verificationStatus: 'provider_verified', lastVerifiedAt: LAST_VERIFIED_1B },
];

const FACILITIES = [
  ...FACILITIES_DELHI, ...LABS_DELHI, ...FACILITIES_MUMBAI, ...LABS_MUMBAI,
  ...FACILITIES_BENGALURU, ...LABS_BENGALURU, ...FACILITIES_HYDERABAD, ...LABS_HYDERABAD,
  ...FACILITIES_CHENNAI, ...LABS_CHENNAI, ...FACILITIES_KOLKATA, ...LABS_KOLKATA,
  ...FACILITIES_PUNE, ...LABS_PUNE, ...FACILITIES_AHMEDABAD, ...LABS_AHMEDABAD,
];

const DOCTORS = [
  ...DOCTORS_DELHI, ...DOCTORS_MUMBAI, ...DOCTORS_BENGALURU, ...DOCTORS_HYDERABAD,
  ...DOCTORS_CHENNAI, ...DOCTORS_KOLKATA, ...DOCTORS_PUNE, ...DOCTORS_AHMEDABAD,
];

// Phase 1A quality pass: real facility-test relationships, each directly
// verified via the lab's own official city-specific test page (WebFetch,
// not a search snippet). Only Dr Lal PathLabs is represented here — its
// site has a clean per-city, per-test URL structure that was directly
// fetchable; Metropolis's equivalent pages (metropolisindia.com/parameter/
// mumbai/...) returned HTTP 403 on every WebFetch attempt, so no
// relationship was recorded for Metropolis despite search evidence that
// city-specific pages exist — search-snippet-only evidence is not enough
// to establish a priced relationship (see Part 4 of the research log).
// Price is omitted (not invented) where the live page itself showed no
// real figure (Dr Lal PathLabs Mumbai's Vitamin D page displayed a
// placeholder "₹0"). Linked to both of that city's Dr Lal PathLabs
// branches since the service/pricing is explicitly city-wide (home
// collection), not tied to one specific branch address.
const LALPATHLABS_SOURCE = 'lalPathLabs';
const FACILITY_TESTS = [
  { city: 'DELHI', facility: 'Dr Lal PathLabs — Karol Bagh', test: 'Complete Blood Count', price: 340, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/delhi', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', facility: 'Dr Lal PathLabs — Connaught Place', test: 'Complete Blood Count', price: 340, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/delhi', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', facility: 'Dr Lal PathLabs — Karol Bagh', test: 'Glycated Hemoglobin', price: 430, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/hba1c/delhi', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', facility: 'Dr Lal PathLabs — Connaught Place', test: 'Glycated Hemoglobin', price: 430, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/hba1c/delhi', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', facility: 'Dr Lal PathLabs — Karol Bagh', test: 'Thyroid Profile', price: 540, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/thyroid-profile-total/delhi', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'DELHI', facility: 'Dr Lal PathLabs — Connaught Place', test: 'Thyroid Profile', price: 540, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/thyroid-profile-total/delhi', lastVerifiedAt: LAST_VERIFIED_DELHI },
  { city: 'MUMBAI', facility: 'Dr Lal PathLabs — Andheri West', test: 'Complete Blood Count', price: 250, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/mumbai', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', facility: 'Dr Lal PathLabs — Tardeo Road', test: 'Complete Blood Count', price: 250, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/mumbai', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', facility: 'Dr Lal PathLabs — Andheri West', test: 'Thyroid Profile', price: 540, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/thyroid-profile-total/mumbai', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', facility: 'Dr Lal PathLabs — Tardeo Road', test: 'Thyroid Profile', price: 540, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/thyroid-profile-total/mumbai', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  // Vitamin D: page confirmed to exist and offer home collection, but the
  // live page showed a "₹0" placeholder rather than a real price — price
  // intentionally omitted (null), never invented.
  { city: 'MUMBAI', facility: 'Dr Lal PathLabs — Andheri West', test: 'Vitamin D', price: null, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/vitamin-d/mumbai', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  { city: 'MUMBAI', facility: 'Dr Lal PathLabs — Tardeo Road', test: 'Vitamin D', price: null, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/vitamin-d/mumbai', lastVerifiedAt: LAST_VERIFIED_MUMBAI },
  // --- Phase 1B ---
  // Bengaluru: both CBC and Thyroid pages exist and confirm home
  // collection, but showed a "₹0" placeholder — price omitted, not invented.
  { city: 'BENGALURU', facility: 'Dr Lal PathLabs — Electronic City', test: 'Complete Blood Count', price: null, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/bangalore', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', facility: 'Dr Lal PathLabs — HSR Layout', test: 'Complete Blood Count', price: null, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/bangalore', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', facility: 'Dr Lal PathLabs — Electronic City', test: 'Thyroid Profile', price: null, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/thyroid-profile-total/bangalore', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'BENGALURU', facility: 'Dr Lal PathLabs — HSR Layout', test: 'Thyroid Profile', price: null, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/thyroid-profile-total/bangalore', lastVerifiedAt: LAST_VERIFIED_1B },
  // Hyderabad: real prices confirmed for all 3.
  { city: 'HYDERABAD', facility: 'Dr Lal PathLabs — Gachibowli', test: 'Complete Blood Count', price: 250, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/hyderabad', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', facility: 'Dr Lal PathLabs — Kukatpally', test: 'Complete Blood Count', price: 250, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/hyderabad', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', facility: 'Dr Lal PathLabs — Gachibowli', test: 'Thyroid Profile', price: 340, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/thyroid-profile-total/hyderabad', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', facility: 'Dr Lal PathLabs — Kukatpally', test: 'Thyroid Profile', price: 340, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/thyroid-profile-total/hyderabad', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', facility: 'Dr Lal PathLabs — Gachibowli', test: 'Glycated Hemoglobin', price: 340, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/hba1c/hyderabad', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'HYDERABAD', facility: 'Dr Lal PathLabs — Kukatpally', test: 'Glycated Hemoglobin', price: 340, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/hba1c/hyderabad', lastVerifiedAt: LAST_VERIFIED_1B },
  // Chennai, Kolkata, Pune, Ahmedabad: only CBC price was checked directly
  // (time-boxed); other tests not attempted for these 4 cities this pass.
  { city: 'CHENNAI', facility: 'Dr Lal PathLabs — Adyar', test: 'Complete Blood Count', price: 250, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/chennai', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'KOLKATA', facility: 'Dr Lal PathLabs — Rajarhat', test: 'Complete Blood Count', price: 330, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/kolkata', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'PUNE', facility: 'Dr Lal PathLabs — Viman Nagar', test: 'Complete Blood Count', price: 250, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/pune', lastVerifiedAt: LAST_VERIFIED_1B },
  { city: 'AHMEDABAD', facility: 'Dr Lal PathLabs — Ambawadi', test: 'Complete Blood Count', price: 200, source: LALPATHLABS_SOURCE, sourceUrl: 'https://www.lalpathlabs.com/test/pathology/complete-blood-count/ahmedabad', lastVerifiedAt: LAST_VERIFIED_1B },
];
// NOT populated for Metropolis/Thyrocare/Agilus this pass (honest gap, not
// fabricated): no direct-fetch-verified per-test pricing page was
// reachable for those three chains in this session (Metropolis blocked
// WebFetch; Thyrocare/Agilus weren't attempted for per-test pages). Their
// facility records remain real and verified; only their test menus are
// unlinked.

// ---------------------------------------------------------------------------
// Import logic — idempotent upserts only, nothing destructive.
// ---------------------------------------------------------------------------

async function upsertCities() {
  const map = new Map();
  for (const c of CITIES) {
    const row = await prisma.discoveryCity.upsert({
      where: { canonicalName: c.canonicalName },
      update: { displayName: c.displayName, state: c.state, aliases: c.aliases, displayOrder: c.displayOrder },
      create: c,
    });
    map.set(c.canonicalName, row.id);
  }
  return map;
}

async function upsertSpecialties() {
  const map = new Map();
  for (const s of SPECIALTIES) {
    const row = await prisma.discoverySpecialty.upsert({
      where: { canonicalName: s.canonicalName },
      update: { aliases: s.aliases },
      create: s,
    });
    map.set(s.canonicalName, row.id);
  }
  return map;
}

async function upsertTests() {
  const map = new Map();
  for (const t of TESTS) {
    const row = await prisma.discoveryTest.upsert({
      where: { canonicalName: t.canonicalName },
      update: { shortCode: t.shortCode, category: t.category, aliases: t.aliases },
      create: t,
    });
    map.set(t.canonicalName, row.id);
  }
  return map;
}

async function upsertSources() {
  const map = new Map();
  for (const [key, s] of Object.entries(SOURCES)) {
    // No unique natural key on name alone across all providers, so
    // find-then-create/update by (name, url) pair.
    const existing = await prisma.discoverySource.findFirst({ where: { name: s.name, url: s.url ?? null } });
    const row = existing
      ? await prisma.discoverySource.update({ where: { id: existing.id }, data: { sourceType: s.sourceType } })
      : await prisma.discoverySource.create({ data: s });
    map.set(key, row.id);
  }
  return map;
}

async function upsertFacilities(cityIds, sourceIds) {
  const map = new Map();
  for (const f of FACILITIES) {
    const cityId = cityIds.get(f.city);
    const sourceId = sourceIds.get(f.source);
    if (!cityId || !sourceId) throw new Error(`Facility "${f.officialName}" references unknown city/source`);
    const data = {
      officialName: f.officialName,
      facilityType: f.facilityType,
      parentOrganization: f.parentOrganization ?? null,
      cityId,
      locality: f.locality ?? null,
      address: f.address ?? null,
      lat: f.lat ?? null,
      lng: f.lng ?? null,
      specialtiesOffered: f.specialtiesOffered ?? [],
      emergencyAvailable: f.emergencyAvailable ?? null,
      accreditation: f.accreditation ?? [],
      nablAccredited: f.nablAccredited ?? null,
      nablCertificateNumber: f.nablCertificateNumber ?? null,
      homeCollectionAvailable: f.homeCollectionAvailable ?? null,
      website: f.website ?? null,
      sourceId,
      sourceUrl: f.sourceUrl ?? null,
      verificationStatus: f.verificationStatus,
      lastVerifiedAt: new Date(f.lastVerifiedAt),
    };
    const existing = await prisma.discoveryFacility.findFirst({ where: { officialName: f.officialName, cityId } });
    const row = existing
      ? await prisma.discoveryFacility.update({ where: { id: existing.id }, data })
      : await prisma.discoveryFacility.create({ data });
    map.set(`${f.city}::${f.officialName}`, row.id);
  }
  return map;
}

async function upsertDoctors(cityIds, specialtyIds, sourceIds, facilityIds) {
  let count = 0;
  for (const d of DOCTORS) {
    const cityId = cityIds.get(d.city);
    const specialtyId = specialtyIds.get(d.specialty);
    const sourceId = sourceIds.get(d.source);
    if (!cityId || !specialtyId || !sourceId) throw new Error(`Doctor "${d.fullName}" references unknown city/specialty/source`);
    const facilityId = d.facility ? facilityIds.get(`${d.city}::${d.facility}`) ?? null : null;
    const data = {
      fullName: d.fullName,
      specialtyId,
      subSpecialty: d.subSpecialty ?? null,
      qualifications: d.qualifications ?? null,
      experienceYears: d.experienceYears ?? null,
      cityId,
      locality: d.locality ?? null,
      address: d.address ?? null,
      languages: d.languages ?? [],
      facilityId,
      facilityNameRaw: facilityId ? null : (d.facility ?? null),
      registrationNumber: d.registrationNumber ?? null,
      registrationCouncil: d.registrationCouncil ?? null,
      registrationVerificationSource: d.registrationVerificationSource ?? null,
      verificationStatus: d.verificationStatus,
      sourceId,
      sourceUrl: d.sourceUrl ?? null,
      lastVerifiedAt: new Date(d.lastVerifiedAt),
      profileUrl: d.profileUrl ?? null,
      consultationFee: d.consultationFee ?? null,
      bookable: false,
    };
    const existing = await prisma.discoveryDoctor.findFirst({ where: { fullName: d.fullName, cityId, specialtyId } });
    if (existing) await prisma.discoveryDoctor.update({ where: { id: existing.id }, data });
    else await prisma.discoveryDoctor.create({ data });
    count += 1;
  }
  return count;
}

async function upsertFacilityTests(facilityIds, testIds, sourceIds) {
  let count = 0;
  for (const ft of FACILITY_TESTS) {
    const facilityId = facilityIds.get(`${ft.city}::${ft.facility}`);
    const testId = testIds.get(ft.test);
    if (!facilityId || !testId) throw new Error(`Facility-test offering references unknown facility/test: ${ft.facility}/${ft.test}`);
    const sourceId = ft.source ? sourceIds.get(ft.source) ?? null : null;
    const data = {
      facilityId, testId,
      price: ft.price ?? null,
      sourceId,
      sourceUrl: ft.sourceUrl ?? null,
      lastVerifiedAt: ft.lastVerifiedAt ? new Date(ft.lastVerifiedAt) : null,
    };
    await prisma.discoveryFacilityTest.upsert({
      where: { facilityId_testId: { facilityId, testId } },
      update: data,
      create: data,
    });
    count += 1;
  }
  return count;
}

async function main() {
  console.log('[seed:providers] Upserting reference taxonomy (cities/specialties/tests)...');
  const cityIds = await upsertCities();
  const specialtyIds = await upsertSpecialties();
  const testIds = await upsertTests();
  console.log(`[seed:providers] ${cityIds.size} cities, ${specialtyIds.size} specialties, ${testIds.size} tests ready.`);

  console.log('[seed:providers] Upserting sources...');
  const sourceIds = await upsertSources();
  console.log(`[seed:providers] ${sourceIds.size} sources ready.`);

  console.log('[seed:providers] Upserting facilities...');
  const facilityIds = await upsertFacilities(cityIds, sourceIds);
  console.log(`[seed:providers] ${facilityIds.size} facilities ready.`);

  console.log('[seed:providers] Upserting doctors...');
  const doctorCount = await upsertDoctors(cityIds, specialtyIds, sourceIds, facilityIds);
  console.log(`[seed:providers] ${doctorCount} doctors ready.`);

  console.log('[seed:providers] Upserting facility-test offerings...');
  const ftCount = await upsertFacilityTests(facilityIds, testIds, sourceIds);
  console.log(`[seed:providers] ${ftCount} facility-test offerings ready.`);

  console.log('[seed:providers] Done.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
