CREATE TYPE "MetricProvenance" AS ENUM ('SELF_REPORTED', 'MANUAL_REVIEW', 'LICENSED_PROVIDER', 'META_API');
CREATE TYPE "MetricVerificationStatus" AS ENUM ('UNVERIFIED', 'PENDING_REVIEW', 'VERIFIED', 'REJECTED');
CREATE TYPE "CreatorOwnershipStatus" AS ENUM ('CHALLENGE_ISSUED', 'PENDING_REVIEW', 'VERIFIED', 'REJECTED', 'EXPIRED');

CREATE TABLE "EmailOtpChallenge" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "codeMac" TEXT NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "resendAvailableAt" TIMESTAMP(3) NOT NULL,
  "consumedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "userId" TEXT,
  CONSTRAINT "EmailOtpChallenge_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "EmailOtpChallenge_email_createdAt_idx" ON "EmailOtpChallenge"("email", "createdAt");
CREATE INDEX "EmailOtpChallenge_expiresAt_idx" ON "EmailOtpChallenge"("expiresAt");
CREATE INDEX "EmailOtpChallenge_userId_idx" ON "EmailOtpChallenge"("userId");
ALTER TABLE "EmailOtpChallenge" ADD CONSTRAINT "EmailOtpChallenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "EmailVerificationState" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "verifiedAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EmailVerificationState_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "EmailVerificationState_userId_key" ON "EmailVerificationState"("userId");
CREATE INDEX "EmailVerificationState_verifiedAt_idx" ON "EmailVerificationState"("verifiedAt");
ALTER TABLE "EmailVerificationState" ADD CONSTRAINT "EmailVerificationState_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AuthOtpRateLimit" (
  "key" TEXT NOT NULL,
  "windowStart" TIMESTAMP(3) NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "AuthOtpRateLimit_pkey" PRIMARY KEY ("key", "windowStart")
);
CREATE INDEX "AuthOtpRateLimit_windowStart_idx" ON "AuthOtpRateLimit"("windowStart");

CREATE TABLE "CreatorOwnershipVerification" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "creatorId" TEXT NOT NULL,
  "instagramUsername" TEXT NOT NULL,
  "challengeMac" TEXT NOT NULL,
  "status" "CreatorOwnershipStatus" NOT NULL DEFAULT 'CHALLENGE_ISSUED',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "requestedAt" TIMESTAMP(3),
  "reviewedAt" TIMESTAMP(3),
  "reviewerId" TEXT,
  "reviewNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CreatorOwnershipVerification_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CreatorOwnershipVerification_userId_status_idx" ON "CreatorOwnershipVerification"("userId", "status");
CREATE INDEX "CreatorOwnershipVerification_creatorId_status_idx" ON "CreatorOwnershipVerification"("creatorId", "status");
CREATE INDEX "CreatorOwnershipVerification_instagramUsername_status_idx" ON "CreatorOwnershipVerification"("instagramUsername", "status");
CREATE INDEX "CreatorOwnershipVerification_expiresAt_idx" ON "CreatorOwnershipVerification"("expiresAt");
ALTER TABLE "CreatorOwnershipVerification" ADD CONSTRAINT "CreatorOwnershipVerification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CreatorOwnershipVerification" ADD CONSTRAINT "CreatorOwnershipVerification_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CreatorVerificationEvent" (
  "id" TEXT NOT NULL,
  "verificationId" TEXT NOT NULL,
  "actorUserId" TEXT,
  "eventType" TEXT NOT NULL,
  "detailsJson" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CreatorVerificationEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CreatorVerificationEvent_verificationId_createdAt_idx" ON "CreatorVerificationEvent"("verificationId", "createdAt");
ALTER TABLE "CreatorVerificationEvent" ADD CONSTRAINT "CreatorVerificationEvent_verificationId_fkey" FOREIGN KEY ("verificationId") REFERENCES "CreatorOwnershipVerification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CreatorMetricSubmission" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "creatorId" TEXT NOT NULL,
  "instagramUsername" TEXT NOT NULL,
  "followers" INTEGER,
  "following" INTEGER,
  "postCount" INTEGER,
  "averageLikes" DOUBLE PRECISION,
  "averageComments" DOUBLE PRECISION,
  "publicReelViews" DOUBLE PRECISION,
  "estimatedEngagementRate" DOUBLE PRECISION,
  "sampleSize" INTEGER NOT NULL,
  "observedAt" TIMESTAMP(3) NOT NULL,
  "provenance" "MetricProvenance" NOT NULL DEFAULT 'SELF_REPORTED',
  "verificationStatus" "MetricVerificationStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CreatorMetricSubmission_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CreatorMetricSubmission_creatorId_observedAt_idx" ON "CreatorMetricSubmission"("creatorId", "observedAt");
CREATE INDEX "CreatorMetricSubmission_verificationStatus_createdAt_idx" ON "CreatorMetricSubmission"("verificationStatus", "createdAt");
ALTER TABLE "CreatorMetricSubmission" ADD CONSTRAINT "CreatorMetricSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CreatorMetricSubmission" ADD CONSTRAINT "CreatorMetricSubmission_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "CreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CreatorMetricVerification" (
  "id" TEXT NOT NULL,
  "snapshotId" TEXT NOT NULL,
  "provenance" "MetricProvenance" NOT NULL,
  "verificationStatus" "MetricVerificationStatus" NOT NULL,
  "verifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CreatorMetricVerification_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CreatorMetricVerification_snapshotId_key" ON "CreatorMetricVerification"("snapshotId");
CREATE INDEX "CreatorMetricVerification_provenance_verificationStatus_idx" ON "CreatorMetricVerification"("provenance", "verificationStatus");
ALTER TABLE "CreatorMetricVerification" ADD CONSTRAINT "CreatorMetricVerification_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "CreatorMetricSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
