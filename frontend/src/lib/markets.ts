// Where a product or Bathroom Collection series is shown: visitors in Egypt
// see the Egypt ones and everyone else the International ones (found from
// their IP on the server, see backend/src/geo.ts). Each can have one or both.

export type Market = "egypt" | "international";

export const MARKET_OPTIONS: { value: Market; label: string }[] = [
  { value: "egypt", label: "Egypt" },
  { value: "international", label: "International" },
];

export const ALL_MARKETS: Market[] = MARKET_OPTIONS.map((option) => option.value);

/** The known markets in a saved value: a list, or one name (older products). */
export const parseMarkets = (value: unknown): Market[] => {
  const values = Array.isArray(value) ? value : [value];
  return ALL_MARKETS.filter((market) => values.includes(market));
};

export const marketsLabel = (markets: Market[]) =>
  markets.length === ALL_MARKETS.length
    ? "Egypt + International"
    : markets.includes("international")
      ? "International"
      : "Egypt";

export const marketsHint = (markets: Market[]) =>
  markets.length === ALL_MARKETS.length
    ? "Shown to all visitors, in Egypt and outside it"
    : markets.includes("international")
      ? "Shown to visitors outside Egypt"
      : "Shown to visitors in Egypt";
