import { Link } from "react-router-dom";
import DirectionalReveal from "./shared/DirectionalReveal";
import toiletImage from "../assets/why sani photos/1.PNG";
import bathtubImage from "../assets/why sani photos/2.PNG";
import bathroomImage from "../assets/why sani photos/3.PNG";

const images = [
  { src: toiletImage, alt: "Sanipure toilet and bidet suite" },
  { src: bathtubImage, alt: "Sanipure freestanding bathtub" },
  { src: bathroomImage, alt: "Sanipure full bathroom collection" },
];

const WhySanipure = () => {
  return (
    // No background of its own: the page is black, and an opaque background
    // here would cut off the hero video fading out above it.
    <section>
      {/* Each part rises in after the one before, like the photos below, and
          plays again whenever it scrolls back into view. */}
      <div className="mx-auto max-w-7xl px-5 pb-16 pt-16 text-center md:px-10 md:pb-24 md:pt-28">
        <DirectionalReveal direction="up">
          <h2 className="font-brand text-5xl font-bold uppercase text-white md:text-7xl">
            Why Sanipure?
          </h2>
          <span className="mx-auto mt-6 block h-px w-20 bg-white/50 md:mt-8 md:w-24" aria-hidden />
        </DirectionalReveal>
        <DirectionalReveal direction="up" delay={0.1}>
          <p className="mt-6 font-brand text-2xl font-semibold text-white/90 md:mt-8 md:text-4xl">
            The best choice for homeowners and professionals
          </p>
        </DirectionalReveal>
        <DirectionalReveal direction="up" delay={0.2}>
          <p className="mx-auto mt-6 max-w-5xl text-base leading-relaxed text-white/65 md:mt-8 md:text-xl md:leading-relaxed">
            Advanced manufacturing, contemporary design and premium materials,
            made to first-grade quality standards and sustainable practices for
            bathrooms trusted across homes, hospitality and commercial projects.
          </p>
        </DirectionalReveal>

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
            keeps the three lined up on their middles. On phones the row is
            narrowed and the heights cut by the same amount, so the photos
            come out smaller with the same proportions. */}
        <div className="relative z-10 mx-auto grid max-w-[17rem] grid-cols-3 items-center gap-3 px-6 md:max-w-7xl md:gap-8 md:px-10">
          {images.map((image, index) => (
            <DirectionalReveal key={image.alt} direction="up" delay={index * 0.1}>
              <div className="relative cursor-pointer transition-transform duration-500 ease-out hover:z-20 hover:scale-105">
                <img
                  src={image.src}
                  alt={image.alt}
                  className={`w-full rounded-2xl object-cover shadow-2xl ${
                    index === 1
                      ? "h-[18rem] md:h-[640px]"
                      : "h-56 md:h-[520px]"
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
