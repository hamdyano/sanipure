import type { Product } from "../api/clientApi";
import { isExactProductCode, matchesProductSearch } from "./productSearch";

// What the home page's search finds: categories ("toilets") and products, by
// name, code, or what they are ("wall hung", "kepler toilet").

export interface SearchCategory {
  id: string;
  name: string;
}

export interface SearchProduct {
  category: SearchCategory;
  product: Product;
}

// Other words visitors use for a category, besides its name. Singular and
// lower case, as normalize() makes them.
const CATEGORY_WORDS: Record<string, string[]> = {
  toilets: ["toilet", "wc", "water closet"],
  washbasins: ["washbasin", "wash basin", "basin", "sink"],
  bathtubs: ["bathtub", "bath tub", "tub"],
  accessories: ["accessory", "accessorie", "furniture"],
  "public-bathrooms": ["public bathroom", "urinal"],
  "bathroom-collection": ["bathroom collection", "collection"],
  "concealed-flush-tank": ["concealed tank", "concealed cistern"],
};

const MIN_PRODUCT_QUERY = 2;
// Shorter than this, Enter doesn't guess the category from its first letters.
const MIN_CATEGORY_PREFIX = 3;

// "  Toilets " and "toilet" are the same search.
const normalize = (text: string) =>
  text.trim().toLowerCase().replace(/\s+/g, " ").replace(/s$/, "");

const categoryWords = (category: SearchCategory) => [
  normalize(category.name),
  ...(CATEGORY_WORDS[category.id] ?? []),
];

const isExactCategory = (category: SearchCategory, query: string) =>
  categoryWords(category).includes(normalize(query));

const asText = (value: Product[string]): string =>
  typeof value === "string" ? value : Array.isArray(value) ? value.join(" ") : "";

const isExactProduct = ({ product }: SearchProduct, query: string) =>
  product.name.trim().toLowerCase() === query.trim().toLowerCase() ||
  isExactProductCode(product, query);

// Lower is better; null is no match.
const rankProduct = (entry: SearchProduct, query: string): number | null => {
  const { product, category } = entry;
  const text = query.trim().toLowerCase();
  if (isExactProduct(entry, query)) return 0;
  if (product.name.toLowerCase().startsWith(text)) return 1;
  if (matchesProductSearch(product, query)) return 2;

  // Every word typed is somewhere in the product's name, category or options.
  const about = [
    product.name,
    category.name,
    ...[product.type, product.series, product.shape, product.color, product.material].map(asText),
  ]
    .join(" ")
    .toLowerCase();
  return text.split(/\s+/).every((word) => about.includes(word)) ? 3 : null;
};

/** The categories and products to list for a search, best matches first. */
export const searchSite = <C extends SearchCategory>(
  query: string,
  categories: C[],
  products: SearchProduct[],
): { categories: C[]; products: SearchProduct[] } => {
  const text = normalize(query);
  if (!text) return { categories: [], products: [] };

  return {
    categories: categories
      .filter((category) => categoryWords(category).some((words) => ` ${words}`.includes(` ${text}`)))
      .sort((a, b) => Number(isExactCategory(b, query)) - Number(isExactCategory(a, query))),
    products:
      query.trim().length < MIN_PRODUCT_QUERY
        ? []
        : products
            .map((entry) => ({ entry, rank: rankProduct(entry, query) }))
            .filter((match): match is { entry: SearchProduct; rank: number } => match.rank !== null)
            .sort((a, b) => a.rank - b.rank)
            .map(({ entry }) => entry),
  };
};

/** The category a search names outright ("toilets", "sink"), if it does. */
export const findExactCategory = <C extends SearchCategory>(query: string, categories: C[]) =>
  categories.find((category) => isExactCategory(category, query)) ?? null;

/**
 * Where pressing Enter goes: the category or the one product the search
 * names, or the only thing it found. null when several fit, so the visitor
 * picks from the list.
 */
export const bestMatch = <C extends SearchCategory>(
  query: string,
  found: { categories: C[]; products: SearchProduct[] },
): { category: C } | { product: SearchProduct } | null => {
  const category = findExactCategory(query, found.categories);
  if (category) return { category };

  const exact = found.products.filter((entry) => isExactProduct(entry, query));
  if (exact.length === 1) return { product: exact[0] };
  if (exact.length > 1) return null;

  if (found.categories.length === 1 && normalize(query).length >= MIN_CATEGORY_PREFIX) {
    return { category: found.categories[0] };
  }
  if (found.categories.length === 0 && found.products.length === 1) {
    return { product: found.products[0] };
  }
  return null;
};
