CREATE TYPE "SocialConnectionStatus" AS ENUM ('CONNECTED', 'REAUTH_REQUIRED', 'DISCONNECTED');

ALTER TABLE "CreatorMetricSnapshot"
  ALTER COLUMN "followers" DROP NOT NULL,
  ALTER COLUMN "engagementRate" DROP NOT NULL,
  ALTER COLUMN "averageLikes" DROP NOT NULL,
  ALTER COLUMN "averageComments" DROP NOT NULL,
  ALTER COLUMN "totalReach" DROP NOT NULL,
  ADD COLUMN "following" INTEGER,
  ADD COLUMN "mediaCount" INTEGER,
  ADD COLUMN "reach" INTEGER,
  ADD COLUMN "views" INTEGER,
  ADD COLUMN "likes" INTEGER,
  ADD COLUMN "comments" INTEGER,
  ADD COLUMN "shares" INTEGER,
  ADD COLUMN "saves" INTEGER,
  ADD COLUMN "totalInteractions" INTEGER,
  ADD COLUMN "metricSource" TEXT,
  ADD COLUMN "syncedAt" TIMESTAMP(3);

ALTER TABLE "User" ADD COLUMN "mustVerifyEmail" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "SocialAccount" (
  "id" TEXT NOT NULL, "creatorId" TEXT NOT NULL, "platform" TEXT NOT NULL DEFAULT 'INSTAGRAM',
  "instagramAccountId" TEXT NOT NULL, "username" TEXT NOT NULL, "accountType" TEXT,
  "profilePictureUrl" TEXT, "encryptedAccessToken" TEXT NOT NULL, "tokenExpiresAt" TIMESTAMP(3), "tokenIssuedAt" TIMESTAMP(3),
  "grantedPermissions" TEXT[] NOT NULL, "status" "SocialConnectionStatus" NOT NULL DEFAULT 'CONNECTED',
  "shareInsightsWithBrands" BOOLEAN NOT NULL DEFAULT false,
  "lastSuccessfulSyncAt" TIMESTAMP(3), "syncLockedAt" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "SocialAccount_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SocialAccount_instagramAccountId_key" ON "SocialAccount"("instagramAccountId");
CREATE UNIQUE INDEX "SocialAccount_creatorId_platform_key" ON "SocialAccount"("creatorId", "platform");
CREATE INDEX "SocialAccount_status_tokenExpiresAt_idx" ON "SocialAccount"("status", "tokenExpiresAt");
ALTER TABLE "SocialAccount" ADD CONSTRAINT "SocialAccount_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "MediaInsight" (
  "id" TEXT NOT NULL, "creatorId" TEXT NOT NULL, "instagramMediaId" TEXT NOT NULL, "mediaType" TEXT,
  "caption" TEXT, "permalink" TEXT, "publishedAt" TIMESTAMP(3), "likes" INTEGER, "comments" INTEGER,
  "shares" INTEGER, "saves" INTEGER, "reach" INTEGER, "views" INTEGER, "totalInteractions" INTEGER,
  "engagementRate" DOUBLE PRECISION, "lastSyncedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MediaInsight_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MediaInsight_instagramMediaId_key" ON "MediaInsight"("instagramMediaId");
CREATE INDEX "MediaInsight_creatorId_publishedAt_idx" ON "MediaInsight"("creatorId", "publishedAt");
ALTER TABLE "MediaInsight" ADD CONSTRAINT "MediaInsight_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CreatorRanking" (
  "id" TEXT NOT NULL, "creatorId" TEXT NOT NULL, "overallScore" DOUBLE PRECISION NOT NULL,
  "engagementScore" DOUBLE PRECISION, "growthScore" DOUBLE PRECISION, "reachScore" DOUBLE PRECISION,
  "audienceScore" DOUBLE PRECISION, "consistencyScore" DOUBLE PRECISION, "position" INTEGER, "nichePosition" INTEGER, "followerCategoryPosition" INTEGER, "niche" TEXT,
  "followerCategory" TEXT, "algorithmVersion" TEXT NOT NULL, "dataCompleteness" DOUBLE PRECISION NOT NULL,
  "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "CreatorRanking_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CreatorRanking_calculatedAt_position_idx" ON "CreatorRanking"("calculatedAt", "position");
CREATE INDEX "CreatorRanking_niche_calculatedAt_idx" ON "CreatorRanking"("niche", "calculatedAt");
ALTER TABLE "CreatorRanking" ADD CONSTRAINT "CreatorRanking_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SocialSyncLog" (
  "id" TEXT NOT NULL, "socialAccountId" TEXT NOT NULL, "status" TEXT NOT NULL, "durationMs" INTEGER,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "finishedAt" TIMESTAMP(3), "errorCategory" TEXT,
  "diagnostic" TEXT, CONSTRAINT "SocialSyncLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SocialSyncLog_socialAccountId_startedAt_idx" ON "SocialSyncLog"("socialAccountId", "startedAt");
ALTER TABLE "SocialSyncLog" ADD CONSTRAINT "SocialSyncLog_socialAccountId_fkey" FOREIGN KEY ("socialAccountId") REFERENCES "SocialAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SocialSyncJobLock" (
  "id" TEXT NOT NULL, "lockedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "SocialSyncJobLock_pkey" PRIMARY KEY ("id")
);
INSERT INTO "SocialSyncJobLock" ("id", "lockedAt") VALUES ('instagram-daily', TIMESTAMP '1970-01-01 00:00:00');

CREATE TABLE "SocialDeletionReceipt" (
  "id" TEXT NOT NULL, "confirmationCode" TEXT, "status" TEXT NOT NULL DEFAULT 'COMPLETED', "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "completedAt" TIMESTAMP(3), CONSTRAINT "SocialDeletionReceipt_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SocialDeletionReceipt_confirmationCode_key" ON "SocialDeletionReceipt"("confirmationCode");
CREATE INDEX "SocialDeletionReceipt_receivedAt_idx" ON "SocialDeletionReceipt"("receivedAt");

CREATE TABLE "InstagramOAuthState" (
  "id" TEXT NOT NULL, "boundUserId" TEXT, "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InstagramOAuthState_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "InstagramOAuthState_expiresAt_idx" ON "InstagramOAuthState"("expiresAt");
ALTER TABLE "InstagramOAuthState" ADD CONSTRAINT "InstagramOAuthState_boundUserId_fkey" FOREIGN KEY ("boundUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "InstagramOAuthPending" (
  "id" TEXT NOT NULL, "instagramAccountId" TEXT NOT NULL, "creatorId" TEXT, "username" TEXT NOT NULL,
  "accountType" TEXT, "profilePictureUrl" TEXT, "encryptedAccessToken" TEXT NOT NULL, "tokenExpiresAt" TIMESTAMP(3), "tokenIssuedAt" TIMESTAMP(3),
  "grantedPermissions" TEXT[] NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InstagramOAuthPending_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "InstagramOAuthPending_instagramAccountId_key" ON "InstagramOAuthPending"("instagramAccountId");
CREATE UNIQUE INDEX "InstagramOAuthPending_creatorId_key" ON "InstagramOAuthPending"("creatorId");
CREATE INDEX "InstagramOAuthPending_expiresAt_idx" ON "InstagramOAuthPending"("expiresAt");
ALTER TABLE "InstagramOAuthPending" ADD CONSTRAINT "InstagramOAuthPending_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "EmailVerification" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EmailVerification_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EmailVerification_userId_key" ON "EmailVerification"("userId");
CREATE INDEX "EmailVerification_expiresAt_idx" ON "EmailVerification"("expiresAt");
ALTER TABLE "EmailVerification" ADD CONSTRAINT "EmailVerification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
