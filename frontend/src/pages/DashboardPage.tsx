import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import RevealSection from "../components/shared/RevealSection";
import DataEntryTeam from "../components/dashboard/DataEntryTeam";
import ProductManager from "../components/dashboard/ProductManager";
import CollectionManager from "../components/dashboard/CollectionManager";
import {
  dashboardLabel,
  getProfile,
  isAuthenticated,
  signOut,
  type UserRole,
} from "../api/clientApi";
import { showErrorToast } from "../lib/toast";
import washbasinsApi from "../api/washbasinsApi";
import toiletsApi from "../api/toiletsApi";
import bathtubsApi from "../api/bathtubsApi";
import concealedFlushTankApi from "../api/concealedFlushTankApi";
import publicBathroomsApi from "../api/publicBathroomsApi";
import accessoriesApi from "../api/accessoriesApi";
import { CATEGORIES as SITE_CATEGORIES } from "../data/categories";

// Each button's thumbnail is the category's photo from the home page carousels.
const categoryImage = (slug: string) => SITE_CATEGORIES.find((c) => c.id === slug)?.image;

type CategorySlug =
  | "washbasins"
  | "toilets"
  | "bathtubs"
  | "concealed-flush-tank"
  | "public-bathrooms"
  | "accessories";

const CATEGORIES: {
  slug: CategorySlug;
  label: string;
  api: typeof washbasinsApi;
  // Filters where a product can have several options at once (see
  // ProductManager's multiSelectFilters).
  multiSelectFilters?: string[];
  // Products are marked Egypt or International and shown by the visitor's
  // country (see ProductManager's showMarketChoice).
  marketChoice?: boolean;
}[] = [
  {
    slug: "washbasins",
    label: "Washbasins",
    api: washbasinsApi,
    multiSelectFilters: ["type"],
  },
  { slug: "toilets", label: "Toilets", api: toiletsApi, marketChoice: true },
  { slug: "bathtubs", label: "Bathtubs", api: bathtubsApi },
  {
    slug: "concealed-flush-tank",
    label: "Concealed Flush Tanks",
    api: concealedFlushTankApi,
  },
  {
    slug: "public-bathrooms",
    label: "Public Bathrooms",
    api: publicBathroomsApi,
  },
  {
    slug: "accessories",
    label: "Accessories & Furniture",
    api: accessoriesApi,
  },
];

const COLLECTIONS_SLUG = "bathroom-collection";

const DashboardPage = () => {
  const navigate = useNavigate();
  // A product category, or the Bathroom Collection page's series.
  const [activeCategory, setActiveCategory] = useState<
    CategorySlug | typeof COLLECTIONS_SLUG | null
  >(null);

  // Asked from the server each time rather than taken from the session, which
  // may be older than a role change. Null until the answer arrives.
  const [role, setRole] = useState<UserRole | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const checkAccess = useCallback(
    (isCancelled: () => boolean) => {
      const toSignIn = () =>
        navigate("/admin", { replace: true, state: { from: "/dashboard" } });
      if (!isAuthenticated()) {
        toSignIn();
        return;
      }
      getProfile().then(
        (profile) => {
          if (isCancelled()) return;
          if (profile.role === "visitor") {
            showErrorToast("Your account doesn't have access to this page.");
            navigate("/profile", { replace: true });
            return;
          }
          setRole(profile.role);
        },
        (err: unknown) => {
          if (isCancelled()) return;
          const status = axios.isAxiosError(err) ? err.response?.status : undefined;
          if (status === 401 || status === 404) {
            signOut();
            showErrorToast("Please sign in again.");
            toSignIn();
          } else {
            setLoadFailed(true);
          }
        },
      );
    },
    [navigate],
  );

  useEffect(() => {
    let cancelled = false;
    checkAccess(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [checkAccess]);

  const retry = () => {
    setLoadFailed(false);
    checkAccess(() => false);
  };

  if (!role) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-black px-6 text-center">
        {loadFailed ? (
          <>
            <p className="text-white/70">Couldn't load this page.</p>
            <button
              type="button"
              onClick={retry}
              className="rounded-full border border-white/30 px-6 py-2 text-sm text-white transition-colors hover:border-white"
            >
              Try again
            </button>
          </>
        ) : (
          <p className="text-white/60">Loading…</p>
        )}
      </div>
    );
  }

  const isAdmin = role === "admin";
  const activeConfig = CATEGORIES.find((c) => c.slug === activeCategory);

  return (
    <>
      <RevealSection className="bg-black px-6 pb-4 pt-20 text-center md:pt-28">
        <h1 className="text-4xl font-semibold text-white md:text-5xl">
          {dashboardLabel(role)}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-white/70">
          {isAdmin
            ? "Manage Sanipure's products and data entry accounts."
            : "Add and manage Sanipure's products."}
        </p>
      </RevealSection>

      <section className="mx-auto my-16 max-w-4xl px-6 md:my-20">
        <div className="mb-8 flex justify-center">
          <Link
            to="/dashboard/leads"
            className="flex items-center gap-3 rounded-full border border-white px-8 py-4 text-sm font-medium uppercase tracking-wide text-white transition-colors hover:bg-white hover:text-black"
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
            </svg>
            Sales Leads
          </Link>
        </div>

        {isAdmin && <DataEntryTeam />}

        <div className="mb-12 flex flex-wrap justify-center gap-4">
          {CATEGORIES.map((category) => {
            const image = categoryImage(category.slug);
            return (
              <button
                key={category.slug}
                type="button"
                onClick={() =>
                  setActiveCategory((prev) => (prev === category.slug ? null : category.slug))
                }
                className={`flex items-center gap-3 rounded-full py-2 pl-2 pr-8 text-sm font-medium uppercase tracking-wide transition-colors ${
                  activeCategory === category.slug
                    ? "bg-white/20 text-white"
                    : "bg-white text-black hover:bg-white/80"
                }`}
              >
                {image ? (
                  <img
                    src={image}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center text-xl leading-none">
                    +
                  </span>
                )}
                Add {category.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() =>
              setActiveCategory((prev) => (prev === COLLECTIONS_SLUG ? null : COLLECTIONS_SLUG))
            }
            className={`flex items-center gap-3 rounded-full py-2 pl-2 pr-8 text-sm font-medium uppercase tracking-wide transition-colors ${
              activeCategory === COLLECTIONS_SLUG
                ? "bg-white/20 text-white"
                : "bg-white text-black hover:bg-white/80"
            }`}
          >
            {categoryImage(COLLECTIONS_SLUG) ? (
              <img
                src={categoryImage(COLLECTIONS_SLUG)}
                alt=""
                className="h-10 w-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center text-xl leading-none">
                +
              </span>
            )}
            Add Bathroom Collection
          </button>
        </div>

        {activeCategory === COLLECTIONS_SLUG && (
          <CollectionManager onClose={() => setActiveCategory(null)} />
        )}

        {activeConfig && (
          <ProductManager
            key={activeConfig.slug}
            category={activeConfig.slug}
            categoryLabel={activeConfig.label}
            api={activeConfig.api}
            onClose={() => setActiveCategory(null)}
            showDisplaySection
            multiSelectFilters={activeConfig.multiSelectFilters}
            showMarketChoice={activeConfig.marketChoice}
          />
        )}
      </section>
    </>
  );
};

export default DashboardPage;
