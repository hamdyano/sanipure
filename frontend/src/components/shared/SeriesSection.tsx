import RevealSection from "./RevealSection";
import {
  GLAZE_COLORS,
  type CollectionSeries,
  type PieceGroup,
  type SeriesPiece,
} from "../../data/bathroomCollection";

// One series on the Bathroom Collection page: cover photo, name, description,
// a summary of its pieces, colours and features, then a card per piece. Also
// used for the live preview in the dashboard's collection form.

const GROUP_LABELS: Record<PieceGroup, [string, string]> = {
  Washbasin: ["washbasin", "washbasins"],
  Toilet: ["toilet", "toilets"],
  Bidet: ["bidet", "bidets"],
  Set: ["set", "sets"],
};

// e.g. "4 washbasins · 2 toilets"
const summarizePieces = (pieces: SeriesPiece[]) =>
  (Object.keys(GROUP_LABELS) as PieceGroup[])
    .map((group) => {
      const count = pieces.filter((piece) => piece.group === group).length;
      if (count === 0) return null;
      const [singular, plural] = GROUP_LABELS[group];
      return `${count} ${count === 1 ? singular : plural}`;
    })
    .filter(Boolean)
    .join(" · ");

const unique = (values: string[]) => [...new Set(values)];

const ColorDots = ({
  colors,
  swatches,
  size = "h-4 w-4",
}: {
  colors: string[];
  swatches?: Record<string, string>;
  size?: string;
}) => (
  <div className="flex items-center gap-1.5">
    {colors.map((color) => (
      <span
        key={color}
        title={color}
        className={`${size} rounded-full border border-white/30`}
        style={{ backgroundColor: swatches?.[color] ?? GLAZE_COLORS[color] }}
      />
    ))}
  </div>
);

const PieceCard = ({
  piece,
  swatches,
}: {
  piece: SeriesPiece;
  swatches?: Record<string, string>;
}) => (
  <article className="flex flex-col">
    <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-white/5">
      {piece.image ? (
        <img
          src={piece.image}
          alt={piece.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-xs text-white/30">
          No photo
        </div>
      )}
    </div>
    <p className="mt-4 text-xs uppercase tracking-wide text-white/40">{piece.group}</p>
    <h4 className="mt-1 text-base font-medium text-white">{piece.name}</h4>
    {piece.note && <p className="mt-1 text-sm text-white/60">{piece.note}</p>}
    {piece.sizes && piece.sizes.length > 0 && (
      // A "cm" typed into a size is dropped, since it's added once at the end.
      <p className="mt-1 text-sm text-white/60">
        {piece.sizes.map((size) => size.replace(/\s*cm\.?$/i, "")).join(" / ")} cm
      </p>
    )}
    {(piece.colors?.length || piece.features?.length) ? (
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {piece.colors && <ColorDots colors={piece.colors} swatches={swatches} />}
        {piece.features?.map((feature) => (
          <span
            key={feature}
            className="rounded-full border border-white/20 px-2.5 py-0.5 text-[0.6875rem] uppercase tracking-wide text-white/70"
          >
            {feature}
          </span>
        ))}
      </div>
    ) : null}
  </article>
);

const SeriesSection = ({
  series,
  index,
  pieces,
}: {
  series: CollectionSeries;
  index: number;
  /** The pieces to show as cards (the search may hide some). */
  pieces: SeriesPiece[];
}) => {
  const colors = unique(series.pieces.flatMap((piece) => piece.colors ?? []));
  const features = unique(series.pieces.flatMap((piece) => piece.features ?? []));
  const flipped = index % 2 === 1;

  return (
    <section id={series.id} className="scroll-mt-24 border-t border-white/10 py-14 md:py-20">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div className={`overflow-hidden rounded-3xl ${flipped ? "lg:order-2" : ""}`}>
          {series.cover ? (
            <img
              src={series.cover}
              alt={`${series.name} series`}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
          ) : (
            <div className="flex aspect-[4/3] w-full items-center justify-center bg-white/5 text-sm text-white/30">
              No cover photo
            </div>
          )}
        </div>

        <RevealSection>
          <p className="text-sm uppercase tracking-[0.2em] text-white/40">
            Series {String(index + 1).padStart(2, "0")}
          </p>
          <h2 className="mt-2 font-brand text-4xl font-extrabold uppercase text-white md:text-5xl">
            {series.name}
          </h2>
          {series.description && (
            <p className="mt-5 whitespace-pre-line leading-relaxed text-white/70">
              {series.description}
            </p>
          )}

          <dl className="mt-8 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs uppercase tracking-wide text-white/40">Pieces</dt>
              <dd className="mt-1 text-white">{summarizePieces(series.pieces)}</dd>
            </div>
            {colors.length > 0 && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-white/40">Colours</dt>
                <dd className="mt-2">
                  <ColorDots colors={colors} swatches={series.swatches} size="h-5 w-5" />
                </dd>
              </div>
            )}
            {features.length > 0 && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-white/40">Features</dt>
                <dd className="mt-1 text-white">{features.join(" · ")}</dd>
              </div>
            )}
          </dl>
        </RevealSection>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {pieces.map((piece, i) => (
          <PieceCard key={`${piece.name}-${i}`} piece={piece} swatches={series.swatches} />
        ))}
      </div>
    </section>
  );
};

export default SeriesSection;
