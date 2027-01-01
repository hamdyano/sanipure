import { useEffect, useState } from "react";
import CategoryPageHeader from "../components/shared/CategoryPageHeader";
import SeriesSection from "../components/shared/SeriesSection";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import heroImage from "../assets/bathroom collection photos/hero section.jpg";
import type { CollectionSeries } from "../data/bathroomCollection";
import { getCollections, toCollectionSeries } from "../api/collectionsApi";

const BACK_TO_TOP_OFFSET = 600; // px scrolled before the button shows

// Small arrow pinned to the bottom-left corner that takes the visitor back
// to the top of the page. Hidden until they've scrolled past the header.
const BackToTopButton = () => {
  const [visible, setVisible] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const update = () => setVisible(window.scrollY > BACK_TO_TOP_OFFSET);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <button
      type="button"
      onClick={() =>
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" })
      }
      aria-label="Back to top"
      title="Back to top"
      tabIndex={visible ? 0 : -1}
      className={`fixed bottom-6 left-6 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-black/70 text-white shadow-lg backdrop-blur transition-all duration-300 hover:bg-white hover:text-black md:bottom-8 md:left-8 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden="true"
      >
        <path d="M12 19V5" />
        <path d="m5 12 7-7 7 7" />
      </svg>
    </button>
  );
};

// Every series, in the page's order. null while loading.
const useAllSeries = () => {
  const [series, setSeries] = useState<CollectionSeries[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getCollections()
      .then((stored) => !cancelled && setSeries(stored.map(toCollectionSeries)))
      .catch((err) => {
        console.error("Couldn't load the collections:", err);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { series, failed };
};

const BathroomCollectionPage = () => {
  const { series: loadedSeries, failed } = useAllSeries();
  const allSeries = loadedSeries ?? [];
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();

  // A series whose name matches shows all its pieces; otherwise only the
  // pieces whose name or type matches, and series with none are hidden.
  const visibleSeries = allSeries.map((series, index) => {
    const pieces =
      !query || series.name.toLowerCase().includes(query)
        ? series.pieces
        : series.pieces.filter(
            (piece) =>
              piece.name.toLowerCase().includes(query) ||
              piece.group.toLowerCase().includes(query)
          );
    return { series, index, pieces };
  }).filter(({ pieces }) => pieces.length > 0);

  const scrollToSeries = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="isolate flow-root overflow-clip">
      <CategoryPageHeader
        categoryId="bathroom-collection"
        title="Bathroom Collection"
        subtitle="Each series designed as a complete bathroom: washbasins, toilets and bidets that belong together."
        image={heroImage}
        imageAlt="Vega wall-hung toilet and bidet by Sanipure"
        search={search}
        onSearchChange={setSearch}
      />

      <div className="mx-auto max-w-page px-6 lg:px-12">
        <nav aria-label="Series" className="mt-10 flex flex-wrap gap-2 md:mt-14">
          {allSeries.map((series) => (
            <button
              key={series.id}
              type="button"
              onClick={() => scrollToSeries(series.id)}
              className="rounded-full border border-white/20 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-white hover:text-black"
            >
              {series.name}
              <span className="ml-2 text-white/40">{series.pieces.length}</span>
            </button>
          ))}
        </nav>

        <div className="mt-10 md:mt-14">
          {!loadedSeries && (
            <p role="status" className="min-h-[50vh] py-14 text-sm text-white/60">
              {failed
                ? "The collections couldn't be loaded. Please refresh the page to try again."
                : "Loading collections…"}
            </p>
          )}
          {loadedSeries && query && visibleSeries.length === 0 && (
            <div className="border-t border-white/10 py-14 text-sm text-white/60">
              <p>No series or pieces match "{search.trim()}".</p>
              <button
                type="button"
                onClick={() => setSearch("")}
                className="mt-3 text-white underline underline-offset-4"
              >
                Clear search
              </button>
            </div>
          )}

          {visibleSeries.map(({ series, index, pieces }) => (
            <SeriesSection key={series.id} series={series} index={index} pieces={pieces} />
          ))}
        </div>
      </div>

      <BackToTopButton />
    </div>
  );
};

export default BathroomCollectionPage;
