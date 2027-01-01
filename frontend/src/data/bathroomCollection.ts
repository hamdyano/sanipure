// Shapes used by the Bathroom Collection page and its dashboard form. The series
// themselves are in the database (see api/collectionsApi.ts).

export type PieceGroup = "Washbasin" | "Toilet" | "Bidet" | "Set";

export interface SeriesPiece {
  name: string;
  group: PieceGroup;
  image: string;
  /** In cm. */
  sizes?: string[];
  colors?: string[];
  features?: string[];
  /** Short line for pieces that are a finish or a set rather than a shape. */
  note?: string;
}

export interface CollectionSeries {
  id: string;
  name: string;
  description: string;
  cover: string;
  pieces: SeriesPiece[];
  /**
   * Swatch colours for colour names not in GLAZE_COLORS, e.g. a custom glaze
   * picked for a series added from the dashboard.
   */
  swatches?: Record<string, string>;
}

export const PIECE_GROUPS: PieceGroup[] = ["Washbasin", "Toilet", "Bidet", "Set"];

/** Swatch colours for the usual glazes, offered as one-click choices on the dashboard. */
export const GLAZE_COLORS: Record<string, string> = {
  White: "#ffffff",
  Pergamon: "#e9dfc9",
  Black: "#151515",
};
