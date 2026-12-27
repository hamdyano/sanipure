import { useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import RevealSection from "../components/shared/RevealSection";
import Pagination from "../components/shared/Pagination";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { HERO_FADE_PAGE } from "../lib/heroFade";
import backgroundImage from "../assets/whySanipure.jpeg";
import { CATALOGS, type Catalog } from "../data/catalogs";

// Resources > Catalogs: three catalogs to a page, each shown like a printed
// catalog photographed on a two-tone backdrop (a giant faint word across the
// top band, a small vertical label, the cover standing in the middle).
// Hovering a card (or tabbing into it) covers it with Open and Download; on
// touch screens, which can't hover, the two links sit under the card
// instead. The page number is kept in the address (?page=2) so Back returns
// to the same page.

const PAGE_SIZE = 3;
const EASE = [0.22, 1, 0.36, 1] as const;

type SortKey = "newest" | "oldest" | "name";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name (A–Z)" },
];

const sorted = (catalogs: Catalog[], sort: SortKey) =>
  [...catalogs].sort((a, b) => {
    if (sort === "name") return a.title.localeCompare(b.title);
    const byDate = a.date.localeCompare(b.date);
    return sort === "oldest" ? byDate : -byDate;
  });

// "2026-12-10" -> "10.12.2026".
const formatDate = (date: string) => date.split("-").reverse().join(".");

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(2)} MB`
    : `${(bytes / 1024).toFixed(2)} KB`;

// "Open" shows the PDF in the browser's own viewer in a new tab, sized so the
// whole page fits (#view=Fit), with its page thumbnails down the side.
const viewerUrl = (file: string) => `${file}#view=Fit`;

// The name the file is saved under, from its path.
const fileName = (file: string) => file.split("/").pop() ?? "catalog.pdf";

const PdfIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} className={className} aria-hidden>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" strokeLinejoin="round" />
    <path d="M14 3v5h5" strokeLinejoin="round" />
    <text x="12" y="16.5" textAnchor="middle" fontSize="5.5" fontWeight="700" fill="currentColor" stroke="none">
      PDF
    </text>
  </svg>
);

const DownloadIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className={className} aria-hidden>
    <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const CatalogCard = ({ catalog }: { catalog: Catalog }) => (
  <article className="group flex flex-col">
    {/* The backdrop: a lighter band over the top half with the giant word
        running off both edges, the darker lower half, and the vertical label. */}
    <div className="relative aspect-[4/5] overflow-hidden bg-[#141416] shadow-[0_1.5rem_3.75rem_rgba(0,0,0,0.55)]">
      <div className="absolute inset-x-0 top-0 h-[46%] bg-[#2c2c2f]" aria-hidden />
      <span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[7%] -translate-x-1/2 select-none whitespace-nowrap font-brand text-[clamp(4.5rem,9vw,9.375rem)] font-bold uppercase leading-none text-white/[0.06]"
      >
        {catalog.word}
      </span>
      <span
        aria-hidden
        className="absolute left-4 top-[16%] rotate-180 font-brand text-[0.625rem] uppercase tracking-[0.35em] text-white/55 [writing-mode:vertical-rl] md:left-5"
      >
        Catalog
      </span>

      {/* The catalog itself, standing like a printed book: a soft shadow
          under it and a shaded spine down its left edge. Lifts on hover. */}
      <div className="absolute left-1/2 top-1/2 w-[50%] -translate-x-1/2 -translate-y-1/2 transition-transform duration-500 ease-out group-hover:-translate-y-[53%] group-hover:scale-[1.03]">
        <div className="relative aspect-[210/297] shadow-[0_1.875rem_3.125rem_rgba(0,0,0,0.6),0_0.5rem_1rem_rgba(0,0,0,0.45)]">
          <img src={catalog.cover} alt="" loading="lazy" className="h-full w-full object-cover" />
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-[7%] bg-gradient-to-r from-black/45 via-white/10 to-transparent"
          />
        </div>
      </div>

      {/* Mouse and keyboard: Open / Download over the backdrop, shown on hover
          or when one of its links has keyboard focus (not after a click, so it
          doesn't stay up once you come back). Hidden, it lets clicks through. */}
      <div className="pointer-events-none absolute inset-0 hidden items-center justify-center gap-10 bg-black/60 opacity-0 backdrop-blur-[2px] transition-opacity duration-300 group-has-[:focus-visible]:pointer-events-auto group-has-[:focus-visible]:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 [@media(hover:hover)]:flex">
        {[
          { label: "Open", icon: <PdfIcon className="h-6 w-6" />, href: viewerUrl(catalog.file), props: { target: "_blank", rel: "noreferrer", type: "application/pdf" } },
          { label: "Download", icon: <DownloadIcon className="h-6 w-6" />, href: catalog.file, props: { download: fileName(catalog.file) } },
        ].map((action) => (
          <a
            key={action.label}
            href={action.href}
            {...action.props}
            aria-label={`${action.label} ${catalog.title} (PDF)`}
            className="group/action flex flex-col items-center gap-2 text-sm font-medium uppercase tracking-wide text-white outline-none"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/80 transition-colors group-hover/action:bg-white group-hover/action:text-black group-focus-visible/action:bg-white group-focus-visible/action:text-black">
              {action.icon}
            </span>
            {action.label}
          </a>
        ))}
      </div>
    </div>

    <div className="mt-5">
      <p className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-white/55">
        {formatDate(catalog.date)}
        <span className="h-3 w-px bg-white/25" aria-hidden />
        <span className="flex items-center gap-1.5">
          <PdfIcon /> PDF · {formatSize(catalog.size)}
        </span>
      </p>
      <h2 className="mt-2 font-brand text-xl font-semibold leading-snug text-white md:text-2xl">
        {catalog.title}
      </h2>

      {/* Touch screens: no hover, so the links are always under the card. */}
      <div className="mt-4 flex gap-6 text-sm text-white [@media(hover:hover)]:hidden">
        <a href={viewerUrl(catalog.file)} target="_blank" rel="noreferrer" type="application/pdf" className="flex items-center gap-1.5 underline-offset-4 hover:underline">
          <PdfIcon /> Open
        </a>
        <a href={catalog.file} download={fileName(catalog.file)} className="flex items-center gap-1.5 underline-offset-4 hover:underline">
          <DownloadIcon /> Download
        </a>
      </div>
    </div>
  </article>
);

