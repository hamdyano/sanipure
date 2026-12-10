import type { Request, Response } from "express";
import { prisma } from "./prisma";
import type { AuthedRequest } from "./authMiddleware";
import { createMemoryCache } from "./cache";
import { deleteUploads } from "./storage";
import { httpUrl } from "./products";
import { MARKETS, parseMarkets, visitorMarket, type Market } from "./geo";

// Bathroom Collection series added from the dashboard (model BathroomSeries
// in schema.prisma). The built-in series stay in the frontend's
// data/bathroomCollection.ts; the page shows these after them.

export const PIECE_GROUPS = ["Washbasin", "Toilet", "Bidet", "Set"] as const;
type PieceGroup = (typeof PIECE_GROUPS)[number];

export interface SeriesColor {
  name: string;
  /** "#rrggbb", the swatch shown on the page. */
  hex: string;
}

export interface SeriesPiece {
  name: string;
  group: PieceGroup;
  image: string;
  sizes?: string[];
  colors?: SeriesColor[];
  features?: string[];
  note?: string;
}

const MAX_PIECES = 30;
const MAX_LIST_VALUES = 12;
const MAX_NAME_LENGTH = 100;
const MAX_SHORT_LENGTH = 60;
const MAX_NOTE_LENGTH = 300;
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_POSITION = 999;

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

// The list of public series, so the page doesn't query the database on every
// visit. Cleared whenever a series is added, edited or deleted.
const seriesCache = createMemoryCache<{ series: unknown; markets: Market[] }[]>(60_000);
const CACHE_KEY = "all";

// Thrown for anything wrong with the submitted series; sent back as a 400.
class InvalidSeries extends Error {}

const text = (value: unknown, maxLength: number) =>
  typeof value === "string" ? value.trim().slice(0, maxLength) : "";

const textList = (value: unknown, maxLength: number): string[] => {
  if (!Array.isArray(value)) return [];
  const values = value.map((v) => text(v, maxLength)).filter(Boolean);
  return [...new Set(values)].slice(0, MAX_LIST_VALUES);
};

const colorList = (value: unknown): SeriesColor[] => {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const colors: SeriesColor[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const name = text((raw as Record<string, unknown>).name, MAX_SHORT_LENGTH);
    const hex = text((raw as Record<string, unknown>).hex, 7);
    if (!name || !HEX_COLOR.test(hex) || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    colors.push({ name, hex: hex.toLowerCase() });
  }
  return colors.slice(0, MAX_LIST_VALUES);
};

const parsePiece = (raw: unknown, index: number): SeriesPiece => {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const label = `Piece ${index + 1}`;

  const name = text(src.name, MAX_NAME_LENGTH);
  if (!name) throw new InvalidSeries(`${label} needs a name.`);

  const group = PIECE_GROUPS.find((g) => g === src.group);
  if (!group) throw new InvalidSeries(`Choose a type for "${name}".`);

  const image = httpUrl(src.image);
  if (!image) throw new InvalidSeries(`Add a photo for "${name}".`);

  const sizes = textList(src.sizes, MAX_SHORT_LENGTH);
  const colors = colorList(src.colors);
  const features = textList(src.features, MAX_SHORT_LENGTH);
  const note = text(src.note, MAX_NOTE_LENGTH);

  return {
    name,
    group,
    image,
    ...(sizes.length ? { sizes } : {}),
    ...(colors.length ? { colors } : {}),
    ...(features.length ? { features } : {}),
    ...(note ? { note } : {}),
  };
};

const parseSeries = (body: unknown) => {
  const src = body && typeof body === "object" ? (body as Record<string, unknown>) : {};

  const name = text(src.name, MAX_NAME_LENGTH);
  if (!name) throw new InvalidSeries("Enter the collection's name.");

  const cover = httpUrl(src.cover);
  if (!cover) throw new InvalidSeries("Add a cover photo.");

  const rawPieces = Array.isArray(src.pieces) ? src.pieces : [];
  if (rawPieces.length === 0) throw new InvalidSeries("Add at least one piece.");
  if (rawPieces.length > MAX_PIECES) {
    throw new InvalidSeries(`A collection can have up to ${MAX_PIECES} pieces.`);
  }

  // 1 = first on the page; empty means after every other series.
  let position: number | null = null;
  if (src.position !== null && src.position !== undefined && src.position !== "") {
    position = Number(src.position);
    if (!Number.isInteger(position) || position < 1 || position > MAX_POSITION) {
      throw new InvalidSeries(`The position must be a whole number from 1 to ${MAX_POSITION}.`);
    }
  }

  return {
    name,
    description: text(src.description, MAX_DESCRIPTION_LENGTH),
    cover,
    pieces: rawPieces.map(parsePiece),
    position,
    // One or both markets; none sent (an older dashboard) means everyone.
    markets: parseMarkets(src.markets),
  };
};

// A series with no markets saved is shown to everyone.
const seriesMarkets = (markets: string[]): Market[] => {
  const parsed = parseMarkets(markets);
  return parsed.length ? parsed : [...MARKETS];
};

// "Nova Line" -> "nova-line". Used as the series' anchor on the page
// (/products/bathroom-collection#nova-line). Names with no Latin letters or
// digits fall back to "series".
const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "series";

// The slug for a name, with "-2", "-3"… added if another series has it.
const uniqueSlug = async (name: string, exceptId?: string) => {
  const base = slugify(name);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = await prisma.bathroomSeries.findFirst({
      where: { slug, ...(exceptId ? { id: { not: exceptId } } : {}) },
      select: { id: true },
    });
    if (!taken) return slug;
  }
};

