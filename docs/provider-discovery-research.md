# Provider Discovery Catalogue — Research Log

This log records, for every row in the `Discovery*` Postgres catalogue
(`backend/prisma/schema.prisma`), where it came from and how it was
verified. It is the audit trail `backend/prisma/seedProviders.js` imports
from — nothing in that import script exists without a corresponding line
here.

Columns: **CITY | PROVIDER | TYPE | SPECIALTY/SERVICE | SOURCE | VERIFICATION METHOD | LAST VERIFIED**

Status: Phase 1A (Delhi, Mumbai) quality-pass complete. Phase 1B (Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad) complete, applying the Phase 1A lesson from the start — Category C (search-snippet-only) evidence is recorded as `unverified` immediately, never provider_verified-then-downgraded. 26 total facility-test relationships (all Dr Lal PathLabs; see below).

## Phase 1B — Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Ahmedabad

| City | Doctors | Hospitals | Labs | Facility-test links |
|---|---|---|---|---|
| Bengaluru | 16 (all provider_verified) | 6 (5 provider_verified, 1 unverified) | 3 (2 provider_verified, 1 unverified) | 4 (CBC + Thyroid × 2 branches, price null) |
| Hyderabad | 13 (all provider_verified) | 4 (3 provider_verified, 1 unverified) | 2 (both provider_verified) | 6 (CBC/Thyroid/HbA1c × 2 branches, real prices) |
| Chennai | 11 (all provider_verified) | 3 (all provider_verified) | 1 (provider_verified) | 1 (CBC, real price) |
| Kolkata | 9 (all provider_verified) | 2 (1 provider_verified, 1 unverified) | 1 (provider_verified) | 1 (CBC, real price) |
| Pune | 8 (all provider_verified) | 2 (both provider_verified) | 1 (provider_verified) | 1 (CBC, real price) |
| Ahmedabad | 14 (all provider_verified) | 3 (all provider_verified) | 1 (provider_verified) | 1 (CBC, real price) |

No doctor in any Phase 1B city reached `Registration Verified` — same NMC limitation as Phase 1A (registry is single-lookup only, not bulk-checkable). Shortfalls vs. the 15–25 doctor / 8–15 facility targets: Chennai (11 doctors), Kolkata (9 doctors, 2 hospitals, 1 lab), Pune (8 doctors, 2 hospitals, 1 lab), Hyderabad/Ahmedabad (4/3 hospitals) — all below target and reported honestly rather than padded; see "Could not verify" below for why.

### Bengaluru
All Apollo-affiliated doctors confirmed via direct WebFetch of apollo247.com specialty-listing pages (Category A). Manipal Hospitals Old Airport Road and Mazumdar Shaw Medical Centre (Narayana Health City) both directly fetched with real specialty lists / 24×7 emergency confirmation. **Downgraded at research time**: Fortis Hospital Bannerghatta Road (fortishealthcare.com blocked, 403) and Metropolis Healthcare — Koramangala (metropolisindia.com blocked / SSL handshake failure) — both `unverified`.

### Hyderabad
Apollo Jubilee Hills, Yashoda Hospitals Somajiguda, and CARE Hospitals HITEC City all directly fetched (Category A) with real specialty lists; CARE Hospitals HITEC City explicitly states NABH+NABL accreditation on its own page. Dr Lal PathLabs Gachibowli and Kukatpally branches directly fetched, with real CBC (₹250)/Thyroid (₹340)/HbA1c (₹340) prices. **Downgraded at research time**: Malla Reddy Narayana Multispecialty Hospital — only a third-party aggregator (healthians.com) evidenced it, `unverified`.

