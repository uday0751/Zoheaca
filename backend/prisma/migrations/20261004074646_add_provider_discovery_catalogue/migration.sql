-- CreateEnum
CREATE TYPE "DiscoveryVerificationStatus" AS ENUM ('verified', 'provider_verified', 'unverified');

-- CreateEnum
CREATE TYPE "DiscoveryFacilityType" AS ENUM ('hospital', 'clinic', 'diagnostic_lab');

-- CreateTable
CREATE TABLE "discovery_cities" (
    "id" TEXT NOT NULL,
    "canonical_name" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "state" TEXT,
    "country" TEXT NOT NULL DEFAULT 'India',
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discovery_cities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_specialties" (
    "id" TEXT NOT NULL,
    "canonical_name" TEXT NOT NULL,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discovery_specialties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_sources" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT,
    "source_type" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discovery_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_doctors" (
    "id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "specialty_id" TEXT NOT NULL,
    "sub_specialty" TEXT,
    "qualifications" TEXT,
    "experience_years" INTEGER,
    "city_id" TEXT NOT NULL,
    "locality" TEXT,
    "address" TEXT,
    "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "facility_id" TEXT,
    "facility_name_raw" TEXT,
    "registration_number" TEXT,
    "registration_council" TEXT,
    "registration_verification_source" TEXT,
    "verification_status" "DiscoveryVerificationStatus" NOT NULL DEFAULT 'unverified',
    "source_id" TEXT NOT NULL,
    "source_url" TEXT,
    "last_verified_at" TIMESTAMP(3) NOT NULL,
    "profile_url" TEXT,
    "consultation_fee" DECIMAL(10,2),
    "bookable" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discovery_doctors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_facilities" (
    "id" TEXT NOT NULL,
    "official_name" TEXT NOT NULL,
    "facility_type" "DiscoveryFacilityType" NOT NULL,
    "parent_organization" TEXT,
    "city_id" TEXT NOT NULL,
    "locality" TEXT,
    "address" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "specialties_offered" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "emergency_available" BOOLEAN,
    "accreditation" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "nabl_accredited" BOOLEAN,
    "nabl_certificate_number" TEXT,
    "home_collection_available" BOOLEAN,
    "website" TEXT,
    "source_id" TEXT NOT NULL,
    "source_url" TEXT,
    "verification_status" "DiscoveryVerificationStatus" NOT NULL DEFAULT 'unverified',
    "last_verified_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discovery_facilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_tests" (
    "id" TEXT NOT NULL,
    "canonical_name" TEXT NOT NULL,
    "short_code" TEXT,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "category" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discovery_tests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discovery_facility_tests" (
    "id" TEXT NOT NULL,
    "facility_id" TEXT NOT NULL,
    "test_id" TEXT NOT NULL,
    "price" DECIMAL(10,2),
    "source_id" TEXT,
    "source_url" TEXT,
    "last_verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discovery_facility_tests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "discovery_cities_canonical_name_key" ON "discovery_cities"("canonical_name");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_specialties_canonical_name_key" ON "discovery_specialties"("canonical_name");

-- CreateIndex
CREATE INDEX "discovery_doctors_city_id_specialty_id_idx" ON "discovery_doctors"("city_id", "specialty_id");

-- CreateIndex
CREATE INDEX "discovery_doctors_verification_status_idx" ON "discovery_doctors"("verification_status");

-- CreateIndex
CREATE INDEX "discovery_facilities_city_id_facility_type_idx" ON "discovery_facilities"("city_id", "facility_type");

-- CreateIndex
CREATE INDEX "discovery_facilities_verification_status_idx" ON "discovery_facilities"("verification_status");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_tests_canonical_name_key" ON "discovery_tests"("canonical_name");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_facility_tests_facility_id_test_id_key" ON "discovery_facility_tests"("facility_id", "test_id");

-- AddForeignKey
ALTER TABLE "discovery_doctors" ADD CONSTRAINT "discovery_doctors_specialty_id_fkey" FOREIGN KEY ("specialty_id") REFERENCES "discovery_specialties"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_doctors" ADD CONSTRAINT "discovery_doctors_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "discovery_cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_doctors" ADD CONSTRAINT "discovery_doctors_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "discovery_facilities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_doctors" ADD CONSTRAINT "discovery_doctors_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "discovery_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_facilities" ADD CONSTRAINT "discovery_facilities_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "discovery_cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_facilities" ADD CONSTRAINT "discovery_facilities_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "discovery_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_facility_tests" ADD CONSTRAINT "discovery_facility_tests_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "discovery_facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_facility_tests" ADD CONSTRAINT "discovery_facility_tests_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "discovery_tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discovery_facility_tests" ADD CONSTRAINT "discovery_facility_tests_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "discovery_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;
