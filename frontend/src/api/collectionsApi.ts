import apiClient from "./clientApi";
import type { CollectionSeries, PieceGroup } from "../data/bathroomCollection";
import type { Market } from "../lib/markets";

// Bathroom Collection series added from the dashboard — /api/collections
// (backend/src/collections.ts). The built-in series live in
// data/bathroomCollection.ts; the page shows these after them.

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

// The page's order: the built-in series in their own order, with each added
// series placed at its position (1 = first) and the ones after it moved
// down one. `added` comes oldest first, so of two with the same position the
// older one comes first; ones with no position (or past the end) go last.
export const arrangeSeries = <T,>(
  builtIn: T[],
  added: Array<{ item: T; position: number | null }>,
): T[] => {
  const result = [...builtIn];
  const placed = added
    .filter((entry) => entry.position !== null)
    .sort((a, b) => (a.position as number) - (b.position as number));
  let lastIndex = -1;
  for (const { item, position } of placed) {
    // In increasing order of position, each one lands where it asked to be;
    // a tie goes straight after the one before it.
    const index = Math.min(Math.max((position as number) - 1, lastIndex + 1), result.length);
    result.splice(index, 0, item);
    lastIndex = index;
  }
  for (const entry of added) {
    if (entry.position === null) result.push(entry.item);
  }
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

// Shaped like the built-in series, so the page renders both the same way.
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

// Public, no sign-in needed.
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
