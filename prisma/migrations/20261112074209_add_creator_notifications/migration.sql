-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "creatorId" TEXT,
ALTER COLUMN "brandId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Notification_creatorId_idx" ON "Notification"("creatorId");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