// Every uploaded file a series points at: its cover and each piece's photo.
const fileUrls = (series: { cover: string; pieces: unknown }): Set<string> => {
  const urls = new Set<string>([series.cover]);
  if (Array.isArray(series.pieces)) {
    for (const piece of series.pieces) {
      const image = piece && typeof piece === "object" ? (piece as { image?: unknown }).image : undefined;
      if (typeof image === "string") urls.add(image);
    }
  }
  return urls;
};

type SeriesRow = Awaited<ReturnType<typeof prisma.bathroomSeries.findMany>>[number];

const toPublic = (row: SeriesRow) => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  description: row.description,
  cover: row.cover,
  pieces: row.pieces,
  position: row.position,
});

// For the dashboard: also who sees it, who added it and its last edit.
const toManaged = (row: SeriesRow) => ({
  ...toPublic(row),
  markets: parseMarkets(row.markets),
  createdByEmail: row.createdByEmail,
  createdAt: row.createdAt,
  lastEditedAt: row.lastEditedAt,
  lastEditedByEmail: row.lastEditedByEmail,
});

const fail = (res: Response, err: unknown, action: string) => {
  if (err instanceof InvalidSeries) {
    res.status(400).json({ message: err.message });
    return;
  }
  console.error(`${action} failed:`, err);
  res.status(500).json({ message: "Something went wrong saving the collection" });
};

// GET /api/collections — public. Oldest first; the page places each one by
// its position (see arrangeSeries in the frontend's collectionsApi.ts), and
// of two with the same position the older comes first. Only the series for
// the visitor's market (see visitorMarket in geo.ts).
export const getSeries = async (req: Request, res: Response) => {
  try {
    const all = await seriesCache.get(CACHE_KEY, async () => {
      const rows = await prisma.bathroomSeries.findMany({ orderBy: { createdAt: "asc" } });
      return rows.map((row) => ({ series: toPublic(row), markets: seriesMarkets(row.markets) }));
    });
    const market = visitorMarket(req);
    // Different visitors get different series (by their country), so a shared
    // cache (a proxy or CDN) must never hand one visitor's copy to another.
    res.setHeader("Cache-Control", "private, no-cache");
    res.json(all.filter((entry) => entry.markets.includes(market)).map((entry) => entry.series));
  } catch (err) {
    console.error("getSeries failed:", err);
    res.status(500).json({ message: "Something went wrong loading the collections" });
  }
};

// GET /api/collections/manage — data entry and admins.
export const getManagedSeries = async (req: AuthedRequest, res: Response) => {
  try {
    const rows = await prisma.bathroomSeries.findMany({ orderBy: { createdAt: "asc" } });
    res.json(rows.map(toManaged));
  } catch (err) {
    console.error("getManagedSeries failed:", err);
    res.status(500).json({ message: "Something went wrong loading the collections" });
  }
};

// POST /api/collections — data entry and admins. Photos are uploaded first
// through /api/products/upload-image and sent here as their URLs.
export const createSeries = async (req: AuthedRequest, res: Response) => {
  try {
    const data = parseSeries(req.body);
    const row = await prisma.bathroomSeries.create({
      data: {
        ...data,
        slug: await uniqueSlug(data.name),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        pieces: data.pieces as any,
        createdByEmail: req.userEmail ?? null,
      },
    });
    seriesCache.clear();
    res.status(201).json(toManaged(row));
  } catch (err) {
    fail(res, err, "createSeries");
  }
};

// PUT /api/collections/:id — data entry and admins. Photos no longer used
// after the edit are removed from the server.
export const updateSeries = async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.bathroomSeries.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: "Collection not found" });
      return;
    }

    const data = parseSeries(req.body);
    const row = await prisma.bathroomSeries.update({
      where: { id },
      data: {
        ...data,
        slug: data.name === existing.name ? existing.slug : await uniqueSlug(data.name, id),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        pieces: data.pieces as any,
        lastEditedAt: new Date(),
        lastEditedByEmail: req.userEmail ?? null,
      },
    });
    seriesCache.clear();

    const stillUsed = fileUrls(row);
    await deleteUploads([...fileUrls(existing)].filter((url) => !stillUsed.has(url)));

    res.json(toManaged(row));
  } catch (err) {
    fail(res, err, "updateSeries");
  }
};

// DELETE /api/collections/:id — data entry and admins. Removes the series
// and its uploaded photos for good.
export const deleteSeries = async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.bathroomSeries.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ message: "Collection not found" });
      return;
    }
    await prisma.bathroomSeries.delete({ where: { id } });
    seriesCache.clear();
    await deleteUploads(fileUrls(existing));
    res.status(204).end();
  } catch (err) {
    console.error("deleteSeries failed:", err);
    res.status(500).json({ message: "Something went wrong deleting the collection" });
  }
};
