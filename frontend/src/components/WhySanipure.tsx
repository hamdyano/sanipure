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
      <div className="mx-auto max-w-page px-5 pb-16 pt-16 text-center md:px-10 md:pb-24 md:pt-28">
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

      <div className="relative overflow-x-clip pb-20 md:overflow-visible md:pb-32">
        {/* The middle photo stands taller than the two beside it; items-center
            keeps the three lined up on their middles. The photos keep their
            shape at every screen size (4:5 beside, 2:3 in the middle).
            Phones: three across would leave each photo tiny, so the row is
            made wider than the screen and centred. The middle photo is 56% of
            the screen wide and the side photos run off the screen's edges
            (overflow-x-clip cuts them there).
            Tablets and up: the row fits the site's width as usual. */}
        <div className="relative left-1/2 z-10 grid w-[calc(168vw+1.5rem)] -translate-x-1/2 grid-cols-3 items-center gap-3 md:left-0 md:mx-auto md:w-auto md:max-w-page md:translate-x-0 md:gap-6 md:px-6">
          {images.map((image, index) => (
            <DirectionalReveal key={image.alt} direction="up" delay={index * 0.1}>
              <div className="relative cursor-pointer transition-transform duration-500 ease-out hover:z-20 hover:scale-105">
                <img
                  src={image.src}
                  alt={image.alt}
                  className={`w-full rounded-2xl object-cover shadow-2xl ${
                    index === 1 ? "aspect-[2/3]" : "aspect-[4/5]"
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
