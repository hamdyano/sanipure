// Downloads (or refreshes) DB-IP's free "IP to Country Lite" database, which
// geo.ts uses to find a visitor's country. No account or key is needed.
// Licence: CC BY 4.0 (https://db-ip.com/db/download/ip-to-country-lite), so
// the site footer must keep its "IP Geolocation by DB-IP" link.
//
// Run locally:        npm run geoip:update
// Run on the server:  node dist/scripts/downloadGeoip.js
//
// DB-IP publishes a new file at the start of every month, so run this
// monthly (e.g. from cron on the 3rd). A running server picks up the new file
// by itself.

// Must stay the first import: GEOIP_DB_PATH (from ../geo) is read from .env
// when that file loads, so .env has to be loaded before it, as in index.ts.
import "dotenv/config";
import { mkdir, rename, writeFile } from "fs/promises";
import path from "path";
import { gunzipSync } from "zlib";
import { Reader, type CountryResponse } from "maxmind";
import { GEOIP_DB_PATH } from "../geo";

// e.g. https://download.db-ip.com/free/dbip-country-lite-2026-12.mmdb.gz
const downloadUrl = (date: Date) => {
  const month = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  return `https://download.db-ip.com/free/dbip-country-lite-${month}.mmdb.gz`;
};

// This month's file, or last month's if this month's isn't published yet
// (the first day or two of a month).
const download = async (): Promise<Buffer> => {
  const now = new Date();
  const lastMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));

  for (const url of [downloadUrl(now), downloadUrl(lastMonth)]) {
    console.log(`Downloading ${url}`);
    const response = await fetch(url);
    if (response.ok) return gunzipSync(Buffer.from(await response.arrayBuffer()));
    console.log(`  not available (${response.status} ${response.statusText})`);
  }
  throw new Error("Couldn't download the DB-IP database for this month or last month.");
};

const main = async () => {
  const mmdb = await download();

  // Checked before it replaces the current file: it must open, and a
  // well-known address must come back with a country code.
  const country = new Reader<CountryResponse>(mmdb).get("8.8.8.8")?.country?.iso_code;
  if (!country) throw new Error("The downloaded file doesn't look like a country database.");

  // Written next to the old file, then swapped in, so the server never reads
  // a half-written file.
  await mkdir(path.dirname(GEOIP_DB_PATH), { recursive: true });
  const tempPath = `${GEOIP_DB_PATH}.download`;
  await writeFile(tempPath, mmdb);
  await rename(tempPath, GEOIP_DB_PATH);

  console.log(`Saved ${(mmdb.length / 1024 / 1024).toFixed(1)} MB to ${GEOIP_DB_PATH}`);
};

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
