-- AlterEnum
ALTER TYPE "NotificationCategory" ADD VALUE 'message';

-- AlterTable
ALTER TABLE "message_delivery_status" ADD COLUMN "read_at" TIMESTAMP(3);

-- CreateIndex
-- Safe: message_delivery_status is empty (Phase 8 is the first phase to write to it).
CREATE UNIQUE INDEX "message_delivery_status_message_id_recipient_id_key" ON "message_delivery_status"("message_id", "recipient_id");
