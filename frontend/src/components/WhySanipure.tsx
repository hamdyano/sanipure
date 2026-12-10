import { Link } from "react-router-dom";
import CountUp from "./shared/CountUp";
import DirectionalReveal from "./shared/DirectionalReveal";
import toiletImage from "../assets/why sani photos/1.PNG";
import bathtubImage from "../assets/why sani photos/2.PNG";
import bathroomImage from "../assets/why sani photos/3.PNG";

const images = [
  { src: toiletImage, alt: "Sanipure toilet and bidet suite" },
  { src: bathtubImage, alt: "Sanipure freestanding bathtub" },
  { src: bathroomImage, alt: "Sanipure full bathroom collection" },
];

// The facts from the brand copy, shown as figures under the intro. The ones
// with `count` count up to their number as they come into view.
const highlights: {
  value: string;
  count?: { to: number; decimals?: number; suffix?: string };
  title: string;
  detail: string;
}[] = [
  {
    value: "70%",
    count: { to: 70, suffix: "%" },
    title: "Rimless Technology",
    detail: "Better hygiene, and up to 70% easier cleaning.",
  },
  {
    value: "4.5 L",
    count: { to: 4.5, decimals: 1, suffix: " L" },
    title: "HydroJet Flush",
    detail: "Powerful performance with only 4.5 liters per flush.",
  },
  {
    value: "14",
    count: { to: 14 },
    title: "International Markets",
    detail: "Trusted in Egypt and 14 markets around the world.",
  },
  {
    value: "Lifetime",
    title: "Guarantee",
    detail: "Covered against manufacturing defects for life.",
  },
];

const WhySanipure = () => {
  return (
    // No background of its own: the page is black, and an opaque background
    // here would cut off the hero video fading out above it.
    <section>
      {/* Each part rises in after the one before, like the photos below, and
          plays again whenever it scrolls back into view. */}
      <div className="mx-auto max-w-5xl px-6 pb-16 pt-16 text-center md:pb-20 md:pt-24">
        <DirectionalReveal direction="up">
          <h2 className="font-brand text-4xl font-bold uppercase text-white md:text-5xl">
            Why Sanipure?
          </h2>
          <span className="mx-auto mt-5 block h-px w-16 bg-white/50" aria-hidden />
        </DirectionalReveal>
        <DirectionalReveal direction="up" delay={0.1}>
          <p className="mt-5 font-brand text-lg font-semibold text-white/90 md:text-xl">
            The best choice for homeowners and professionals
          </p>
        </DirectionalReveal>
        <DirectionalReveal direction="up" delay={0.2}>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-white/65 md:text-base">
            Advanced manufacturing, contemporary design and premium materials,
            made to first-grade quality standards and sustainable practices for
            bathrooms trusted across homes, hospitality and commercial projects.
          </p>
        </DirectionalReveal>

        {/* The key facts, one per column, split by thin rules. */}
        <dl className="mt-12 grid grid-cols-2 gap-y-10 border-y border-white/10 py-10 md:grid-cols-4 md:divide-x md:divide-white/10">
          {highlights.map((item, index) => (
            <DirectionalReveal
              key={item.title}
              direction="up"
              delay={0.1 + index * 0.12}
              className="flex flex-col items-center px-4"
            >
              <dt className="order-2 mt-3 font-brand text-sm font-bold uppercase tracking-wide text-white">
                {item.title}
              </dt>
              <dd className="order-1 font-brand text-4xl font-bold text-white md:text-5xl">
                {item.count ? <CountUp {...item.count} /> : item.value}
              </dd>
              <dd className="order-3 mt-1.5 max-w-[14rem] text-xs leading-relaxed text-white/55 md:text-sm">
                {item.detail}
              </dd>
            </DirectionalReveal>
          ))}
        </dl>

        <DirectionalReveal direction="up" delay={0.15}>
          <Link
            to="/products"
            className="mt-12 inline-block rounded-full border border-white px-10 py-3 font-brand text-sm font-semibold uppercase tracking-wider text-white transition-colors hover:bg-white hover:text-black"
          >
            Learn More
          </Link>
        </DirectionalReveal>
      </div>

      <div className="relative pb-20 md:pb-32">
        {/* The middle photo stands taller than the two beside it; items-center
            keeps the three lined up on their middles. */}
        <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-3 items-center gap-4 px-6 md:gap-8 md:px-10">
          {images.map((image, index) => (
            <DirectionalReveal key={image.alt} direction="up" delay={index * 0.1}>
              <div className="relative cursor-pointer transition-transform duration-500 ease-out hover:z-20 hover:scale-105">
                <img
                  src={image.src}
                  alt={image.alt}
                  className={`w-full rounded-2xl object-cover shadow-2xl ${
                    index === 1
                      ? "h-[26rem] md:h-[640px]"
                      : "h-80 md:h-[520px]"
                  }`}
                />
              </div>
            </DirectionalReveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default WhySanipure;
