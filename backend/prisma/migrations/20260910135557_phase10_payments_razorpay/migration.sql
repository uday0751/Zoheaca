-- PaymentStatus lifecycle wording: authorized -> pending, captured -> paid.
-- Safe: payments table is empty (Phase 10 is the first phase to write to it).
ALTER TYPE "PaymentStatus" RENAME VALUE 'authorized' TO 'pending';
ALTER TYPE "PaymentStatus" RENAME VALUE 'captured' TO 'paid';

-- payments: error tracking (honest failure recording, same pattern as
-- WhatsAppMessageMap) + who initiated a refund.
ALTER TABLE "payments" ADD COLUMN "error_code" TEXT;
ALTER TABLE "payments" ADD COLUMN "error_message" TEXT;
ALTER TABLE "payments" ADD COLUMN "refunded_by" TEXT;

CREATE INDEX "payments_organization_id_status_idx" ON "payments"("organization_id", "status");

ALTER TABLE "payments" ADD CONSTRAINT "payments_refunded_by_fkey"
  FOREIGN KEY ("refunded_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
