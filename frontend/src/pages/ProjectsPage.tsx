import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import RevealSection from "../components/shared/RevealSection";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useSlideAutoplay } from "../hooks/useSlideAutoplay";
import project1 from "../assets/projects photos/project 1.JPG";
import project2 from "../assets/projects photos/project 2.JPG";
import project3 from "../assets/projects photos/project 3.JPG";
import project4 from "../assets/projects photos/project 4.JPG";
// Stand-ins for the second and third slide of each project, from Sanipure's
// own product photography. Replace them with photos taken at each project
// when those are available (see the PLACEHOLDER notes below).
import doubleVanities from "../assets/furniture photos/double-vanities.jpg";
import vanityUnits from "../assets/furniture photos/vanity-units.jpg";
import fijiBathtub from "../assets/bathtubs shop photos/Fiji.jpg";
import bathtubScene from "../assets/projects photos/bathtub scene.png";
import bathroomScene from "../assets/projects photos/bathroom scene.png";
import toiletScene from "../assets/projects photos/toilet scene.png";
import publicWashroom from "../assets/public bathrooms shop photos/hero section.jpg";
import urinalScene from "../assets/Public Bathroom images/Taurus Mood.png";
import marbleVanity from "../assets/accessories and furniture shop photos/hero section.jpg";
import litVanity from "../assets/washbasins shop photos/hero section.jpg";
import wallHungSuite from "../assets/bathroom collection photos/hero section.jpg";

interface Slide {
  image: string;
  title: string;
  text: string;
}

interface Project {
  name: string;
  /** Three slides; the first photo is also the category tile's photo. */
  slides: Slide[];
}

