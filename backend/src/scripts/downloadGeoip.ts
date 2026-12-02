// Downloads (or refreshes) MaxMind's free GeoLite2 Country database, which
// geo.ts uses to find a visitor's country.
//
// Needs a free MaxMind account (https://www.maxmind.com/en/geolite2/signup)
// and these in backend/.env:
//   MAXMIND_ACCOUNT_ID=123456
//   MAXMIND_LICENSE_KEY=xxxxxxxx
//
// Run locally:        npm run geoip:update
// Run on the server:  node dist/scripts/downloadGeoip.js
//
// MaxMind updates the database twice a week, and its licence asks for an
// update at least every 30 days, so run this regularly (e.g. weekly from
// cron). A running server picks up the new file by itself.
import "dotenv/config";
import { mkdir, rename, writeFile } from "fs/promises";
import path from "path";
import { gunzipSync } from "zlib";
import { GEOIP_DB_PATH } from "../geo";

const DOWNLOAD_URL =
  "https://download.maxmind.com/geoip/databases/GeoLite2-Country/download?suffix=tar.gz";

// The download is a .tar.gz holding a folder with the .mmdb file plus licence
// text files. A tar file is a list of 512-byte headers, each followed by its
// file's contents padded to 512 bytes, so the .mmdb is found by walking them.
const findMmdbInTar = (tar: Buffer): Buffer | undefined => {
  // Header fields end at the first null byte.
  const text = (start: number, length: number) =>
    tar.toString("utf8", start, start + length).split("\0")[0];

  let offset = 0;
  while (offset + 512 <= tar.length) {
    const name = text(offset, 100);
    if (!name) break; // two empty blocks end the archive
    const size = parseInt(text(offset + 124, 12).trim() || "0", 8);
    const dataStart = offset + 512;
    if (name.endsWith(".mmdb")) return tar.subarray(dataStart, dataStart + size);
    offset = dataStart + Math.ceil(size / 512) * 512;
  }
  return undefined;
};

const main = async () => {
  const accountId = process.env.MAXMIND_ACCOUNT_ID?.trim();
  const licenseKey = process.env.MAXMIND_LICENSE_KEY?.trim();
  if (!accountId || !licenseKey) {
    throw new Error("Set MAXMIND_ACCOUNT_ID and MAXMIND_LICENSE_KEY in backend/.env first.");
  }

  console.log("Downloading GeoLite2 Country…");
  const response = await fetch(DOWNLOAD_URL, {
    headers: {
      Authorization: `Basic ${Buffer.from(`${accountId}:${licenseKey}`).toString("base64")}`,
    },
  });
  if (!response.ok) {
    throw new Error(
      `MaxMind answered ${response.status} ${response.statusText}. ` +
        "Check the account ID and licence key."
    );
  }

  const tar = gunzipSync(Buffer.from(await response.arrayBuffer()));
  const mmdb = findMmdbInTar(tar);
  if (!mmdb) throw new Error("The download didn't contain a .mmdb file.");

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
