import path from "path";
import { existsSync } from "fs";
import type { Request } from "express";
import maxmind, { type CountryResponse, type Reader } from "maxmind";

// Which country a visitor is in.
//
// 1. If the site is behind Cloudflare, Cloudflare tells us in the
//    CF-IPCountry header, and that is used.
// 2. Otherwise the visitor's IP is looked up in DB-IP's free "IP to Country
//    Lite" database (https://db-ip.com, CC BY 4.0: the site footer must keep
//    its "IP Geolocation by DB-IP" link). The lookup happens on this server,
//    so visitors' IPs are never sent anywhere else.
//
// The database file isn't in git. Download it with `npm run geoip:update`
// (see scripts/downloadGeoip.ts). On the live server, set GEOIP_DB_PATH in
// .env to a folder outside the code folder, like UPLOADS_DIR, so redeploys
// keep it.
export const GEOIP_DB_PATH = path.resolve(
  process.env.GEOIP_DB_PATH || path.join(__dirname, "../geoip/dbip-country-lite.mmdb")
);

// For testing: pretend every visitor is in this country (e.g. "US" or "EG").
// Leave unset in production.
const FORCED_COUNTRY = process.env.GEOIP_FORCE_COUNTRY?.trim().toUpperCase() || undefined;

let reader: Reader<CountryResponse> | null = null;

// Called once at startup. Without the file the site still works: visitors
// are placed by Cloudflare's header if there is one, otherwise treated as
// being in Egypt (see visitorMarket).
export const loadGeoip = async () => {
  if (FORCED_COUNTRY) {
    console.warn(`GeoIP: GEOIP_FORCE_COUNTRY is set, so every visitor counts as "${FORCED_COUNTRY}".`);
    return;
  }
  if (!existsSync(GEOIP_DB_PATH)) {
    console.warn(
      `GeoIP: no database at ${GEOIP_DB_PATH}. Visitors without a Cloudflare country ` +
        "header are treated as being in Egypt. Run `npm run geoip:update` to download it."
    );
    return;
  }
  try {
    // DB-IP's file uses the same format as MaxMind's, so the maxmind package
    // reads it. It reloads by itself when the file is replaced by a newer
    // download.
    reader = await maxmind.open<CountryResponse>(GEOIP_DB_PATH, {
      watchForUpdates: true,
      watchForUpdatesNonPersistent: true,
    });
    console.log(`GeoIP: loaded ${GEOIP_DB_PATH}`);
  } catch (err) {
    console.error("GeoIP: could not open the database:", err);
  }
};

// Cloudflare's country for the visitor, when the site is behind Cloudflare.
// "XX" means Cloudflare doesn't know and "T1" means the Tor network; both
// fall through to the IP lookup. (Without Cloudflare anyone could send this
// header, but all it changes is which catalog they see.)
const cloudflareCountry = (req: Request): string | undefined => {
  const value = req.get("cf-ipcountry")?.trim().toUpperCase();
  return value && /^[A-Z]{2}$/.test(value) && value !== "XX" ? value : undefined;
};

/** The visitor's two-letter country code (e.g. "EG"), or undefined if unknown. */
export const visitorCountry = (req: Request): string | undefined => {
  if (FORCED_COUNTRY) return FORCED_COUNTRY;

  const fromCloudflare = cloudflareCountry(req);
  if (fromCloudflare) return fromCloudflare;

  // req.ip is the visitor's real address, not Apache's: see "trust proxy" in
  // index.ts.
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

export const MARKETS: readonly Market[] = ["egypt", "international"];

export const isMarket = (value: unknown): value is Market =>
  value === "egypt" || value === "international";

/**
 * The markets a product's saved "market" attribute names: a list (one or
 * both markets), or a single market as products saved before a product
 * could have both stored it. Anything else gives an empty list.
 */
export const parseMarkets = (value: unknown): Market[] => {
  const values = Array.isArray(value) ? value : [value];
  return MARKETS.filter((market) => values.includes(market));
};

// Visitors outside Egypt see International products. Visitors in Egypt, and
// anyone whose country can't be found (local testing, a private network, no
// database file), see Egypt products.
export const visitorMarket = (req: Request): Market => {
  const country = visitorCountry(req);
  return country && country !== "EG" ? "international" : "egypt";
};