// Projects grouped by category. The tiles across the page are the
// categories; picking one shows all of its projects underneath, each as a
// slider. To add a project, put it in its category's list.
const categories: { name: string; projects: Project[] }[] = [
  {
    name: "Residential",
    projects: [
      {
        name: "Al Jazi JW Marriott Residence",
        slides: [
          {
            image: project4,
            title: "Where Every Detail Matters",
            text: "A residential destination where every detail matters. Sanipure brings its sanitaryware to Al Jazi JW Marriott Residence, adding a balance of modern design, comfort, and dependable quality to the spaces.",
          },
          // PLACEHOLDER: replace with a photo from Al Jazi JW Marriott Residence.
          {
            image: doubleVanities,
            title: "Made for Everyday Living",
            text: "Washbasins and vanity units sized for real homes, with generous storage and finishes that stay beautiful through years of daily use.",
          },
          // PLACEHOLDER: replace with a photo from Al Jazi JW Marriott Residence.
          {
            image: vanityUnits,
            title: "Comfort at Home",
            text: "From the master bathroom to the guest washroom, every space is fitted with the same first-grade quality and contemporary design.",
          },
        ],
      },
    ],
  },
  {
    name: "Hotels",
    projects: [
      {
        name: "Rixos Magawish",
        slides: [
          {
            image: project2,
            title: "Luxury, Fitted Throughout",
            text: "Bringing together quality & thoughtful design, Sanipure complements the luxurious experience of Rixos Magawish with a lasting performance across its spaces.",
          },
          // PLACEHOLDER: replace with a photo from Rixos Magawish.
          {
            image: fijiBathtub,
            title: "A Retreat in Every Suite",
            text: "Freestanding bathtubs that turn a guest bathroom into a place to unwind, designed to impress on the first stay and every one after.",
          },
          // PLACEHOLDER: replace with a photo from Rixos Magawish.
          {
            image: bathtubScene,
            title: "Built for Hospitality",
            text: "Sanitaryware made to keep its finish and performance under the constant use of a busy resort, room after room.",
          },
        ],
      },
    ],
  },
  {
    name: "Coastal",
    projects: [
      {
        name: "Playa North Coast",
        slides: [
          {
            image: project1,
            title: "Refined by the Sea",
            text: "Sanipure brings refined design and everyday functionality to Playa North Coast, complementing its spaces with thoughtfully designed products made to leave a lasting impression.",
          },
          // PLACEHOLDER: replace with a photo from Playa North Coast.
          {
            image: bathroomScene,
            title: "Light and Open Spaces",
            text: "Clean lines and bright finishes that suit open, sunlit coastal homes and holiday residences.",
          },
          // PLACEHOLDER: replace with a photo from Playa North Coast.
          {
            image: toiletScene,
            title: "Easy to Keep Fresh",
            text: "Rimless toilets that are easier to clean, ideal for summer homes that see many guests through the season.",
          },
        ],
      },
    ],
  },
  {
    name: "Government",
    projects: [
      {
        name: "Arkan 205",
        slides: [
          {
            image: project3,
            title: "Practical, Lasting Design",
            text: "Sanipure supplied the bathroom solutions for Arkan Palm 205, combining practical design, lasting quality, and everyday comfort to suit the needs of modern living.",
          },
          // PLACEHOLDER: replace with a photo from Arkan 205.
          {
            image: publicWashroom,
            title: "Made for High Traffic",
            text: "Public washroom solutions built to stay clean, durable and dependable in spaces used by many people every day.",
          },
          // PLACEHOLDER: replace with a photo from Arkan 205.
          {
            image: urinalScene,
            title: "Hygiene in Public Spaces",
            text: "Urinals and separators that keep shared washrooms orderly, hygienic and easy to maintain.",
          },
        ],
      },
    ],
  },
  {
    // No single project yet: a showcase of the other kinds of spaces
    // Sanipure fits. When there are real projects for this category, add
    // them here (each with its own photos) in place of, or after, this one.
    name: "Others",
    projects: [
      {
        name: "More Spaces",
        slides: [
          {
            image: marbleVanity,
            title: "Commercial & Hospitality",
            text: "Restaurants, cafés, offices and showrooms: Sanipure washbasins and vanities bring a premium finish to the spaces your guests and clients see.",
          },
          {
            image: litVanity,
            title: "Designed Around the Space",
            text: "Countertop basins, wall-hung units and furniture in many sizes and finishes, so every layout, large or compact, gets a complete solution.",
          },
          {
            image: wallHungSuite,
            title: "Healthcare, Education & More",
            text: "Wall-hung toilets and bidets that are easy to clean and quick to maintain, suited to clinics, schools and any space where hygiene comes first.",
          },
        ],
      },
    ],
  },
];

const EASE = [0.22, 1, 0.36, 1] as const;
const pad = (n: number) => String(n).padStart(2, "0");

/** One project's slides: they turn on their own while on screen, and can be
 *  moved with the arrows or dots. */
