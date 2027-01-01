import multer from "multer";
import type { Request, Response } from "express";
import { prisma } from "./prisma";
import type { AuthedRequest } from "./authMiddleware";
import { createMemoryCache } from "./cache";
import { deleteUploads, isUploadUrl, saveUpload } from "./storage";
import { MARKETS, parseMarkets, visitorMarket, type Market } from "./geo";

export type DbProduct = { id: string; name: string } & Record<string, unknown>;

// Each category's products, so browsing the shop doesn't query the database
// every time. Cleared whenever a product is created, updated or deleted.
const catalogCache = createMemoryCache<DbProduct[]>(60_000);

/** For changes to products made elsewhere (renaming a series). */
export const clearProductCache = () => catalogCache.clear();

// Files are held in memory first so their type can be checked before
// anything is written to disk (see makeUploadHandler and storage.ts).
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Larger limit for the "For Display" product spec sheet upload — real
// design/spec PDFs (often with embedded diagrams or scans) run bigger than
// a single photo. Handled by uploadDesignFile below.
export const uploadFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

// Raster formats only — an SVG (or HTML, etc.) can carry script, and
// uploaded files are served publicly from our own site.
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const IMAGE_TYPE_MESSAGE = "Please choose a JPG, PNG, WEBP, GIF or AVIF image.";
const ALLOWED_DESIGN_FILE_TYPES = ["application/pdf"];

// Every URL a product stores (photo, gallery, colors, design file) must be
// either one of our own uploads ("/uploads/<file>") or a plain http(s) link —
// anything else (e.g. "javascript:") is dropped.
export const httpUrl = (value: unknown): string | undefined => {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (isUploadUrl(trimmed)) return trimmed;
  return /^https?:\/\//i.test(trimmed) ? trimmed : undefined;
};

// Keys the API itself sets on every product response ({ id, name, ...attributes }),
// so a submitted attribute must never be stored under one of them.
const RESERVED_ATTRIBUTE_KEYS = new Set(["id", "name", "display", "addedBy", "lastChange"]);

// Most attributes hold one value; a multi-select filter (e.g. a washbasin's
// "type") holds a list of them, so a product can match several options.
const MAX_ATTRIBUTE_VALUES = 50;

const parseAttributes = (rawAttributes: Record<string, unknown>) => {
  const attributes: Record<string, string | string[]> = {};
  for (const [key, value] of Object.entries(rawAttributes)) {
    if (RESERVED_ATTRIBUTE_KEYS.has(key)) continue;
    if (typeof value === "string" && value.trim() !== "") {
      attributes[key] = value;
    } else if (Array.isArray(value) && key !== "image") {
      const values = [
        ...new Set(
          value.filter((v): v is string => typeof v === "string" && v.trim() !== "")
        ),
      ].slice(0, MAX_ATTRIBUTE_VALUES);
      if (values.length) attributes[key] = values;
    }
  }
  if (typeof attributes.image === "string") {
    const image = httpUrl(attributes.image);
    if (image) attributes.image = image;
    else delete attributes.image;
  }
  // Where the product is sold (see forMarket): always kept as a list of the
  // known markets, one or both. Nothing valid leaves it unset.
  if ("market" in attributes) {
    const markets = parseMarkets(attributes.market);
    if (markets.length) attributes.market = markets;
    else delete attributes.market;
  }
  return attributes;
};

// Every product is shown by the visitor's country: it's marked Egypt,
// International or both in the dashboard, and visitors in Egypt see the
// Egypt ones while everyone else sees the International ones (see
// visitorMarket in geo.ts).
//
// A product with no market saved keeps what it showed before markets were
// offered in its category: toilets had the choice first and counted as
// Egypt; every other category showed its products to everyone.
const UNSET_MARKETS: Record<string, Market[]> = { toilets: ["egypt"] };

const productMarkets = (category: string, product: DbProduct): Market[] => {
  const markets = parseMarkets(product.market);
  return markets.length ? markets : UNSET_MARKETS[category] ?? [...MARKETS];
};

