-- Run on the live server's database BEFORE deploying the code that uses it
-- (it isn't updated by `prisma db push`, which only reaches the Supabase
-- database). Adds the Egypt / International choice to Bathroom Collection
-- series added from the dashboard (BathroomSeries.markets).
-- Existing series get an empty list, which means "shown to everyone", so
-- nothing on the page changes until a series is edited.
-- Safe to run more than once.

ALTER TABLE "BathroomSeries"
    ADD COLUMN IF NOT EXISTS "markets" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
