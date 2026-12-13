-- AlterTable
ALTER TABLE "CreatorProfile" ADD COLUMN     "avatarUrl" TEXT,
ADD COLUMN     "averageComments" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "averageLikes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "displayName" TEXT,
ADD COLUMN     "engagementRate" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "followers" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "instagramUrl" TEXT,
ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "tiktokUrl" TEXT,
ADD COLUMN     "totalReach" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "youtubeUrl" TEXT;

-- CreateTable
CREATE TABLE "CreatorMetricSnapshot" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "followers" INTEGER NOT NULL,
    "engagementRate" DOUBLE PRECISION NOT NULL,
    "averageLikes" INTEGER NOT NULL,
    "averageComments" INTEGER NOT NULL,
    "totalReach" INTEGER NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreatorMetricSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CreatorMetricSnapshot_creatorId_idx" ON "CreatorMetricSnapshot"("creatorId");

-- CreateIndex
CREATE INDEX "CreatorMetricSnapshot_recordedAt_idx" ON "CreatorMetricSnapshot"("recordedAt");

-- CreateIndex
CREATE INDEX "CreatorMetricSnapshot_creatorId_recordedAt_idx" ON "CreatorMetricSnapshot"("creatorId", "recordedAt");

-- CreateIndex
CREATE INDEX "CreatorProfile_username_idx" ON "CreatorProfile"("username");

-- CreateIndex
CREATE INDEX "CreatorProfile_userId_idx" ON "CreatorProfile"("userId");

-- CreateIndex
CREATE INDEX "CreatorProfile_niche_idx" ON "CreatorProfile"("niche");

-- CreateIndex
CREATE INDEX "CreatorProfile_followers_idx" ON "CreatorProfile"("followers");

-- CreateIndex
CREATE INDEX "CreatorProfile_engagementRate_idx" ON "CreatorProfile"("engagementRate");

-- CreateIndex
CREATE INDEX "CreatorProfile_isVerified_idx" ON "CreatorProfile"("isVerified");

-- AddForeignKey
ALTER TABLE "CreatorMetricSnapshot" ADD CONSTRAINT "CreatorMetricSnapshot_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
