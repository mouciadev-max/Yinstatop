-- Fresh installs need the campaign fields already present on staging.
-- Preserve existing columns and values on databases where they are present.
ALTER TABLE "Campaign"
  ADD COLUMN IF NOT EXISTS "maxFollowers" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "minBudget" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "maxBudget" DOUBLE PRECISION NOT NULL DEFAULT 0;
