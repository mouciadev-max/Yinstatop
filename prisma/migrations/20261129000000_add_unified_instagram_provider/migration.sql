CREATE TYPE "InstagramAuthProvider" AS ENUM ('INSTAGRAM_LOGIN', 'META_UNIFIED');
CREATE TYPE "InstagramTokenType" AS ENUM ('INSTAGRAM_USER', 'BUSINESS_INTEGRATION_SYSTEM_USER');

ALTER TABLE "InstagramOAuthState"
  ADD COLUMN "authProvider" "InstagramAuthProvider" NOT NULL DEFAULT 'INSTAGRAM_LOGIN',
  ADD COLUMN "configId" TEXT;

ALTER TABLE "SocialAccount"
  ADD COLUMN "authProvider" "InstagramAuthProvider" NOT NULL DEFAULT 'INSTAGRAM_LOGIN',
  ADD COLUMN "tokenType" "InstagramTokenType" NOT NULL DEFAULT 'INSTAGRAM_USER',
  ADD COLUMN "clientBusinessId" TEXT,
  ADD COLUMN "metaSystemUserId" TEXT,
  ADD COLUMN "configId" TEXT;
CREATE INDEX "SocialAccount_metaSystemUserId_idx" ON "SocialAccount"("metaSystemUserId");

ALTER TABLE "InstagramOAuthPending"
  ADD COLUMN "flowId" TEXT,
  ADD COLUMN "boundUserId" TEXT,
  ADD COLUMN "selectedAt" TIMESTAMP(3),
  ADD COLUMN "authProvider" "InstagramAuthProvider" NOT NULL DEFAULT 'INSTAGRAM_LOGIN',
  ADD COLUMN "tokenType" "InstagramTokenType" NOT NULL DEFAULT 'INSTAGRAM_USER',
  ADD COLUMN "clientBusinessId" TEXT,
  ADD COLUMN "metaSystemUserId" TEXT,
  ADD COLUMN "configId" TEXT;
DROP INDEX "InstagramOAuthPending_instagramAccountId_key";
CREATE INDEX "InstagramOAuthPending_instagramAccountId_idx" ON "InstagramOAuthPending"("instagramAccountId");
CREATE INDEX "InstagramOAuthPending_flowId_expiresAt_idx" ON "InstagramOAuthPending"("flowId", "expiresAt");
CREATE INDEX "InstagramOAuthPending_flowId_selectedAt_idx" ON "InstagramOAuthPending"("flowId", "selectedAt");
CREATE INDEX "InstagramOAuthPending_boundUserId_idx" ON "InstagramOAuthPending"("boundUserId");
CREATE INDEX "InstagramOAuthPending_metaSystemUserId_idx" ON "InstagramOAuthPending"("metaSystemUserId");
ALTER TABLE "InstagramOAuthPending"
  ADD CONSTRAINT "InstagramOAuthPending_boundUserId_fkey"
  FOREIGN KEY ("boundUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