const CatalogsPage = () => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const sort = (SORTS.find((s) => s.value === searchParams.get("sort"))?.value ?? "newest") as SortKey;
  const list = sorted(CATALOGS, sort);
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const requested = Number(searchParams.get("page"));
  const page = Number.isInteger(requested) && requested >= 1 && requested <= pageCount ? requested - 1 : 0;
  const shown = list.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const listRef = useRef<HTMLDivElement>(null);

  const setParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next);
  };

  // As on News: the new page's cards fade up, and the top of the list comes
  // back into view.
  const showPage = (n: number) => {
    if (n < 0 || n >= pageCount || n === page) return;
    setParams({ page: n > 0 ? String(n + 1) : null });
    listRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className={`${HERO_FADE_PAGE} bg-black`}>
      {/* The background: the Resources page's catalogs photo across the full
          width, darkened so the cards stand out, fading into the black page
          over the last 26rem. Unlike a hero's fade (lib/heroFade.ts) it doesn't run
          past the content, which would cut it off with a hard edge above the
          footer. */}
      <div className="relative">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden mask-b-from-[calc(100%-26rem)] mask-b-to-100%">
          <img src={backgroundImage} alt="" className="h-full w-full object-cover object-[center_40%]" />
          <div className="absolute inset-0 bg-black/70" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_30%,transparent,rgba(0,0,0,0.6))]" />
        </div>

      <section className="mx-auto max-w-page px-6 pb-24 pt-14 md:pb-32 md:pt-20 lg:px-12">
        <RevealSection>
          <nav aria-label="Breadcrumb" className="font-brand text-xs uppercase tracking-[0.2em] text-white/60">
            <Link to="/resources" className="transition-colors hover:text-white">
              Resources
            </Link>
            <span className="mx-2">/</span>
            <span className="text-white/85">Catalogs</span>
          </nav>
          <h1 className="mt-4 font-brand text-4xl font-bold uppercase text-white md:text-6xl">Catalogs</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/75 md:text-base">
            Browse every Sanipure collection, with finishes, colors and dimensions. Open a catalog
            in your browser or download the PDF.
          </p>
        </RevealSection>

        <div ref={listRef} className="mt-12 flex scroll-mt-24 items-end justify-between gap-4">
          <p className="font-brand text-base font-bold text-white" aria-live="polite">
            {list.length} {list.length === 1 ? "Catalog" : "Catalogs"}
          </p>
          <label className="flex items-center gap-3 text-sm text-white/70">
            <span className="sr-only sm:not-sr-only">Sort by</span>
            <select
              value={sort}
              onChange={(e) => setParams({ sort: e.target.value === "newest" ? null : e.target.value, page: null })}
              className="min-w-[10rem] cursor-pointer border-0 border-b border-white/60 bg-transparent py-2 pr-6 text-sm text-white outline-none [color-scheme:dark] focus:border-white"
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value} className="bg-black">
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <motion.div
          key={`${sort}-${page}`}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          className="mt-8 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3"
        >
          {shown.map((catalog) => (
            <CatalogCard key={catalog.id} catalog={catalog} />
          ))}
        </motion.div>

        {/* Same page numbers as News, always shown so it's clear when
            everything fits on one page. */}
        <Pagination
          page={page}
          pageCount={pageCount}
          onChange={showPage}
          label="Catalog pages"
          className="mt-14 md:mt-16"
        />
      </section>
      </div>
    </div>
  );
};

export default CatalogsPage;
