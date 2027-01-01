import { toSizeEntries, type Product } from "../api/clientApi";

// Codes match however they're typed: "SP-100", "sp 100" and "SP100" are equal.
const normalizeCode = (value: string | undefined) =>
  (value ?? "").toLowerCase().replace(/[\s\-_./]+/g, "");

const normalizeCodes = (values: (string | undefined)[]) =>
  values.map(normalizeCode).filter(Boolean);

// Every colour and/or size code that can follow the product code.
const codeEndings = (colorCodes: string[], sizeCodes: string[]) => [
  ...colorCodes,
  ...sizeCodes,
  ...colorCodes.flatMap((color) => sizeCodes.flatMap((size) => [color + size, size + color])),
];

/** Whether the search is exactly this product's code, with or without a colour/size code. */
export const isExactProductCode = (product: Product, search: string): boolean => {
  const codeQuery = normalizeCode(search);
  const productCode = normalizeCode(product.display?.productCode);
  if (!productCode || !codeQuery.startsWith(productCode)) return false;
  const rest = codeQuery.slice(productCode.length);
  if (!rest) return true;
  return codeEndings(
    normalizeCodes((product.display?.colors ?? []).map((color) => color.code)),
    normalizeCodes(toSizeEntries(product.display?.sizes).map((size) => size.code)),
  ).includes(rest);
};

/**
 * Whether a product matches the shop search box: by its name, or by any code
 * in its "For Display" section (the product's own, a colour's, a size's or a
 * required item's). The product code can also be followed by a colour and/or
 * size code, e.g. "041960" in colour "09" is found by "04196009".
 */
export const matchesProductSearch = (product: Product, search: string): boolean => {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  if (product.name.toLowerCase().includes(query)) return true;

  const codeQuery = normalizeCode(query);
  const { display } = product;
  if (!codeQuery || !display) return false;

  const productCode = normalizeCode(display.productCode);
  const colorCodes = normalizeCodes((display.colors ?? []).map((color) => color.code));
  const sizeCodes = normalizeCodes(toSizeEntries(display.sizes).map((size) => size.code));
  const itemCodes = normalizeCodes((display.requiredItems ?? []).map((item) => item.productCode));

  const codes = [productCode, ...colorCodes, ...sizeCodes, ...itemCodes];
  if (codes.some((code) => code.includes(codeQuery))) return true;

  // Joined codes must be typed from the start, so that digits which only
  // happen to meet where two codes join don't match.
  if (!productCode || !codeQuery.startsWith(productCode)) return false;
  const rest = codeQuery.slice(productCode.length);
  return codeEndings(colorCodes, sizeCodes).some((ending) => ending.startsWith(rest));
};
