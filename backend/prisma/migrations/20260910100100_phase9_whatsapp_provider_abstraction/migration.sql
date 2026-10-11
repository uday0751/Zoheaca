-- whatsapp_contacts: org-scoping + display name
ALTER TABLE "whatsapp_contacts" ADD COLUMN "organization_id" TEXT;
ALTER TABLE "whatsapp_contacts" ADD COLUMN "display_name" TEXT NOT NULL DEFAULT '';
CREATE INDEX "whatsapp_contacts_organization_id_idx" ON "whatsapp_contacts"("organization_id");
ALTER TABLE "whatsapp_contacts" ADD CONSTRAINT "whatsapp_contacts_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- whatsapp_templates: pre-approved template catalog
CREATE TABLE "whatsapp_templates" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "provider" "WhatsAppProviderName" NOT NULL,
  "language" TEXT NOT NULL DEFAULT 'en',
  "body_preview" TEXT NOT NULL DEFAULT '',
  "is_approved" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "whatsapp_templates_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "whatsapp_templates_name_key" ON "whatsapp_templates"("name");

-- whatsapp_message_map: link to contact, org, initiator; idempotency key;
-- free-form body; provider_message_id becomes nullable (unknown until the
-- provider actually accepts the send). Table is empty (Phase 9 is the
-- first phase to write to it) so this is safe with no backfill needed.
ALTER TABLE "whatsapp_message_map" ALTER COLUMN "provider_message_id" DROP NOT NULL;
ALTER TABLE "whatsapp_message_map" ADD COLUMN "contact_id" TEXT;
ALTER TABLE "whatsapp_message_map" ADD COLUMN "organization_id" TEXT;
ALTER TABLE "whatsapp_message_map" ADD COLUMN "initiated_by" TEXT;
ALTER TABLE "whatsapp_message_map" ADD COLUMN "client_request_id" TEXT;
ALTER TABLE "whatsapp_message_map" ADD COLUMN "body" TEXT;

-- contact_id is required going forward; safe to enforce NOT NULL directly
-- since the table has no existing rows to conflict with.
ALTER TABLE "whatsapp_message_map" ALTER COLUMN "contact_id" SET NOT NULL;

CREATE UNIQUE INDEX "whatsapp_message_map_client_request_id_key" ON "whatsapp_message_map"("client_request_id");
CREATE INDEX "whatsapp_message_map_contact_id_created_at_idx" ON "whatsapp_message_map"("contact_id", "created_at");
CREATE INDEX "whatsapp_message_map_organization_id_created_at_idx" ON "whatsapp_message_map"("organization_id", "created_at");

ALTER TABLE "whatsapp_message_map" ADD CONSTRAINT "whatsapp_message_map_contact_id_fkey"
  FOREIGN KEY ("contact_id") REFERENCES "whatsapp_contacts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "whatsapp_message_map" ADD CONSTRAINT "whatsapp_message_map_organization_id_fkey"
  FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "whatsapp_message_map" ADD CONSTRAINT "whatsapp_message_map_initiated_by_fkey"
  FOREIGN KEY ("initiated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
