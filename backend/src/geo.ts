import path from "path";
import { existsSync } from "fs";
import type { Request } from "express";
import maxmind, { type CountryResponse, type Reader } from "maxmind";

// Which country a visitor is in, from their IP address, using MaxMind's free
// GeoLite2 Country database. The lookup happens on this server, so visitors'
// IPs are never sent anywhere else.
//
// The database file is not in git (MaxMind's licence doesn't allow sharing
// it). Download it with `npm run geoip:update` (see
// scripts/downloadGeoip.ts). On the live server, set GEOIP_DB_PATH in .env to
// a folder outside the code folder, like UPLOADS_DIR, so redeploys keep it.
export const GEOIP_DB_PATH = path.resolve(
  process.env.GEOIP_DB_PATH || path.join(__dirname, "../geoip/GeoLite2-Country.mmdb")
);

// For testing: pretend every visitor is in this country (e.g. "US" or "EG").
// Leave unset in production.
const FORCED_COUNTRY = process.env.GEOIP_FORCE_COUNTRY?.trim().toUpperCase() || undefined;

let reader: Reader<CountryResponse> | null = null;

// Called once at startup. Without the file the site still works: everyone is
// treated as a visitor from Egypt (see visitorMarket).
export const loadGeoip = async () => {
  if (FORCED_COUNTRY) {
    console.warn(`GeoIP: GEOIP_FORCE_COUNTRY is set, so every visitor counts as "${FORCED_COUNTRY}".`);
    return;
  }
  if (!existsSync(GEOIP_DB_PATH)) {
    console.warn(
      `GeoIP: no database at ${GEOIP_DB_PATH}. Every visitor is treated as being in Egypt. ` +
        "Run `npm run geoip:update` to download it."
    );
    return;
  }
  try {
    // Reloads by itself when the file is replaced by a newer download.
    reader = await maxmind.open<CountryResponse>(GEOIP_DB_PATH, {
      watchForUpdates: true,
      watchForUpdatesNonPersistent: true,
    });
    console.log(`GeoIP: loaded ${GEOIP_DB_PATH}`);
  } catch (err) {
    console.error("GeoIP: could not open the database:", err);
  }
};

/** The visitor's two-letter country code (e.g. "EG"), or undefined if unknown. */
export const visitorCountry = (req: Request): string | undefined => {
  if (FORCED_COUNTRY) return FORCED_COUNTRY;
  if (!reader || !req.ip) return undefined;
  // An IPv4 address arriving over IPv6 looks like "::ffff:1.2.3.4".
  const ip = req.ip.replace(/^::ffff:/, "");
  try {
    const result = reader.get(ip);
    return result?.country?.iso_code ?? result?.registered_country?.iso_code;
  } catch {
    return undefined;
  }
};

// Where a product is sold, chosen in the dashboard.
export type Market = "egypt" | "international";

export const isMarket = (value: unknown): value is Market =>
  value === "egypt" || value === "international";

// Visitors outside Egypt see International products. Visitors in Egypt, and
// anyone whose country can't be found (local testing, a private network, no
// database file), see Egypt products.
export const visitorMarket = (req: Request): Market => {
  const country = visitorCountry(req);
  return country && country !== "EG" ? "international" : "egypt";
};
