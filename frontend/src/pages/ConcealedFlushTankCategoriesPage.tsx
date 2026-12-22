import { useState } from "react";
import { Link } from "react-router-dom";
import CategoryPageHeader from "../components/shared/CategoryPageHeader";
import FilterSidebar from "../components/shared/FilterSidebar";
import ShapePicker from "../components/shared/ShapePicker";
import RevealSection from "../components/shared/RevealSection";
import heroImage from "../assets/categories photos/7th category.jpg";
import concealedFlushTankImage from "../assets/categories photos/Concealed Flush tank.jpeg";
import type { Product } from "../api/clientApi";
import { useCatalog } from "../lib/useCatalog";
import WishlistButton from "../components/shared/WishlistButton";

// The color and shape names below must match options of the matching
// backend filters (see backend/src/ConcealedFlushTankShop.ts), since
// picking one selects that filter option.

// Swatch backgrounds for the actuator color options.
const ACTUATOR_COLORS = [
  { name: "White", swatch: "#f4f4f4" },
  { name: "Matte Black", swatch: "#1c1c1c" },
  { name: "Chrome", swatch: "linear-gradient(135deg, #fafafa 0%, #8e8e8e 50%, #e6e6e6 100%)" },
  { name: "Matte Chrome", swatch: "#a6a6a6" },
];

const ACTUATOR_SHAPES = ["Round", "Square"];

