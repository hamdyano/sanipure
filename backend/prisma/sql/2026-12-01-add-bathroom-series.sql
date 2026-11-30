-- Run on the live server's database (it isn't updated by `prisma db push`,
-- which only reaches the Supabase database). Adds the table behind
-- "Add Bathroom Collection" on the dashboard (model BathroomSeries).
-- Safe to run more than once, including if an earlier version of this file
-- (without "position") was already run.

CREATE TABLE IF NOT EXISTS "BathroomSeries" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "cover" TEXT NOT NULL,
    "pieces" JSONB NOT NULL DEFAULT '[]',
    "position" INTEGER,
    "createdByEmail" TEXT,
    "lastEditedAt" TIMESTAMP(3),
    "lastEditedByEmail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BathroomSeries_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "BathroomSeries" ADD COLUMN IF NOT EXISTS "position" INTEGER;

CREATE UNIQUE INDEX IF NOT EXISTS "BathroomSeries_slug_key" ON "BathroomSeries"("slug");