/** The products of a category that a visitor in this market may see. */
export const forMarket = (category: string, products: DbProduct[], market: Market) =>
  products.filter((product) => productMarkets(category, product).includes(market));

// The "For Display" section's shape: full spec-sheet data shown on a
// product's public detail page, distinct from the top-level filter
// attributes above (a string, or a list of strings for a multi-select
// filter). Stored under
// attributes.display so it rides along in the same Json column.
export interface ProductDisplayColor {
  name: string;
  code?: string;
  image?: string;
  /** Place among the product's colours, 1 = first (see sanitizeDisplay). */
  order?: number;
}

const MAX_COLOR_ORDER = 999;

export interface ProductDisplaySize {
  name: string;
  code?: string;
}

// The "For Required Items" section: companion items needed with the product,
// each with up to MAX_REQUIRED_ITEM_IMAGES photos of its own.
export interface ProductRequiredItem {
  name: string;
  productCode?: string;
  color?: string;
  quantity?: string;
  description?: string;
  images?: string[];
}

export interface ProductDisplay {
  productCode?: string;
  description?: string;
  colors?: ProductDisplayColor[];
  images?: string[];
  types?: string[];
  sizes?: ProductDisplaySize[];
  designFile?: string;
  requiredItems?: ProductRequiredItem[];
}

const MAX_REQUIRED_ITEMS = 10;
const MAX_REQUIRED_ITEM_IMAGES = 4;

const trimmedString = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const sanitizeRequiredItems = (raw: unknown): ProductRequiredItem[] => {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => !!item && typeof item === "object")
    .map((item) => {
      const images = Array.isArray(item.images)
        ? item.images
            .map(httpUrl)
            .filter((i): i is string => i !== undefined)
            .slice(0, MAX_REQUIRED_ITEM_IMAGES)
        : [];
      const fields = {
        productCode: trimmedString(item.productCode),
        color: trimmedString(item.color),
        quantity: trimmedString(item.quantity),
        description: trimmedString(item.description),
      };
      return {
        name: trimmedString(item.name) ?? "",
        ...Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)),
        ...(images.length ? { images } : {}),
      } as ProductRequiredItem;
    })
    .filter((item) => item.name)
    .slice(0, MAX_REQUIRED_ITEMS);
};

const sanitizeDisplay = (raw: unknown): ProductDisplay | undefined => {
  if (!raw || typeof raw !== "object") return undefined;
  const src = raw as Record<string, unknown>;
  const display: ProductDisplay = {};

  if (typeof src.productCode === "string" && src.productCode.trim()) {
    display.productCode = src.productCode.trim();
  }
  if (typeof src.description === "string" && src.description.trim()) {
    display.description = src.description.trim();
  }

  if (Array.isArray(src.colors)) {
    const colors = src.colors
      .filter((c): c is Record<string, unknown> => !!c && typeof c === "object")
      .map((c): ProductDisplayColor => {
        const image = httpUrl(c.image);
        const code = trimmedString(c.code);
        const order = Number(c.order);
        const hasOrder =
          c.order !== "" && c.order !== null && Number.isInteger(order) && order >= 1 && order <= MAX_COLOR_ORDER;
        return {
          name: typeof c.name === "string" ? c.name.trim() : "",
          ...(code ? { code } : {}),
          ...(image ? { image } : {}),
          ...(hasOrder ? { order } : {}),
        };
      })
      .filter((c) => c.name || c.code || c.image);
    // Saved in the order the colours are shown everywhere (product page, shop
    // grids): numbered ones by their number, then any without a number as
    // entered. Equal numbers keep the order they were entered in.
    const rank = (c: ProductDisplayColor) => c.order ?? Number.POSITIVE_INFINITY;
    colors.sort((a, b) => rank(a) - rank(b));
    if (colors.length) display.colors = colors;
  }

  if (Array.isArray(src.images)) {
    const images = src.images
      .map(httpUrl)
      .filter((i): i is string => i !== undefined)
      .slice(0, 5);
    if (images.length) display.images = images;
  }

  if (Array.isArray(src.types)) {
    const types = src.types.filter((t): t is string => typeof t === "string" && t.trim() !== "");
    if (types.length) display.types = types;
  }

  // Older products stored each size as a plain string; newer ones as
  // { name, code }. Both are accepted and saved in the newer shape.
  if (Array.isArray(src.sizes)) {
    const sizes = src.sizes
      .map((s): ProductDisplaySize | undefined => {
        if (typeof s === "string") return s.trim() ? { name: s.trim() } : undefined;
        if (!s || typeof s !== "object") return undefined;
        const name = trimmedString((s as Record<string, unknown>).name);
        const code = trimmedString((s as Record<string, unknown>).code);
        return name ? { name, ...(code ? { code } : {}) } : undefined;
      })
      .filter((s): s is ProductDisplaySize => s !== undefined);
    if (sizes.length) display.sizes = sizes;
  }

  const designFile = httpUrl(src.designFile);
  if (designFile) display.designFile = designFile;

  const requiredItems = sanitizeRequiredItems(src.requiredItems);
  if (requiredItems.length) display.requiredItems = requiredItems;

  return Object.keys(display).length ? display : undefined;
};

