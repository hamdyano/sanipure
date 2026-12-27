import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion, useInView } from "motion/react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useSlideAutoplay } from "../hooks/useSlideAutoplay";
import slide1 from "../assets/design partition photos/slide 1 web.jpg";
import slide2 from "../assets/design partition photos/slide 2 web.jpg";
import slide3 from "../assets/design partition photos/slide 3 web.jpg";
import slide4 from "../assets/design partition photos/slide 4 web.jpg";
import slide5 from "../assets/design partition photos/slide 5 web.jpg";

interface DesignItem {
  id: string;
  /** The title's two lines. */
  title: [string, string];
  text: string;
  image: string;
}

const designs: DesignItem[] = [
  {
    id: "spaces",
    title: ["Shaping", "Better Spaces"],
    text: "Designed for different lifestyles",
    image: slide1,
  },
  {
    id: "elegance",
    title: ["Elegance in", "Every Detail"],
    text: "Thoughtful design. Refined aesthetics.",
    image: slide2,
  },
  {
    id: "comfort",
    title: ["Redefining", "Everyday Comfort"],
    text: "Bringing comfort and elegance together.",
    image: slide3,
  },
  {
    id: "engineered",
    title: ["Engineered for", "Everyday Living"],
    text: "Thoughtful solutions for everyday needs.",
    image: slide4,
  },
  {
    id: "complete",
    title: ["One Brand.", "Complete Solutions."],
    text: "From washbasins and toilets to bathtubs and beyond.",
    image: slide5,
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;

const NewDesignSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef);
  const prefersReducedMotion = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);

  const design = designs[index];
  // Alternate the title between the right and left side, like the reference.
  const alignRight = index % 2 === 0;

  const advance = useCallback(() => setIndex((current) => (current + 1) % designs.length), []);
  // Only advance while the section is on screen; it changes quickly once it appears.
  const markStarted = useSlideAutoplay({
    running: inView && !prefersReducedMotion,
    slideKey: index,
    advance,
  });

  // A manual pick gets a full slide before autoplay moves on.
  const goTo = (next: number) => {
    markStarted();
    setIndex(next);
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        aria-roledescription="carousel"
        aria-labelledby="design-heading"
        className="relative mb-20 h-screen min-h-[37.5rem] w-full overflow-hidden bg-black md:mb-28"
      >
        {/* Background: crossfades through a blur into the next design. */}
        <AnimatePresence initial={false}>
          <motion.div
            key={design.id}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.12, filter: "blur(16px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 1.04, filter: "blur(10px)" }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <img
              src={design.image}
              alt=""
              className="h-full w-full animate-[design-zoom_5s_ease-out_forwards] object-cover motion-reduce:animate-none"
            />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-black/50" />

        {/* Title: the old one zooms out past the viewer, the new one sharpens in. */}
        <div className="absolute inset-x-0 top-0 bottom-36 flex items-center px-6 md:bottom-32 md:px-16 lg:px-24">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={design.id}
              className={`flex w-full ${alignRight ? "md:justify-end" : ""}`}
              initial={{ opacity: 0, scale: 1.15, filter: "blur(12px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              // Ease-in so the oversized letters stay visible before fading.
              exit={{
                opacity: 0,
                scale: 2.4,
                filter: "blur(4px)",
                transition: { duration: 0.45, ease: [0.55, 0, 1, 0.45] },
              }}
              transition={{ duration: 0.6, ease: EASE }}
              style={{ transformOrigin: alignRight ? "75% 50%" : "25% 50%" }}
            >
              <div>
                <h2
                  id="design-heading"
                  className="font-brand text-sm uppercase tracking-[0.2em] text-copper md:text-base"
                >
                  Design
                </h2>
                <h3 className="mt-3 font-brand text-[clamp(2.125rem,7vw,6.5rem)] font-medium uppercase leading-[1] text-white">
                  <span className="block">{design.title[0]}</span>
                  <span className="block">{design.title[1]}</span>
                </h3>
                <p className="mt-5 max-w-xl font-brand text-lg leading-snug text-white/90 md:mt-6 md:text-2xl">
                  {design.text}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom band */}
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-6 border-t border-white/5 bg-black/40 px-6 py-6 backdrop-blur-[2px] md:px-16 md:py-8 lg:px-24">
          <Link
            to="/products"
            className="font-brand text-sm font-medium uppercase tracking-wide text-white underline-offset-4 hover:underline"
          >
            Explore products
          </Link>

          <div className="flex shrink-0 items-center gap-6">
            <div className="hidden items-center gap-4 sm:flex">
              {designs.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Show slide ${i + 1}: ${item.title.join(" ")}`}
                  aria-current={i === index}
                  className={`border-b pb-1 font-brand text-sm transition-colors ${
                    i === index
                      ? "border-copper text-white"
                      : "border-transparent text-white/40 hover:text-white/80"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => goTo((index + 1) % designs.length)}
              aria-label="Next design"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-copper text-black transition-transform hover:scale-105 md:h-14 md:w-14"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-5 w-5">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
      </section>
    </MotionConfig>
  );
};

export default NewDesignSection;