const ProjectSlider = ({ category, project }: { category: string; project: Project }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const prefersReducedMotion = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const slides = project.slides;
  const slide = slides[index];

  const advance = useCallback(() => setIndex((i) => (i + 1) % slides.length), [slides.length]);
  const markStarted = useSlideAutoplay({
    running: inView && !prefersReducedMotion,
    slideKey: index,
    advance,
    intervalMs: 4500,
    firstMs: 4500,
  });
  const goTo = (i: number) => {
    markStarted();
    setIndex((i + slides.length) % slides.length);
  };

  return (
    <div ref={ref} aria-roledescription="carousel" aria-label={project.name}>
      {/* As tall as the screen under the header, but never taller than a
          3:2 photo at this width, so the pictures show nearly whole. */}
      <div className="relative h-[26.25rem] w-full overflow-hidden sm:h-[min(calc(100svh-4.5rem),66.6vw)] sm:min-h-[26.25rem]">
        <AnimatePresence initial={false}>
          <motion.img
            key={slide.image}
            src={slide.image}
            alt={`${project.name}: ${slide.title}`}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: EASE }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
        <div className="absolute bottom-6 left-6 md:bottom-10 md:left-12">
          <p className="font-brand text-sm font-semibold uppercase tracking-[0.2em] text-white/70 md:text-base">
            {category}
          </p>
          <h2 className="mt-1 font-brand text-3xl font-bold uppercase tracking-wide text-white md:text-5xl">
            {project.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => goTo(index - 1)}
          aria-label="Previous photo"
          className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/40 text-white transition-colors hover:bg-white hover:text-black md:left-8 md:h-12 md:w-12"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => goTo(index + 1)}
          aria-label="Next photo"
          className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/40 text-white transition-colors hover:bg-white hover:text-black md:right-8 md:h-12 md:w-12"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-5 w-5">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>

        <div className="absolute bottom-7 right-6 flex gap-2 md:bottom-11 md:right-12">
          {slides.map((s, i) => (
            <button
              key={s.image}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              className={`h-1 rounded-full transition-all duration-500 ${
                i === index ? "w-10 bg-white" : "w-5 bg-white/40 hover:bg-white/70"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-b from-black to-neutral-700 px-6 py-10 md:px-12 md:py-14">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="max-w-3xl"
          >
            <p className="font-brand text-sm tracking-[0.3em] text-white/50">
              {pad(index + 1)} / {pad(slides.length)}
            </p>
            <h3 className="mt-2 font-brand text-2xl font-semibold uppercase tracking-wide text-white md:text-3xl">
              {slide.title}
            </h3>
            <p className="mt-3 text-lg leading-relaxed text-white/80 md:text-xl">{slide.text}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

const ProjectsPage = () => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = categories[selectedIndex];

  return (
    <>
      <RevealSection className="bg-black px-6 pb-10 pt-20 text-center md:pt-28">
        <h1 className="font-brand text-4xl font-semibold uppercase tracking-wide text-white md:text-5xl">
          Projects
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-white/70">
          A look at how Sanipure's sanitaryware comes to life across
          residential, hospitality, coastal, government, and many other spaces.
        </p>
      </RevealSection>

      <section className="bg-black">
        {/* Two tiles a row on phones (an odd last tile spans the full row),
            all five in one row from tablets up. */}
        <RevealSection className="grid grid-cols-2 gap-1 sm:grid-cols-5">
          {categories.map((category, index) => {
            const isSelected = index === selectedIndex;
            const cover = category.projects[0];
            const spansRow = index === categories.length - 1 && categories.length % 2 === 1;
            return (
              <button
                key={category.name}
                type="button"
                onClick={() => setSelectedIndex(index)}
                aria-pressed={isSelected}
                className={`group relative aspect-[3/4] w-full cursor-pointer ${
                  spansRow ? "max-sm:col-span-2 max-sm:aspect-[16/9]" : ""
                } transition-transform duration-500 ease-out hover:z-20 hover:scale-110 hover:shadow-2xl`}
              >
                <img
                  src={cover.slides[0].image}
                  alt={cover.name}
                  className={`h-full w-full object-cover transition-all duration-500 ${
                    isSelected
                      ? "grayscale-0"
                      : "grayscale group-hover:grayscale-0"
                  }`}
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent px-3 pb-3 pt-10 text-left">
                  <span className="block font-brand text-base font-bold uppercase tracking-wide text-white sm:text-lg">
                    {category.name}
                  </span>
                  <span className="mt-0.5 block font-brand text-[0.6875rem] uppercase tracking-wide text-white/70 sm:text-xs">
                    {category.projects.length === 1
                      ? cover.name
                      : `${category.projects.length} projects`}
                  </span>
                </div>
                {isSelected && (
                  <div className="absolute inset-x-0 bottom-0 h-[0.1875rem] bg-white" />
                )}
              </button>
            );
          })}
        </RevealSection>

        {/* Keyed by category, so switching category starts its slider over
            at the first photo. */}
        <RevealSection key={selected.name} className="relative">
          {selected.projects.map((project) => (
            <ProjectSlider key={project.name} category={selected.name} project={project} />
          ))}
        </RevealSection>
      </section>
    </>
  );
};

export default ProjectsPage;
