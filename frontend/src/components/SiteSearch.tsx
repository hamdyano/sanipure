import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { getCatalog, type Product } from "../api/clientApi";
import { CATEGORIES } from "../data/categories";
import { productPagePath } from "../lib/productPaths";
import {
  bestMatch,
  findExactCategory,
  searchSite,
  type SearchProduct,
} from "../lib/siteSearch";

const MAX_PRODUCTS = 8;

// The Bathroom Collection page shows series, not products.
const PRODUCT_CATEGORIES = CATEGORIES.filter((category) => category.id !== "bathroom-collection");

const categoryPath = (category: (typeof CATEGORIES)[number]) =>
  category.shopHref ?? category.href;

// Every category's products. One that fails to load is left out, unless they
// all do. Recently loaded ones come from memory (see api/catalogCache.ts).
const loadProducts = async (): Promise<SearchProduct[]> => {
  const results = await Promise.allSettled(
    PRODUCT_CATEGORIES.map(async (category) =>
      (await getCatalog(category.id)).products.map((product) => ({ category, product })),
    ),
  );
  const loaded = results.filter((result) => result.status === "fulfilled");
  if (!loaded.length) throw new Error("No catalog could be loaded");
  return loaded.flatMap((result) => result.value);
};

const thumbnail = ({ image, display }: Product) =>
  (typeof image === "string" && image) ||
  display?.images?.[0] ||
  display?.colors?.find((color) => color.image)?.image;

const SearchIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    aria-hidden="true"
    className="h-5 w-5 shrink-0"
  >
    <circle cx="10.5" cy="10.5" r="7" />
    <path d="m21 21-5.5-5.5" />
  </svg>
);

/**
 * The home page's search, see-through over the top of the hero video. Enter opens the
 * category or product the visitor typed; when several fit they choose from
 * the list, which also shows while typing.
 */
const SiteSearch = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<SearchProduct[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  // Enter was pressed but several things fit.
  const [choose, setChoose] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  // What's in the box now, for an Enter that had to wait for the products.
  const latestQuery = useRef<string | null>(null);
  const navigate = useNavigate();

  const load = async () => {
    setFailed(false);
    try {
      const loaded = await loadProducts();
      setProducts(loaded);
      return loaded;
    } catch (err) {
      console.error("Couldn't load the products to search:", err);
      setFailed(true);
      return null;
    }
  };

  const close = () => {
    latestQuery.current = null;
    setQuery("");
    setActive(-1);
    setChoose(false);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      latestQuery.current = null;
      setQuery("");
      setActive(-1);
      setChoose(false);
      setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  // Leaving the page cancels an Enter still waiting for the products.
  useEffect(
    () => () => {
      latestQuery.current = null;
    },
    [],
  );

  const go = (path: string) => {
    close();
    navigate(path);
  };

  const found = searchSite(query, CATEGORIES, products ?? []);
  const shown = found.products.slice(0, MAX_PRODUCTS);
  const options = [
    ...found.categories.map((category) => ({
      key: category.id,
      path: categoryPath(category),
      name: category.name,
      detail: "Category",
      image: category.image as string | undefined,
    })),
    ...shown.map(({ category, product }) => ({
      key: `${category.id}/${product.id}`,
      path: productPagePath(category.id, product.id),
      name: product.name,
      detail: [category.name, product.display?.productCode].filter(Boolean).join(" · "),
      image: thumbnail(product),
    })),
  ];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!query.trim()) return;
    if (options[active]) return go(options[active].path);

    // A category's name doesn't need the products.
    const category = findExactCategory(query, CATEGORIES);
    if (category) return go(categoryPath(category));

    const loaded = products ?? (await load());
    // Typed something else, or closed the search, in the meantime.
    if (!loaded || latestQuery.current !== query) return;
    const match = bestMatch(query, searchSite(query, CATEGORIES, loaded));
    if (!match) return setChoose(true);
    go(
      "category" in match
        ? categoryPath(match.category)
        : productPagePath(match.product.category.id, match.product.product.id),
    );
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      close();
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && options.length) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      // -1 is the box itself, so going past either end returns to it.
      const places = options.length + 1;
      setActive((current) => ((current + 1 + step + places) % places) - 1);
    }
  };

  const typed = query.trim() !== "";
  const message = failed
    ? "The products couldn't be loaded. Please try again."
    : !products
      ? "Searching…"
      : options.length === 0
        ? `Nothing found for "${query.trim()}". Try a product name, a code, or a category such as "toilets".`
        : choose && options.length > 1
          ? "Several results match. Choose one:"
          : null;

  return (
    // The soft shade keeps the white text readable on bright parts of the video.
    // Only the search itself takes clicks, not the whole strip.
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-linear-to-b from-black/50 to-transparent pb-10">
      <div
        ref={rootRef}
        className="relative mx-auto flex h-14 w-full max-w-page items-center justify-end px-6 *:pointer-events-auto"
      >
        {open ? (
          <form
            role="search"
            onSubmit={handleSubmit}
            className="flex w-full items-center gap-2 border-b border-white/60 text-white focus-within:border-white sm:w-96"
          >
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(event) => {
                latestQuery.current = event.target.value;
                setQuery(event.target.value);
                setActive(-1);
                setChoose(false);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Product name, code or type"
              aria-label="Search products by name, code or type"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={typed && options.length > 0}
              aria-controls="site-search-results"
              aria-activedescendant={active >= 0 ? `site-search-option-${active}` : undefined}
              autoComplete="off"
              enterKeyHint="search"
              maxLength={100}
              // 16px, or iPhones zoom the page in when the box is tapped.
              className="min-w-0 flex-1 bg-transparent py-1.5 text-base text-white placeholder:text-white/80 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="p-1 text-white/80 transition-colors hover:text-white"
            >
              <SearchIcon />
            </button>
            <button
              type="button"
              onClick={close}
              aria-label="Close search"
              className="p-1 text-xl leading-none text-white/80 transition-colors hover:text-white"
            >
              ×
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              void load();
            }}
            className="flex items-center gap-2 font-brand text-base font-semibold text-white transition-colors hover:text-white/80"
          >
            Search
            <SearchIcon />
          </button>
        )}

        {open && typed && (
          <div className="absolute inset-x-6 top-full max-h-[min(28rem,60dvh)] overflow-y-auto rounded-b-xl border border-white/15 bg-[#0d0d0d] py-2 shadow-2xl [color-scheme:dark] sm:left-auto sm:w-96">
            <p role="status" className={message ? "px-4 py-2 text-sm text-white/60" : "sr-only"}>
              {message}
            </p>
            <ul id="site-search-results" role="listbox" aria-label="Search results">
              {options.map((option, index) => (
                <li
                  key={option.key}
                  id={`site-search-option-${index}`}
                  role="option"
                  aria-selected={index === active}
                  ref={(element) => {
                    if (index === active) element?.scrollIntoView({ block: "nearest" });
                  }}
                  onClick={() => go(option.path)}
                  className={`flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-white/10 ${
                    index === active ? "bg-white/10" : ""
                  }`}
                >
                  {option.image ? (
                    <img
                      src={option.image}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-md bg-white/5 object-cover"
                    />
                  ) : (
                    <span className="h-11 w-11 shrink-0 rounded-md bg-white/5" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-white">
                      {option.name}
                    </span>
                    <span className="block truncate text-xs text-white/50">{option.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            {found.products.length > shown.length && (
              <p className="px-4 py-2 text-xs text-white/50">
                {found.products.length - shown.length} more. Keep typing to narrow it down.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SiteSearch;
