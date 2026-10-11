-- DropIndex
DROP INDEX "appointments_slot_id_key";

-- CreateIndex
CREATE INDEX "appointments_slot_id_idx" ON "appointments"("slot_id");

-- A slot may be referenced by many appointments over its lifetime (a
-- rejected/cancelled one, then later a successful rebooking), but never by
-- more than one ACTIVE one at a time. This is the true database-level
-- double-booking guarantee — Postgres itself rejects a second active
-- appointment against the same slot even if application code were buggy,
-- independent of the transactional compare-and-swap in the booking
-- endpoint.
CREATE UNIQUE INDEX "appointments_active_slot_unique"
  ON "appointments" ("slot_id")
  WHERE "status" IN ('pending', 'assigned', 'confirmed');
