-- AlterTable
ALTER TABLE "discovery_doctors" ADD COLUMN     "external_key" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "discovery_facilities" ADD COLUMN     "external_key" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "discovery_doctors_external_key_key" ON "discovery_doctors"("external_key");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_facilities_external_key_key" ON "discovery_facilities"("external_key");

-- CreateIndex
CREATE UNIQUE INDEX "discovery_sources_name_key" ON "discovery_sources"("name");

