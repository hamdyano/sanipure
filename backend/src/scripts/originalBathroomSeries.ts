// The Bathroom Collection series that used to be built into the frontend, with
// their wording taken from the old website's "Series" category
// (sanipure-eg.com, path=97). Only used by importBathroomSeries.ts, which
// copies them into the database; after that they are edited on the dashboard,
// and changing this file does nothing.

export interface OriginalPiece {
  name: string;
  group: "Washbasin" | "Toilet" | "Bidet" | "Set";
  /** Photo, under backend/prisma/bathroom-series. */
  image: string;
  /** In cm. */
  sizes?: string[];
  colors?: (keyof typeof GLAZES)[];
  features?: string[];
  note?: string;
}

export interface OriginalSeries {
  id: string;
  name: string;
  description: string;
  /** Photo, under backend/prisma/bathroom-series. */
  cover: string;
  pieces: OriginalPiece[];
}

/** Swatch colours, the same as GLAZE_COLORS in the frontend. */
export const GLAZES = {
  White: "#ffffff",
  Pergamon: "#e9dfc9",
  Black: "#151515",
} as const;

export const ORIGINAL_SERIES: OriginalSeries[] = [
  {
    id: "kepler",
    name: "Kepler",
    description:
      "Boldness has been the keyword for creating Kepler. An edged yet flowy design blends Kepler well into the space it is placed. Mixing sleek contemporary design elements with our exceptional know-how, we've balanced the reliability of classical sanitaryware with boldness and innovation… our signature.",
    cover: "kepler/cover.jpg",
    pieces: [
      {
        name: "Above-Counter Washbasin",
        group: "Washbasin",
        image: "kepler/above counter washbasin.jpg",
        sizes: ["80 × 49", "70 × 49", "60 × 47", "50 × 47"],
        colors: ["White", "Pergamon", "Black"],
      },
      {
        name: "Furniture Washbasin",
        group: "Washbasin",
        image: "kepler/furniture washbasin.jpg",
        sizes: ["90 × 49"],
      },
      {
        name: "Pedestal Washbasin",
        group: "Washbasin",
        image: "kepler/pedestal washbasin.jpg",
        sizes: ["70 × 49"],
      },
      {
        name: "Half-Pedestal Washbasin",
        group: "Washbasin",
        image: "kepler/half pedestal washbasin.jpg",
        sizes: ["80 × 49", "70 × 49"],
      },
      {
        name: "Close-Coupled Toilet",
        group: "Toilet",
        image: "kepler/close coupled toilet.jpg",
        sizes: ["65 × 40"],
        colors: ["White", "Pergamon"],
        features: ["HydroJet"],
      },
      {
        name: "Wall-Hung Toilet",
        group: "Toilet",
        image: "kepler/wall hung toilet.jpg",
        sizes: ["54 × 40"],
        colors: ["White", "Pergamon", "Black"],
        features: ["HydroJet"],
      },
    ],
  },
  {
    id: "titan",
    name: "Titan",
    description:
      "Focusing on intelligent design that merges practicality and the spirit of the age through its loose yet ergonomic lines, Titan stands tall and steady wherever it is placed.",
    cover: "titan/cover.jpg",
    pieces: [
      {
        name: "Above-Counter Washbasin",
        group: "Washbasin",
        image: "titan/above counter washbasin.jpg",
        sizes: ["80 × 40", "60 × 40"],
        colors: ["White", "Black"],
      },
      {
        name: "Round Above-Counter Washbasin",
        group: "Washbasin",
        image: "titan/round above counter washbasin.jpg",
        sizes: ["Ø 48"],
        colors: ["White", "Black"],
      },
      {
        name: "Furniture Washbasin",
        group: "Washbasin",
        image: "titan/furniture washbasin.jpg",
        sizes: ["105 × 55", "85 × 55"],
        colors: ["White", "Pergamon"],
      },
      {
        name: "Pedestal Washbasin",
        group: "Washbasin",
        image: "titan/pedestal washbasin.jpg",
        sizes: ["80 × 50", "70 × 50"],
      },
      {
        name: "Half-Pedestal Washbasin",
        group: "Washbasin",
        image: "titan/half pedestal washbasin.jpg",
        sizes: ["80 × 50", "70 × 50"],
      },
      {
        name: "Close-Coupled Toilet",
        group: "Toilet",
        image: "titan/close coupled toilet.jpg",
        sizes: ["65 × 40"],
        colors: ["White", "Pergamon"],
        features: ["HydroJet"],
      },
      {
        name: "Wall-Hung Toilet",
        group: "Toilet",
        image: "titan/wall hung toilet.jpg",
        sizes: ["54 × 40"],
        colors: ["White", "Pergamon", "Black"],
        features: ["HydroJet"],
      },
    ],
  },
  {
    id: "magnus",
    name: "Magnus",
    description:
      "Smart sanitaryware with modern features. Magnus brings advanced HydroJet technology for water saving, soft-close seats and a rimless design for easier cleaning, combining comfort and elegance. Also available in a striking matte-black finish.",
    cover: "magnus/wall hung toilet.jpg",
    pieces: [
      {
        name: "Floor-Standing Washbasin",
        group: "Washbasin",
        image: "magnus/floor standing washbasin.jpg",
        sizes: ["60"],
      },
      {
        name: "Wall-Mounted Washbasin",
        group: "Washbasin",
        image: "magnus/wall mounted washbasin.jpg",
        sizes: ["60"],
      },
      {
        name: "Floor-Standing Toilet with Tank",
        group: "Toilet",
        image: "magnus/floor standing toilet.jpg",
        sizes: ["65 × 36"],
        colors: ["White", "Pergamon"],
        features: ["HydroJet", "Rimless", "Soft Close"],
      },
      {
        name: "Wall-Hung Toilet",
        group: "Toilet",
        image: "magnus/wall hung toilet.jpg",
        sizes: ["54 × 40"],
        features: ["HydroJet", "Rimless", "Soft Close"],
      },
      {
        name: "Wall-Hung Bidet",
        group: "Bidet",
        image: "magnus/wall hung bidet.jpg",
        sizes: ["54 × 36"],
        colors: ["White", "Pergamon"],
      },
      {
        name: "Magnus Black",
        group: "Set",
        image: "magnus/black collection.jpg",
        colors: ["Black"],
        note: "The Magnus collection in a matte-black finish.",
      },
    ],
  },
  {
    id: "vega",
    name: "Vega",
    description:
      "Vega has everything you need to create the perfect sanctuary in your home, with options ranging from toilets and washbasins to bidets and complete bathroom sets. Every piece is designed with durability and quality in mind, so you can trust Vega to help you create the perfect bathroom.",
    cover: "vega/calacatta set.jpg",
    pieces: [
      {
        name: "Above-Counter Washbasin",
        group: "Washbasin",
        image: "vega/above counter washbasin.jpg",
        colors: ["White", "Pergamon"],
      },
      {
        name: "Pedestal Washbasin",
        group: "Washbasin",
        image: "vega/pedestal washbasin.jpg",
      },
      {
        name: "Half-Pedestal Washbasin",
        group: "Washbasin",
        image: "vega/half pedestal washbasin.jpg",
      },
      {
        name: "Close-Coupled Toilet & Bidet",
        group: "Toilet",
        image: "vega/toilet and bidet.jpg",
        colors: ["White", "Pergamon"],
      },
      {
        name: "Wall-Hung Bidet",
        group: "Bidet",
        image: "vega/wall hung bidet.jpg",
        colors: ["White", "Pergamon"],
      },
      {
        name: "Calacatta Bathroom Set",
        group: "Set",
        image: "vega/calacatta set.jpg",
        note: "The bold veins of natural marble, paired with minimalist modern lines.",
      },
      {
        name: "Matte Platinum Bathroom Set",
        group: "Set",
        image: "vega/matte platinum set.jpg",
        note: "A smooth, refined matte texture that sits quietly in modern interiors.",
      },
      {
        name: "Platinum Bathroom Set",
        group: "Set",
        image: "vega/platinum set.jpg",
        note: "A high-gloss finish that brings brilliance to every detail.",
      },
    ],
  },
  {
    id: "libra",
    name: "Libra",
    description:
      "Inspired by the harmony and elegance of the Libra sign, Libra brings balance to your bathroom design. With its sleek contours and perfectly symmetrical structure, it is a testament to both functionality and aesthetics.",
    cover: "libra/cover.jpg",
    pieces: [
      {
        name: "Toilet & Pedestal Washbasin",
        group: "Set",
        image: "libra/cover.jpg",
        colors: ["White", "Pergamon"],
        note: "Floor-standing toilet with a matching pedestal washbasin.",
      },
    ],
  },
  {
    id: "rosetta",
    name: "Rosetta",
    description:
      "Asserting a superior standard, our Rosetta series is intricate yet subtle. With its unassuming air of simplicity, Rosetta is an instant classic. The standard being set is not exclusive to its design; its durability plays a vital role in establishing it as a timeless selection.",
    cover: "rosetta/pedestal washbasin.jpg",
    pieces: [
      {
        name: "Pedestal Washbasin",
        group: "Washbasin",
        image: "rosetta/pedestal washbasin.jpg",
        sizes: ["60 × 48", "55 × 44"],
      },
      {
        name: "Half-Pedestal Washbasin",
        group: "Washbasin",
        image: "rosetta/half pedestal washbasin.jpg",
        sizes: ["45 × 36.5"],
      },
      {
        name: "Close-Coupled Toilet",
        group: "Toilet",
        image: "rosetta/close coupled toilet.jpg",
        sizes: ["61 × 36"],
        colors: ["White", "Pergamon"],
        features: ["HydroJet"],
      },
      {
        name: "Wall-Hung Toilet",
        group: "Toilet",
        image: "rosetta/wall hung toilet.jpg",
        colors: ["White", "Pergamon"],
      },
      {
        name: "Back-to-Wall Toilet",
        group: "Toilet",
        image: "rosetta/back to wall toilet.jpg",
        colors: ["White", "Pergamon"],
      },
      {
        name: "Combi Toilet",
        group: "Toilet",
        image: "rosetta/combi toilet.jpg",
      },
    ],
  },
  {
    id: "flora",
    name: "Flora",
    description:
      "Flora was designed to meet your basic needs consistently with its durable and long-lasting quality. Let Flora's timeless and effortless style shine through in your bathroom.",
    cover: "flora/cover.jpg",
    pieces: [
      {
        name: "Pedestal Washbasin",
        group: "Washbasin",
        image: "flora/cover.jpg",
        sizes: ["60"],
        colors: ["White", "Pergamon"],
      },
      {
        name: "Close-Coupled Toilet",
        group: "Toilet",
        image: "flora/close coupled toilet.jpg",
        colors: ["White", "Pergamon"],
      },
    ],
  },
];
