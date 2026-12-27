import { Link } from "react-router-dom";
import WishlistButton from "../shared/WishlistButton";
import { CATEGORIES } from "../../data/categories";
import type { WishlistEntry } from "../../api/clientApi";
import { reloadWishlist, useWishlist } from "../../lib/wishlist";
import { productPagePath } from "../../lib/productPaths";

// Its own photo, else the first gallery or color photo, else the category's.
const productImage = (item: WishlistEntry, fallback?: string) => {
  if (typeof item.image === "string" && item.image) return item.image;
  return (
    item.display?.images?.[0] ?? item.display?.colors?.find((c) => c.image)?.image ?? fallback
  );
};

/** The orange circle with an arrow at the end of each card. */
export const GreenArrow = () => (
  <span
    aria-hidden="true"
    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sani-500 text-black transition-transform group-hover:translate-x-0.5"
  >
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3}>
      <path d="m9 6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </span>
);

/** "My Wishlist" on the profile page: every product the user saved with the heart button. */
const WishlistSection = () => {
  const { status, items } = useWishlist();

  return (
    <div>
      <span className="block h-px w-36 bg-gradient-to-r from-sani-500/80 to-transparent" />
      <div className="mt-5 flex items-baseline justify-between gap-4">
        <h2 className="text-3xl font-light text-white md:text-4xl">my wishlist</h2>
        {status === "ready" && items.length > 0 && (
          <p className="text-sm text-white/50">
            {items.length} {items.length === 1 ? "product" : "products"}
          </p>
        )}
      </div>

      {status === "error" ? (
        <div className="mt-6">
          <p className="text-sm text-white/60">We couldn't load your wishlist.</p>
          <button
            type="button"
            onClick={reloadWishlist}
            className="mt-3 text-sm text-sani-400 underline underline-offset-4 hover:text-sani-300"
          >
            Try again
          </button>
        </div>
      ) : status !== "ready" ? (
        <p className="mt-6 text-sm text-white/50">Loading your wishlist…</p>
      ) : items.length === 0 ? (
        <div className="mt-6">
          <p className="text-sm text-white/60">
            No saved products yet. Tap the heart on any product to save it here.
          </p>
          <Link
            to="/products"
            className="group mt-5 inline-flex items-center gap-3 rounded-full border border-sani-500/30 bg-[#17120c] py-1.5 pl-5 pr-1.5 text-sm text-white transition-colors hover:border-sani-500/70"
          >
            Browse Products
            <GreenArrow />
          </Link>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const category = CATEGORIES.find((c) => c.id === item.category);
            const image = productImage(item, category?.image);
            return (
              <li key={item.id} className="relative">
                <Link
                  to={productPagePath(item.category, item.id)}
                  className="group flex items-center gap-4 overflow-hidden rounded-lg border border-white/15 bg-[#13110f] pr-3 transition-colors hover:border-sani-500/50"
                >
                  <div className="relative h-20 w-28 shrink-0 bg-white/5">
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        className="h-full w-full object-contain p-1.5 transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <span className="flex h-full items-center justify-center text-[0.625rem] text-white/30">
                        No image
                      </span>
                    )}
                    {/* The photo fades into the card, like the reference design. */}
                    <span className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-r from-transparent to-[#13110f]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className="line-clamp-2 text-xs font-bold uppercase leading-tight tracking-wide text-white"
                      title={item.name}
                    >
                      {item.name}
                    </p>
                    <p className="mt-1 truncate text-[0.6875rem] text-white/45">
                      {category?.name ?? item.category}
                    </p>
                  </div>
                  <GreenArrow />
                </Link>
                <WishlistButton
                  productId={item.id}
                  productName={item.name}
                  className="absolute left-1.5 top-1.5 z-10 scale-75 origin-top-left"
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default WishlistSection;