// Every uploaded file a product's attributes point at: its main photo plus,
// under "display", gallery photos, color photos, the design file and each
// required item's photos. Defensive about shape since older rows may differ.
const collectFileUrls = (attributes: unknown): Set<string> => {
  const urls = new Set<string>();
  const add = (value: unknown) => {
    if (typeof value === "string" && value) urls.add(value);
  };
  const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
  const field = (value: unknown, key: string): unknown =>
    value && typeof value === "object" ? (value as Record<string, unknown>)[key] : undefined;

  add(field(attributes, "image"));
  const display = field(attributes, "display");
  list(field(display, "images")).forEach(add);
  list(field(display, "colors")).forEach((color) => add(field(color, "image")));
  add(field(display, "designFile"));
  list(field(display, "requiredItems")).forEach((item) =>
    list(field(item, "images")).forEach(add)
  );
  return urls;
};

// Best-effort cleanup of previously-uploaded files once they're no longer
// referenced (replaced, removed, or the product deleted) — a leftover file
// isn't worth failing the request over, so errors are only logged (see
// deleteUploads in storage.ts). Links that aren't our uploads are ignored.
export const deleteStorageObjects = async (urls: Iterable<string>) => {
  await deleteUploads(urls);
};

// Saves a single uploaded file on the server (see storage.ts) and returns
// its public URL. Used by the admin product form before
// create/update, decoupled from saving the product itself.
const makeUploadHandler =
  (allowedTypes: string[], wrongTypeMessage: string) =>
  async (req: AuthedRequest, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ message: "No file was provided" });
        return;
      }
      if (!allowedTypes.includes(req.file.mimetype)) {
        res.status(400).json({ message: wrongTypeMessage });
        return;
      }

      const url = await saveUpload(req.file.buffer, req.file.mimetype);

      res.status(201).json({ url });
    } catch (err) {
      console.error("upload failed:", err);
      res.status(500).json({ message: "Something went wrong uploading the file" });
    }
  };

export const uploadImage = makeUploadHandler(
  ALLOWED_IMAGE_TYPES,
  IMAGE_TYPE_MESSAGE
);

export const uploadDesignFile = makeUploadHandler(
  ALLOWED_DESIGN_FILE_TYPES,
  "Please choose a PDF file."
);

