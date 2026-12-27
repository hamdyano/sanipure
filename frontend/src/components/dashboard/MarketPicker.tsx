// The Egypt / International choice on the dashboard's product and collection
// forms (see lib/markets.ts).
import {
  ALL_MARKETS,
  MARKET_OPTIONS,
  marketsHint,
  marketsLabel,
  type Market,
} from "../../lib/markets";

/** The small market tag on a dashboard card. */
export const MarketBadge = ({ markets }: { markets: Market[] }) => (
  <span className="mt-1 inline-block rounded-full border border-white/20 px-2 py-0.5 text-[0.625rem] uppercase tracking-wide text-white/70">
    {marketsLabel(markets)}
  </span>
);

/**
 * Two toggles, one per market; either or both can be on. The last one on
 * can't be turned off, so the item is always shown to someone.
 */
const MarketPicker = ({
  value,
  onChange,
}: {
  value: Market[];
  onChange: (markets: Market[]) => void;
}) => (
  <div>
    <label className="mb-1 block text-sm text-white/70">Show To</label>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Show to">
      {MARKET_OPTIONS.map((option) => {
        const active = value.includes(option.value);
        const onlyOne = active && value.length === 1;
        return (
          <button
            key={option.value}
            type="button"
            role="checkbox"
            aria-checked={active}
            onClick={() => {
              if (onlyOne) return;
              onChange(
                ALL_MARKETS.filter((market) =>
                  market === option.value ? !active : value.includes(market)
                )
              );
            }}
            title={onlyOne ? "Pick the other market first to turn this one off" : undefined}
            className={`flex items-center gap-2 rounded-full border px-5 py-2 text-sm transition-colors ${
              active
                ? "border-white bg-white text-black"
                : "border-white/20 text-white/70 hover:border-white/60 hover:text-white"
            } ${onlyOne ? "cursor-default" : ""}`}
          >
            <span
              aria-hidden
              className={`flex h-4 w-4 items-center justify-center rounded-sm border text-[0.625rem] leading-none ${
                active ? "border-black bg-black text-white" : "border-white/40"
              }`}
            >
              {active ? "✓" : ""}
            </span>
            {option.label}
          </button>
        );
      })}
    </div>
    <p className="mt-2 text-xs text-white/40">{marketsHint(value)}. Pick one or both.</p>
  </div>
);

export default MarketPicker;
