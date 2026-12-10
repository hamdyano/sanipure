import productCatalogCover from "../assets/catalogs/sanipure-product-catalog-2026.jpg";
import collectionsCover from "../assets/catalogs/sanipure-bathroom-collections.jpg";
import toiletsCover from "../assets/catalogs/sanipure-toilets.jpg";
import washbasinsCover from "../assets/catalogs/sanipure-washbasins.jpg";
import bathtubsCover from "../assets/catalogs/sanipure-bathtubs.jpg";

// The catalogs on the Resources > Catalogs page (/resources/catalogs).
//
// Each PDF lives in frontend/public/catalogs/, so it's served as-is at
// /catalogs/<file> and opens or downloads under its own name. To add or
// replace one: put the PDF there, a cover image in assets/catalogs/, and
// update the entry below (its size in bytes is shown next to "PDF").
//
// The five below are placeholders made from our own photos, until the real
// catalogs are added.

export interface Catalog {
  id: string;
  title: string;
  /** Published or last updated, "YYYY-MM-DD"; the page sorts by it. */
  date: string;
  /** Under public/, e.g. "/catalogs/sanipure-toilets.pdf". */
  file: string;
  /** File size in bytes. */
  size: number;
  cover: string;
  /** The giant faint word across the top of its card, as in the design. */
  word: string;
}

export const CATALOGS: Catalog[] = [
  {
    id: "product-catalog-2026",
    title: "Sanipure Product Catalog 2026",
    date: "2026-12-10",
    file: "/catalogs/sanipure-product-catalog-2026.pdf",
    size: 490676,
    cover: productCatalogCover,
    word: "Sanipure",
  },
  {
    id: "bathroom-collections",
    title: "Bathroom Collections - Complete Series",
    date: "2026-12-10",
    file: "/catalogs/sanipure-bathroom-collections.pdf",
    size: 126471,
    cover: collectionsCover,
    word: "Collections",
  },
  {
    id: "toilets",
    title: "Toilets Catalog",
    date: "2026-12-10",
    file: "/catalogs/sanipure-toilets.pdf",
    size: 130977,
    cover: toiletsCover,
    word: "Toilets",
  },
  {
    id: "washbasins",
    title: "Washbasins Catalog",
    date: "2026-12-10",
    file: "/catalogs/sanipure-washbasins.pdf",
    size: 132457,
    cover: washbasinsCover,
    word: "Washbasins",
  },
  {
    id: "bathtubs",
    title: "Bathtubs & Shower Trays Catalog",
    date: "2026-12-10",
    file: "/catalogs/sanipure-bathtubs.pdf",
    size: 153684,
    cover: bathtubsCover,
    word: "Bathtubs",
  },
];