const ConcealedFlushTankCategoriesPage = () => {
  const { catalog, loading, error } = useCatalog("concealed-flush-tank");
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [search, setSearch] = useState("");

  const toggleOption = (filterId: string, option: string) => {
    setSelected((prev) => {
      const current = prev[filterId] ?? [];
      const next = current.includes(option)
        ? current.filter((o) => o !== option)
        : [...current, option];
      return { ...prev, [filterId]: next };
    });
  };

  // Picking an actuator color or shape also narrows the type to actuators.
  // It doesn't scroll, so a color and a shape can both be picked in turn.
  const pickActuatorOption = (filterId: string, option: string) => {
    setSelected((prev) => {
      const current = prev[filterId] ?? [];
      const isOnlyPick = current.length === 1 && current[0] === option;
      return { ...prev, type: ["Actuator"], [filterId]: isOnlyPick ? [] : [option] };
    });
  };

  const isPicked = (filterId: string, option: string) =>
    (selected[filterId] ?? []).includes(option);

  const matchesFilters = (
    product: Product,
    activeSelected: Record<string, string[]>,
    excludeFilterId?: string
  ) =>
    Object.entries(activeSelected).every(([filterId, options]) => {
      if (filterId === excludeFilterId) return true;
      if (options.length === 0) return true;
      const value = product[filterId];
      if (Array.isArray(value)) {
        return value.some((v) => options.includes(v));
      }
      return options.includes(value as string);
    });

  const matchesSearch = (product: Product) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return product.name.toLowerCase().includes(query);
  };

  const filteredProducts =
    catalog?.products.filter(
      (product) => matchesFilters(product, selected) && matchesSearch(product)
    ) ?? [];

  const getCount = (filterId: string, option: string) => {
    if (!catalog) return 0;
    return catalog.products.filter((product) => {
      if (!matchesFilters(product, selected, filterId)) return false;
      if (!matchesSearch(product)) return false;
      const value = product[filterId];
      return Array.isArray(value) ? value.includes(option) : value === option;
    }).length;
  };

  const hasActiveFilters = Object.values(selected).some((options) => options.length > 0);

  return (
    <div className="isolate flow-root overflow-clip bg-black">
      <CategoryPageHeader
        categoryId="concealed-flush-tank"
        title="Concealed Flush Tank"
        subtitle="Choose a flush tank or an actuator to explore our range."
        image={heroImage}
        imageAlt="Wall-hung toilet with a cut-away wall showing the concealed flush tank and frame inside"
        search={search}
        onSearchChange={setSearch}
      />

      <section className="mx-auto mt-14 max-w-page px-6 md:mt-20 lg:px-12">
        <RevealSection>
          <h2 className="text-2xl font-semibold text-white md:text-3xl">Actuator Options</h2>
        </RevealSection>

        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-[2fr_1fr]">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white/60">Color</h3>
            <div className="mt-3 flex flex-wrap gap-3">
              {ACTUATOR_COLORS.map((color) => {
                const active = isPicked("color", color.name);
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => pickActuatorOption("color", color.name)}
                    aria-pressed={active}
                    className={`flex items-center gap-3 rounded-full border py-2 pl-2 pr-5 text-sm font-medium transition-colors ${
                      active
                        ? "border-white bg-white text-black"
                        : "border-white/15 text-white hover:border-white/50"
                    }`}
                  >
                    <span
                      className="h-7 w-7 shrink-0 rounded-full border border-white/30"
                      style={{ background: color.swatch }}
                    />
                    {color.name}
                  </button>
                );
              })}
            </div>
          </div>

          <ShapePicker
            label="Shape"
            shapes={ACTUATOR_SHAPES}
            isPicked={(shape) => isPicked("shape", shape)}
            onPick={(shape) => pickActuatorOption("shape", shape)}
          />
        </div>
      </section>

      <section className="mx-auto my-10 grid max-w-page grid-cols-1 gap-10 px-6 md:my-14 lg:grid-cols-[240px_1fr] lg:px-12">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          {loading && <p className="text-sm text-white/60">Loading filters…</p>}
          {error && <p className="text-sm text-red-400">{error}</p>}
          {catalog && (
            <FilterSidebar
              filters={catalog.filters}
              selected={selected}
              onToggle={toggleOption}
              onClear={() => setSelected({})}
              getCount={getCount}
              resultCount={filteredProducts.length}
              showShapes={false}
            />
          )}
        </aside>

        <div>
          {loading && <p className="text-sm text-white/60">Loading products…</p>}

          {!loading && !error && filteredProducts.length === 0 && (
            <div className="text-sm text-white/60">
              <p>
                {catalog?.products.length
                  ? "No products match the selected filters."
                  : "Concealed flush tanks are coming soon."}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => setSelected({})}
                  className="mt-3 text-white underline underline-offset-4"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          {/* Same card grid as the toilets shop. The photos are cut-outs on
              transparency, so they're contained (not cropped) in the box. */}
          <div className="grid grid-cols-2 gap-6 md:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const colors = product.display?.colors ?? [];
              const productPath = `/products/concealed-flush-tank/categories/${product.id}`;
              const summary = [product.type, product.shape, product.color]
                .filter((value): value is string => typeof value === "string" && value !== "")
                .join(" · ");

              return (
                <div key={product.id} className="relative flex flex-col">
                  <WishlistButton
                    productId={product.id}
                    productName={product.name}
                    className="absolute right-2 top-2 z-10"
                  />
                  <Link to={productPath} className="flex flex-col">
                    <div className="h-44 w-full overflow-hidden sm:h-52">
                      <img
                        src={typeof product.image === "string" ? product.image : concealedFlushTankImage}
                        alt={product.name}
                        className="h-full w-full object-contain p-3 transition-transform duration-300 hover:scale-105"
                      />
                    </div>
                    <h4 className="mt-4 text-base font-medium text-white">{product.name}</h4>
                    {summary && <p className="mt-1 text-sm text-white/60">{summary}</p>}
                  </Link>

                  {colors.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {colors.map((color, index) => (
                        <Link
                          key={`${color.name}-${index}`}
                          to={`${productPath}?color=${encodeURIComponent(color.name)}`}
                          title={color.name}
                          className="h-7 w-7 shrink-0 overflow-hidden rounded-full border border-white/20 transition-colors hover:border-white"
                        >
                          {color.image ? (
                            <img
                              src={color.image}
                              alt={color.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center bg-white/10 text-[8px] text-white/60">
                              {color.name.slice(0, 2)}
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ConcealedFlushTankCategoriesPage;
