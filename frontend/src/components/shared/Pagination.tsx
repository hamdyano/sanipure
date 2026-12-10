// The site's page numbers (News > Old News, Resources > Catalogs): solid
// arrows either side of round numbered buttons, the current one filled
// white. At most ten numbers show at once; past ten pages the window slides
// along with the current page.

const MAX_PAGE_BUTTONS = 10;

const visiblePages = (current: number, total: number) => {
  const count = Math.min(total, MAX_PAGE_BUTTONS);
  const start = Math.min(Math.max(current - Math.floor(count / 2), 0), total - count);
  return Array.from({ length: count }, (_, i) => start + i);
};

interface PaginationProps {
  /** The current page, counted from 0. */
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  /** What the pages are of, for screen readers, e.g. "Old news pages". */
  label: string;
  className?: string;
}

const Pagination = ({ page, pageCount, onChange, label, className = "" }: PaginationProps) => (
  <nav aria-label={label} className={`flex items-center justify-center gap-2 md:gap-3 ${className}`}>
    <button
      type="button"
      onClick={() => onChange(page - 1)}
      disabled={page === 0}
      aria-label="Previous page"
      className="mr-1 flex h-9 w-7 items-center justify-center text-white transition-opacity hover:opacity-70 disabled:cursor-default disabled:opacity-30 md:mr-2"
    >
      <svg viewBox="0 0 20 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M17 3.5v17a1.5 1.5 0 0 1-2.3 1.27L3 13.27a1.5 1.5 0 0 1 0-2.54L14.7 2.23A1.5 1.5 0 0 1 17 3.5Z" />
      </svg>
    </button>

    {visiblePages(page, pageCount).map((n) => {
      const isCurrent = n === page;
      return (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-label={`Page ${n + 1}`}
          aria-current={isCurrent ? "page" : undefined}
          className={`flex h-8 w-8 items-center justify-center rounded-full border border-white font-brand text-sm font-semibold transition-colors md:h-9 md:w-9 md:text-base ${
            isCurrent ? "bg-white text-black" : "text-white hover:bg-white/15"
          }`}
        >
          {n + 1}
        </button>
      );
    })}

    <button
      type="button"
      onClick={() => onChange(page + 1)}
      disabled={page >= pageCount - 1}
      aria-label="Next page"
      className="ml-1 flex h-9 w-7 items-center justify-center text-white transition-opacity hover:opacity-70 disabled:cursor-default disabled:opacity-30 md:ml-2"
    >
      <svg viewBox="0 0 20 24" className="h-5 w-5" fill="currentColor" aria-hidden>
        <path d="M3 3.5v17a1.5 1.5 0 0 0 2.3 1.27L17 13.27a1.5 1.5 0 0 0 0-2.54L5.3 2.23A1.5 1.5 0 0 0 3 3.5Z" />
      </svg>
    </button>
  </nav>
);

export default Pagination;
