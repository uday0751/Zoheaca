-- DropIndex
DROP INDEX "discovery_doctors_external_key_key";

-- DropIndex
DROP INDEX "discovery_facilities_external_key_key";

-- AlterTable
ALTER TABLE "discovery_doctors" DROP COLUMN "external_key";

-- AlterTable
ALTER TABLE "discovery_facilities" DROP COLUMN "external_key";