// Creates a product under the given category (from the route param), taking
// whatever attribute fields were submitted (all optional — filter selects the
// admin left blank simply won't be present in req.body) plus an optional
// "image" field, which is a URL string (e.g. "/uploads/<file>") already
// uploaded via uploadImage above. The category row is created on first use
// so this works without needing to pre-seed Category rows for every shop
// category. Data entry and admins only (see requireRole in index.ts); the
// product is tied to its creator.
export const createProduct = async (req: AuthedRequest, res: Response) => {
  try {
    const category = String(req.params.category);
    const { name, display: rawDisplay, ...rawAttributes } = req.body ?? {};

    if (!name || typeof name !== "string" || !name.trim()) {
      res.status(400).json({ message: "Product name is required" });
      return;
    }

    const categoryRecord = await prisma.category.upsert({
      where: { slug: category },
      update: {},
      create: { slug: category, name: category },
    });

    const attributes: Record<string, unknown> = parseAttributes(rawAttributes);
    const display = sanitizeDisplay(rawDisplay);
    if (display) attributes.display = display;

    const product = await prisma.product.create({
      data: {
        categoryId: categoryRecord.id,
        name: name.trim(),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        attributes: attributes as any,
        createdById: req.userId,
      },
    });

    catalogCache.clear();

    res.status(201).json({
      id: product.id,
      name: product.name,
      ...(product.attributes as Record<string, unknown>),
    });
  } catch (err) {
    console.error("createProduct failed:", err);
    res.status(500).json({ message: "Something went wrong saving the product" });
  }
};

// Updates a product. Any data entry account or admin may edit any product
// (see requireRole in index.ts); each edit records the editor's email and
// the time, shown on the dashboard. A deleted product can't be edited. File
// URLs in the body are expected to be either the existing public URLs
// (unchanged) or new ones from uploadImage/uploadDesignFile; once the update
// is saved, any old uploaded file no longer referenced is cleaned up.
export const updateProduct = async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) {
      res.status(404).json({ message: "Product not found" });
      return;
    }

    const { name, display: rawDisplay, ...rawAttributes } = req.body ?? {};
    if (!name || typeof name !== "string" || !name.trim()) {
      res.status(400).json({ message: "Product name is required" });
      return;
    }

    const attributes: Record<string, unknown> = parseAttributes(rawAttributes);
    const display = sanitizeDisplay(rawDisplay);
    if (display) attributes.display = display;

    // Only if no one deleted it in the meantime.
    const { count } = await prisma.product.updateMany({
      where: { id, deletedAt: null },
      data: {
        name: name.trim(),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        attributes: attributes as any,
        lastEditedAt: new Date(),
        lastEditedByEmail: req.userEmail ?? null,
      },
    });
    if (count === 0) {
      res.status(404).json({ message: "Product not found" });
      return;
    }
    const updated = await prisma.product.findUniqueOrThrow({ where: { id } });

    catalogCache.clear();

    // Only after the save succeeds, so a failed update never leaves the
    // product pointing at files that were already deleted.
    const stillUsed = collectFileUrls(updated.attributes);
    await deleteStorageObjects(
      [...collectFileUrls(existing.attributes)].filter((url) => !stillUsed.has(url))
    );

    res.json({
      id: updated.id,
      name: updated.name,
      ...(updated.attributes as Record<string, unknown>),
    });
  } catch (err) {
    console.error("updateProduct failed:", err);
    res.status(500).json({ message: "Something went wrong updating the product" });
  }
};

// Deletes a product. Any data entry account or admin may delete any product.
// The row is kept, marked with who deleted it and when, so the dashboard can
// show that in the product's old place. It leaves the shop, product pages and
// everyone's wishlists, and all of its uploaded files are removed from the
// server.
export const deleteProduct = async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) {
      res.status(404).json({ message: "Product not found" });
      return;
    }

    const [{ count }] = await prisma.$transaction([
      // Only if no one deleted it in the meantime. Its attributes are cleared
      // since they point at the files removed below.
      prisma.product.updateMany({
        where: { id, deletedAt: null },
        data: {
          attributes: {},
          deletedAt: new Date(),
          deletedByEmail: req.userEmail ?? null,
        },
      }),
      prisma.wishlistItem.deleteMany({ where: { productId: id } }),
    ]);
    if (count === 0) {
      res.status(404).json({ message: "Product not found" });
      return;
    }
    catalogCache.clear();

    await deleteStorageObjects(collectFileUrls(existing.attributes));

    res.json({ message: "Product deleted" });
  } catch (err) {
    console.error("deleteProduct failed:", err);
    res.status(500).json({ message: "Something went wrong deleting the product" });
  }
};