### Chennai
Apollo Hospitals Greams Road directly fetched via apollo247.com (NABH accreditation, 68 specialties). MIOT International directly fetched (24/7 emergency confirmed). Fortis Malar Hospital corroborated via chennai.nic.in (Category B, government listing) since fortishealthcare.com remained blocked — kept `provider_verified` on the strength of the government source, not downgraded (Category B is an acceptable tier per this phase's rules). Dr Lal PathLabs Adyar directly fetched, real CBC price (₹250).

### Kolkata
Apollo Multispeciality Hospitals (Apollo Gleneagles) directly fetched — JCI **and** NABH accreditation explicitly stated ("the only hospital in eastern India to receive JCI accreditation"). Dr Lal PathLabs Rajarhat directly fetched, real CBC price (₹330). **Downgraded at research time**: AMRI Hospitals Salt Lake — only third-party aggregator evidence (myupchar.com), `unverified`.

### Pune
Ruby Hall Clinic (Grant Medical Foundation) directly fetched — real NABH/NABL/CAHO/Green OT accreditation and specialty list. "Apollo Hospitals, Pune" treated as provider_verified based on consistent corroboration across multiple directly-fetched apollo247.com doctor-listing pages (no separate standalone hospital page was fetched, but the facility is referenced identically and repeatedly across Category A doctor pages). Dr Lal PathLabs Viman Nagar directly fetched, real CBC price (₹250).

### Ahmedabad / Gandhinagar — corrected

**Resolved** (was flagged as a pending honesty note, now fixed in the data): "Apollo Hospitals Gandhinagar" is physically located in Gandhinagar, the adjacent capital city — confirmed via gandhinagar.nic.in, a government listing (Category B) — not Ahmedabad proper, even though Apollo247 itself markets and search-tags the facility under "Ahmedabad". The schema has no metroArea/parent-city field, and none was added (per instruction, to avoid unnecessary complexity for one record). Instead, **Gandhinagar was added as its own real, searchable `DiscoveryCity`** (not a Phase 1 research city — no new doctors/hospitals/labs were researched for it; it exists solely to correctly house this one relocated facility and its affiliated doctors). The facility and all 11 of its affiliated doctors (6 cardiologists, 3 orthopedic surgeons, 1 neurosurgeon, 1 general/pediatric surgeon) were moved from `AHMEDABAD` to `GANDHINAGAR`. Ahmedabad now correctly retains only: Marengo CIMS Hospital, Sterling Hospitals Memnagar, Dr Lal PathLabs Ambawadi, and 3 pediatricians affiliated with genuinely Ahmedabad-based independent clinics (Sharda Children Hospital, Hitarth Children Hospital, Kothari Children Hospital — each stored only as a doctor's free-text `facility` field, no separate facility record, since no address was researched for them). Marengo CIMS Hospital (formerly CIMS Hospital, rebranded) and Sterling Hospitals Memnagar were both directly fetched (Category A) with real accreditation (JCI/Green Hospital for Marengo CIMS; NABH + 24/7 emergency for Sterling). Dr Lal PathLabs Ambawadi directly fetched, real CBC price (₹200).

Verified live: `city=Ahmedabad&q=apollo` now correctly returns 0 results; `city=Gandhinagar&q=apollo` correctly returns the relocated facility.

## Could not verify (Phase 1B)

- NMC/Indian Medical Register individual cross-check: not attempted for any of the 71 Phase 1B doctors — same structural limitation as Phase 1A (single-lookup registry, not bulk-searchable).
- Thyroid/HbA1c/Vitamin D facility-test relationships for Chennai, Kolkata, Pune, and Ahmedabad: only CBC was checked directly for these 4 cities (time-boxed research pass) — the labs themselves are real and verified, their fuller test menus are simply unlinked, exactly the same honest-gap pattern as Phase 1A's Metropolis/Thyrocare/Agilus.
- Several doctors (particularly Pediatrics across multiple cities) lack a specific named facility — Apollo247's own listing didn't attribute one beyond "multiple Apollo locations," so a generic `facility: 'Apollo Hospitals, <City>'` free-text value was used rather than guessing a specific branch.
- Psychiatry, Endocrinology, Pulmonology, Nephrology, ENT, Ophthalmology, Gastroenterology, Urology, Oncology, General Medicine, and General Surgery are unevenly covered across the 6 Phase 1B cities — research was time-boxed per city (2-4 specialty-listing fetches each) rather than exhaustive; cities below the 15-25 doctor target (Chennai, Kolkata, Pune) reflect that boxing, not a lack of real doctors to find with more research time.
- Bengaluru/Hyderabad/Kolkata/Chennai/Pune/Ahmedabad hospital counts are below the 8-15 target in every case except Bengaluru — reflecting the research time budget, not an absence of real facilities (e.g. Chennai alone has many more verifiable private hospitals that weren't reached this pass).

## Sources used (Phase 1B)

apollo247.com (primary doctor/hospital source, direct-fetched throughout) · manipalhospitals.com · narayanahealth.org · yashodahospitals.com · carehospitals.com · miotinternational.com · rubyhall.com · cims.org · sterlinghospitals.com · lalpathlabs.com / labs.lalpathlabs.com (direct-fetched for every city) · chennai.nic.in, gandhinagar.nic.in, bengaluruurban.nic.in (government listings, Category B) · fortishealthcare.com (blocked, 403, every attempt) · metropolisindia.com (blocked, 403/SSL failure) · myupchar.com, healthians.com, indiacustomercare.com (secondary aggregators, used only for the explicitly-downgraded `unverified` records).

## Source-quality classification (Phase 1A quality pass)

Every record was classified: **A** = official provider page directly loaded (WebFetch succeeded), **B** = government/public authoritative source, **C** = search-snippet/secondary-aggregator only, **D** = unverified (kept, never shown in normal results).

Records originally recorded as `provider_verified` on **Category C** evidence were downgraded to `unverified` this pass — they still exist with full provenance, they just no longer appear in normal search results:

| Record | City | Original status | Evidence | New status |
|---|---|---|---|---|
| Fortis Escorts Heart Institute (facility) | Delhi | provider_verified | C — fortishealthcare.com blocked WebFetch (403) on every attempt; search-snippet only | **unverified** |
| Dr. Ashok Seth (doctor) | Delhi | provider_verified | C — same Fortis evidence gap | **unverified** |
| Agilus Diagnostics — Green Park (lab) | Delhi | provider_verified | C — diagnosticcentres.in, a third-party aggregator, not agilusdiagnostics.com itself | **unverified** |
| Fortis Hospital, Mulund (facility) | Mumbai | provider_verified | C — same Fortis evidence gap | **unverified** |
| Dr. Sudeep Gupta (doctor) | Mumbai | provider_verified | C — tmc.gov.in confirms his role, but no individual faculty bio page was direct-fetched | **unverified** |

All other Delhi/Mumbai records are Category A (hospital's/lab's own official page directly loaded) or Category B (Manipal Hospital Dwarka via Delhi govt listing; Tata Memorial Hospital via tmc.gov.in, an official Govt. of India site) — both acceptable per the "maximize A/B" goal, neither downgraded.

No individual NMC/Indian Medical Register cross-check was performed for any
doctor — the National Medical Register only supports a single-doctor-at-a-
time lookup, not bulk verification, so every doctor below is
`PROVIDER_VERIFIED` (confirmed only via the hospital's own official
directory), never `VERIFIED`.

## Delhi

| Provider | Type | Specialty/Service | Source | Verification Method | Last Verified |
|---|---|---|---|---|---|
| Dr. S K Gupta | Doctor | Cardiology | apollo247.com | Official hospital directory (Apollo 24\|7) | 2026-10-04 |
| Dr. Col V Hariharan | Doctor | Cardiology | apollo247.com | Official hospital directory | 2026-10-04 |
| Prof. Dr. Vivek Gupta | Doctor | Cardiology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Narendra Nath Khanna | Doctor | Cardiology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Ashok Seth | Doctor | Cardiology (Interventional) | fortishealthcare.com | Official hospital directory | 2026-10-04 |
| Dr. Naveen Bhamri | Doctor | Cardiology | maxhealthcare.in | Official hospital directory | 2026-10-04 |
| Dr. Mohan Bhargava | Doctor | Cardiology (Interventional) | maxhealthcare.in | Official hospital directory | 2026-10-04 |
| Dr. Anju Mangla | Doctor | Dermatology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr Preema Sinha | Doctor | Dermatology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Prof. Rajesh Malhotra | Doctor | Orthopedics | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Yash Gulati | Doctor | Orthopedics | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. (Prof.) Anil Arora | Doctor | Orthopedics | maxhealthcare.in | Official hospital directory | 2026-10-04 |
| Dr. Avinash Goswami | Doctor | Neurology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Mukesh Kumar | Doctor | Neurology | maxhealthcare.in | Official hospital network profile | 2026-10-04 |
| Dr Debnath Dwaipayan | Doctor | Neurosurgery | apollo247.com | Official hospital directory | 2026-10-04 |
| Prof Dr Pawanindra Lal | Doctor | Gastroenterology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. (Col.) Manjit Singh Paul | Doctor | Gastroenterology | maxhealthcare.in | Official hospital directory | 2026-10-04 |
| Dr. Harmeet Malhotra | Doctor | Obstetrics & Gynecology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Anita Bakshi | Doctor | Pediatrics | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Sabir Husain Ansari | Doctor | ENT | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Dinesh Talwar | Doctor | Ophthalmology | apollo247.com | Official hospital directory | 2026-10-04 |
| Prof. Dr. Ajit Saxena | Doctor | Urology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Nikhil Modi | Doctor | Pulmonology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Chandar Mohan Batra | Doctor | Endocrinology | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Harsh Dua | Doctor | Oncology (Medical) | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Ramesh Sarin | Doctor | Oncology (Surgical) | apollo247.com | Official hospital directory | 2026-10-04 |
| Dr. Pratima Verma | Doctor | General Medicine | apollo247.com | Official hospital directory (facility affiliation not individually confirmable — stored as free-text `facilityNameRaw`, not linked to a specific Apollo Delhi address) | 2026-10-04 |
| Dr. Ashok Sarin | Doctor | Nephrology | apollo247.com | Official hospital directory | 2026-10-04 |
| Indraprastha Apollo Hospitals | Hospital | Multi-specialty | apollohospitals.com | Official hospital website | 2026-10-04 |
| Fortis Escorts Heart Institute | Hospital | Cardiac specialty | fortishealthcare.com | Official hospital website | 2026-10-04 |
| Max Super Speciality Hospital, Saket | Hospital | Multi-specialty | maxhealthcare.in | Official hospital network page | 2026-10-04 |
| BLK-Max Super Speciality Hospital | Hospital | Multi-specialty | maxhealthcare.in | Official hospital network page | 2026-10-04 |
| Manipal Hospital, Dwarka | Hospital | Multi-specialty | dmsouthwest.delhi.gov.in | Delhi Govt public-utility listing (corroborating source — hospital's own geo-specific page not independently confirmed) | 2026-10-04 |
| Dharamshila Narayana Superspeciality Hospital | Hospital | Multi-specialty / Oncology | narayanahealth.org | Official hospital website | 2026-10-04 |
| Medanta Mediclinic, Defence Colony | Clinic | Outpatient clinic | medanta.org | Official website — **note: Medanta's flagship "Medicity" hospital is in Gurugram, not Delhi; only this smaller outpatient mediclinic is actually in Delhi** | 2026-10-04 |
| Sir Ganga Ram Hospital | Hospital | Multi-specialty, NABH/NABL accredited | sgrh.com | Official hospital website (accreditation page) | 2026-10-04 |
| AIIMS New Delhi | Hospital | Govt. teaching hospital, 24/7 emergency | aiimsexams.ac.in | Official govt. website | 2026-10-04 |
| Dr Lal PathLabs — Karol Bagh | Lab | Diagnostics, home collection | labs.lalpathlabs.com | Official lab locator page | 2026-10-04 |
| Dr Lal PathLabs — Connaught Place | Lab | Diagnostics, home collection | labs.lalpathlabs.com | Official lab locator page | 2026-10-04 |
| Metropolis Healthcare — Mathura Road | Lab | Diagnostics | labs.metropolisindia.com | Official lab locator page | 2026-10-04 |
| Metropolis Healthcare — Saket | Lab | Diagnostics | labs.metropolisindia.com | Official lab locator page | 2026-10-04 |
| Thyrocare Aarogyam Centre — Tughlakabad Extension | Lab | Diagnostics | archive.thyrocare.com | Official lab locator page — company-wide NABL claim, no page-level certificate number found | 2026-10-04 |
| Agilus Diagnostics — Green Park (formerly SRL) | Lab | Diagnostics | diagnosticcentres.in | **Secondary aggregator, not the lab's own site — agilusdiagnostics.com's own locator was unreachable for this address; flagged `provider_verified` on the weaker evidence available** | 2026-10-04 |
| Agilus Diagnostics — Punjabi Bagh (formerly SRL) | Lab | Diagnostics | justdial.com | **Third-party aggregator only — stored as `UNVERIFIED`, not shown in normal verified search results** | 2026-10-04 |

## Mumbai

_Pending — research retry in progress (first attempt returned infrastructure work instead of data; re-run dispatched)._

## Diagnostic test taxonomy (not city-specific)

| Canonical Name | Short Code | Aliases | Category |
|---|---|---|---|
| Complete Blood Count | CBC | cbc test, complete haemogram, complete hemogram, full blood count | Hematology |
| Glycated Hemoglobin | HbA1c | hba1c, glycosylated hemoglobin, a1c | Diabetes |
| Thyroid Profile | — | thyroid, thyroid function test, tft, thyroid panel | Endocrine |
| Vitamin D | — | vitamin d test, 25-oh vitamin d, vitamin d3 | Vitamins |
| Lipid Profile | — | cholesterol test, lipid panel | Cardiac |
| Liver Function Test | LFT | lft, liver panel | Liver |
| Kidney Function Test | KFT | kft, renal function test, rft | Kidney |
| MRI | — | magnetic resonance imaging, mri scan | Imaging |
| CT Scan | — | computed tomography, cat scan | Imaging |
| Ultrasound | — | usg, sonography, ultrasonography | Imaging |
| X-Ray | — | xray, radiograph | Imaging |

## Facility-test relationships (Phase 1A quality pass)

12 real `DiscoveryFacilityTest` rows, all via Dr Lal PathLabs' own official
per-city, per-test pages (directly WebFetched, Category A evidence):

| City | Test | Price | Facilities | Source |
|---|---|---|---|---|
| Delhi | Complete Blood Count | ₹340 | Dr Lal PathLabs — Karol Bagh, Connaught Place | lalpathlabs.com/test/pathology/complete-blood-count/delhi |
| Delhi | Glycated Hemoglobin (HbA1c) | ₹430 | Dr Lal PathLabs — Karol Bagh, Connaught Place | lalpathlabs.com/test/pathology/hba1c/delhi |
| Delhi | Thyroid Profile | ₹540 | Dr Lal PathLabs — Karol Bagh, Connaught Place | lalpathlabs.com/test/pathology/thyroid-profile-total/delhi |
| Mumbai | Complete Blood Count | ₹250 | Dr Lal PathLabs — Andheri West, Tardeo Road | lalpathlabs.com/test/pathology/complete-blood-count/mumbai |
| Mumbai | Thyroid Profile | ₹540 | Dr Lal PathLabs — Andheri West, Tardeo Road | lalpathlabs.com/test/pathology/thyroid-profile-total/mumbai |
| Mumbai | Vitamin D | *(no real price found — page showed a "₹0" placeholder; omitted, not invented)* | Dr Lal PathLabs — Andheri West, Tardeo Road | lalpathlabs.com/test/pathology/vitamin-d/mumbai |

**Not populated this pass**: Metropolis, Thyrocare, and Agilus's test menus.
Metropolis has city-specific test pages (confirmed via WebSearch, e.g.
`metropolisindia.com/parameter/mumbai/thyroid-panel-t3-t4-tsh`), but every
WebFetch attempt against metropolisindia.com returned HTTP 403 — search-
snippet evidence alone was judged insufficient to establish a priced
relationship, consistent with this pass's "maximize A/B evidence" goal.
Thyrocare/Agilus per-test pages were not attempted this round. The 7 Delhi
and 7 Mumbai labs remain real, verified facilities; only some of their test
menus are linked.

## Could not verify (Delhi)

- No individual NMC/Indian Medical Register registration-number
  cross-check for any doctor (registry is single-lookup only).
- Psychiatry: no specialty entry — candidate names found via search could
  not be confirmed to an exact facility affiliation with confidence.
- General Surgery as a standalone specialty: not cleanly represented (one
  Gastroenterology doctor is dual-labeled "General and Laparoscopic
  Surgeon," not included as a separate General Surgery entry).
- Exact latitude/longitude: not published for any Delhi facility or lab —
  left null throughout.
- NABL certificate numbers: not found published on any individual lab page
  (Dr Lal PathLabs / Metropolis / Agilus) — accreditation claims were not
  independently cross-checked against nabl-india.org's own accredited-lab
  search in this pass.
- Direct `WebFetch` of apollohospitals.com and fortishealthcare.com's own
  doctor-booking pages returned HTTP 403 (bot-blocked); their Delhi data
  above relies on WebSearch-indexed snippets of those official pages plus
  the apollo247.com subdomain (which was directly fetchable) rather than a
  direct fetch of apollohospitals.com itself — a slightly weaker evidence
  chain than the Apollo247-sourced entries, noted here rather than hidden.

## Sources used (Delhi)

apollo247.com (primary, direct-fetched) · apollohospitals.com (search-indexed
only) · fortishealthcare.com (search-indexed only) · maxhealthcare.in ·
narayanahealth.org · medanta.org · sgrh.com · aiimsexams.ac.in ·
labs.lalpathlabs.com / lalpathlabs.com · labs.metropolisindia.com /
metropolisindia.com · archive.thyrocare.com / thyrocare.com ·
agilusdiagnostics.com · diagnosticcentres.in (secondary aggregator, one
entry only) · justdial.com (secondary aggregator, one `unverified` entry
only) · dmsouthwest.delhi.gov.in (Delhi govt listing, corroborating source).
