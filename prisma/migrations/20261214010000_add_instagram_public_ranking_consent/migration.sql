-- The public audience requires a separate opt-in. Existing accounts remain private.
CREATE TABLE "InstagramPublicRankingConsent" (
    "socialAccountId" TEXT NOT NULL,
    "instagramAccountId" TEXT NOT NULL,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InstagramPublicRankingConsent_pkey" PRIMARY KEY ("socialAccountId"),
    CONSTRAINT "InstagramPublicRankingConsent_socialAccountId_fkey"
        FOREIGN KEY ("socialAccountId") REFERENCES "SocialAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