// Removes what's left of a deleted product for good, so its "Deleted by …"
// card disappears from the dashboard for everyone. Any data entry account or
// admin may do this; products that aren't deleted are left alone.
export const dismissDeletedProduct = async (req: AuthedRequest, res: Response) => {
  try {
    const { count } = await prisma.product.deleteMany({
      where: { id: String(req.params.id), deletedAt: { not: null } },
    });
    if (count === 0) {
      res.status(404).json({ message: "Deleted product not found" });
      return;
    }
    res.status(204).end();
  } catch (err) {
    console.error("dismissDeletedProduct failed:", err);
    res.status(500).json({ message: "Something went wrong removing the deleted product" });
  }
};

// Every product of a category, for the dashboard, newest first, each with who
// added it and its last change: who edited it and when, or, for a deleted
// product (which stays in its place on the list), who deleted it and when.
export const getMyProducts = async (req: AuthedRequest, res: Response) => {
  try {
    const category = String(req.params.category);
    const categoryRecord = await prisma.category.findUnique({
      where: { slug: category },
    });
    if (!categoryRecord) {
      res.json([]);
      return;
    }

    const rows = await prisma.product.findMany({
      where: { categoryId: categoryRecord.id },
      include: { createdBy: { select: { username: true, fullName: true, email: true } } },
      orderBy: { createdAt: "desc" },
    });

    const lastChange = (row: (typeof rows)[number]) => {
      if (row.deletedAt) {
        return { action: "deleted", email: row.deletedByEmail, at: row.deletedAt };
      }
      if (row.lastEditedAt) {
        return { action: "edited", email: row.lastEditedByEmail, at: row.lastEditedAt };
      }
      return undefined;
    };

    res.json(
      rows.map((row) => ({
        id: row.id,
        name: row.name,
        ...(row.attributes as Record<string, unknown>),
        ...(row.createdBy
          ? {
              addedBy: {
                name: row.createdBy.fullName || row.createdBy.username,
                email: row.createdBy.email,
              },
            }
          : {}),
        ...(lastChange(row) ? { lastChange: lastChange(row) } : {}),
      }))
    );
  } catch (err) {
    console.error("getMyProducts failed:", err);
    res.status(500).json({ message: "Something went wrong loading your products" });
  }
};

// A single product's full record — public, no auth — for the product detail
// page a shop grid card links to. Includes the "display" spec-sheet data
// (colors, gallery images, types, sizes, design file) alongside the filter
// attributes, since the detail page renders both.
export const getProductById = async (req: Request, res: Response) => {
  try {
    const category = String(req.params.category);
    const id = String(req.params.id);

    // A product for the other market is "not found", the same as in the shop.
    const products = forMarket(category, await getDbProducts(category), visitorMarket(req));
    const product = products.find((p) => p.id === id);
    if (!product) {
      res.status(404).json({ message: "Product not found" });
      return;
    }

    res.json(product);
  } catch (err) {
    console.error("getProductById failed:", err);
    res.status(500).json({ message: "Something went wrong loading the product" });
  }
};

// Products created through the admin form, shaped to match the stub
// products (id, name, ...attributes) so they can be appended to the
// in-memory catalog's product list with no frontend changes needed.
const loadDbProducts = async (categorySlug: string): Promise<DbProduct[]> => {
  const categoryRecord = await prisma.category.findUnique({
    where: { slug: categorySlug },
  });
  if (!categoryRecord) return [];

  const rows = await prisma.product.findMany({
    where: { categoryId: categoryRecord.id, deletedAt: null },
    orderBy: { createdAt: "asc" },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    ...(row.attributes as Record<string, unknown>),
  }));
};

// Only call this with a known category (see requireKnownCategory in
// index.ts), so the cache can't be filled with made-up slugs.
export const getDbProducts = (categorySlug: string): Promise<DbProduct[]> =>
  catalogCache.get(categorySlug, () => loadDbProducts(categorySlug));
