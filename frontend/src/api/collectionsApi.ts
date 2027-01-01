import apiClient from "./clientApi";
import type { CollectionSeries, PieceGroup } from "../data/bathroomCollection";
import type { Market } from "../lib/markets";

// The Bathroom Collection page's series — /api/collections
// (backend/src/collections.ts). Managed from the dashboard.

export interface SeriesColorInput {
  name: string;
  /** "#rrggbb" */
  hex: string;
}

export interface SeriesPieceInput {
  name: string;
  group: PieceGroup;
  image: string;
  sizes?: string[];
  colors?: SeriesColorInput[];
  features?: string[];
  note?: string;
}

export interface SeriesInput {
  name: string;
  description: string;
  cover: string;
  pieces: SeriesPieceInput[];
  /** Place on the page, 1 = first; null puts it after every other series. */
  position: number | null;
  /**
   * Who sees it: visitors in Egypt, outside it, or both. Empty (series saved
   * before the choice existed) means everyone. The public list leaves it out,
   * already showing only the series for the visitor's market.
   */
  markets?: Market[];
}

// The page's order with one series moved to (or added at) a position, 1 =
// first: the one there and those after it move down one. null puts it at the
// end, where the other ones without a position also are. `others` comes in the
// page's order. The server does the same on save (backend/src/collections.ts).
export const placeSeries = <T,>(
  others: Array<{ item: T; position: number | null }>,
  item: T,
  position: number | null,
): T[] => {
  const result = others.map((entry) => entry.item);
  const placed = others.filter((entry) => entry.position !== null).length;
  result.splice(position === null ? result.length : Math.min(position - 1, placed), 0, item);
  return result;
};

export interface StoredSeries extends SeriesInput {
  id: string;
  slug: string;
}

/** A series as listed on the dashboard, with who added and last edited it. */
export interface ManagedSeries extends StoredSeries {
  createdByEmail: string | null;
  createdAt: string;
  lastEditedAt: string | null;
  lastEditedByEmail: string | null;
}

// In the shape SeriesSection shows, on the page and in the form's preview.
// Colours become names, with their swatch colours in `swatches`.
export const toCollectionSeries = (
  series: SeriesInput & { slug?: string },
): CollectionSeries => {
  const swatches: Record<string, string> = {};
  const pieces = series.pieces.map((piece) => {
    piece.colors?.forEach((color) => {
      swatches[color.name] = color.hex;
    });
    return {
      name: piece.name,
      group: piece.group,
      image: piece.image,
      ...(piece.sizes?.length ? { sizes: piece.sizes } : {}),
      ...(piece.colors?.length ? { colors: piece.colors.map((c) => c.name) } : {}),
      ...(piece.features?.length ? { features: piece.features } : {}),
      ...(piece.note ? { note: piece.note } : {}),
    };
  });
  return {
    id: series.slug ?? "preview",
    name: series.name,
    description: series.description,
    cover: series.cover,
    pieces,
    swatches,
  };
};

// Public, no sign-in needed. In the page's order.
export const getCollections = async (): Promise<StoredSeries[]> => {
  const { data } = await apiClient.get<StoredSeries[]>("/collections");
  return data;
};

// The rest: data entry and admins only.
export const getManagedCollections = async (): Promise<ManagedSeries[]> => {
  const { data } = await apiClient.get<ManagedSeries[]>("/collections/manage");
  return data;
};

export const createCollection = async (payload: SeriesInput): Promise<ManagedSeries> => {
  const { data } = await apiClient.post<ManagedSeries>("/collections", payload);
  return data;
};

export const updateCollection = async (
  id: string,
  payload: SeriesInput,
): Promise<ManagedSeries> => {
  const { data } = await apiClient.put<ManagedSeries>(
    `/collections/${encodeURIComponent(id)}`,
    payload,
  );
  return data;
};

export const deleteCollection = async (id: string): Promise<void> => {
  await apiClient.delete(`/collections/${encodeURIComponent(id)}`);
};
