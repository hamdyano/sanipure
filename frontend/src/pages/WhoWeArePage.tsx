import { useCallback, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import RevealSection from "../components/shared/RevealSection";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useSlideAutoplay } from "../hooks/useSlideAutoplay";
import factoryThree from "../assets/who we are photos/factory 3.jpg";
import factoryFour from "../assets/who we are photos/factory 4.jpg";
import factoryFive from "../assets/who we are photos/factory 5.jpg";
import whoWeAreVideo from "../assets/who we are photos/who we are video.mp4";

// The three photos under the hero, each with the text shown in the card
// below it while that photo is picked.
const stories = [
  {
    src: factoryThree,
    alt: "Sanipure rimless toilets and customizable shower trays",
    heading: "Design Without Limits & Rimless Technology",
    points: [
      {
        title: "Tailored to Every Space.",
        text: "An extensive selection of styles, colors, and sizes to customizable shower trays tailored with decorative prints and flexible cutting options, every detail is created to complement your space. Our free-standing washbasins are thoughtfully designed with integrated accessories, delivering a complete solution that brings together elegance, practicality, and effortless installation.",
      },
      {
        title: "Cleaner by Design.",
        text: "No rims. No hidden bacteria. Our Rimless toilets improve hygiene and make cleaning up to 70% easier, ensuring a cleaner bathroom with every flush.",
      },
    ],
  },
  {
    src: factoryFour,
    alt: "Sanipure HydroJet water-saving toilet technology",
    heading: "HydroJet Flush & Water Saving",
    points: [
      {
        title: "Powerful With Less Water.",
        text: "Our HydroJet flushing technology delivers a strong, thorough flush using only 4.5 liters, saving water with every use without compromising on performance.",
      },
      {
        title: "Better for Every Home.",
        text: "Lower water consumption means lower bills and a smaller footprint, making HydroJet the responsible choice for homes, hotels and large projects alike.",
      },
    ],
  },
  {
    src: factoryFive,
    alt: "Sanipure first grade quality manufacturing",
    heading: "First-Grade Quality Manufacturing",
    points: [
      {
        title: "Made to the Highest Standards.",
        text: "Advanced manufacturing, premium materials and strict quality control at every stage, with sustainable practices behind every piece that leaves our factory.",
      },
      {
        title: "Trusted Worldwide, Guaranteed for Life.",
        text: "Sanipure sanitaryware is trusted in Egypt and 14 markets around the world, and covered by a lifetime guarantee against manufacturing defects.",
      },
    ],
  },
];

type Story = (typeof stories)[number];

const StoryText = ({ story }: { story: Story }) => (
  <>
    <h2 className="text-3xl font-semibold text-white sm:text-4xl md:text-5xl">{story.heading}</h2>
    {story.points.map((point) => (
      <div key={point.title}>
        <h3 className="mt-6 text-xl font-semibold text-white sm:mt-8 sm:text-2xl md:text-3xl">
          {point.title}
        </h3>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-white/80 sm:mt-4 sm:text-lg md:text-xl">
          {point.text}
        </p>
      </div>
    ))}
  </>
);

// Over the photos, so a dark see-through backing keeps them visible on
// bright pictures.
const arrowButton =
  "pointer-events-auto absolute top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/50 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-black";

// Phones and tablets: one photo at a time with its text card under it. It
// moves on by itself every few seconds while it's on screen; visitors can
// also swipe it with a finger, drag it with the mouse, use the arrows, or tap
// a dot to jump straight to a photo.
// The next photo peeks in at the edge so it's clear there's more.
const StorySlider = () => {
  const sliderRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  // Held still while a finger is swiping it sideways, the mouse is dragging
  // it, or keyboard focus is inside it. Up/down page scrolls that start on
  // it don't count, or it would never move while someone reads.
  const [touching, setTouching] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; scrollLeft: number; from: number } | null>(null);
  const [focused, setFocused] = useState(false);
  // On phones the slider is taller than the screen, so a share of its height
  // can't be the test. It counts as on screen while any of it is in the
  // middle 40% of the screen.
  const inView = useInView(sliderRef, { margin: "-30% 0px -30% 0px" });
  const prefersReducedMotion = usePrefersReducedMotion();

  // Where the track has to scroll to for a slide to sit at its start.
  const slideStarts = () => {
    const track = trackRef.current;
    if (!track) return [];
    const padding = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
    return [...track.children].map((slide) => (slide as HTMLElement).offsetLeft - padding);
  };

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const starts = slideStarts();
    const distances = starts.map((start) => Math.abs(start - track.scrollLeft));
    setCurrent(distances.indexOf(Math.min(...distances)));
  };

  // Past either end it wraps round to the other.
  const goTo = useCallback(
    (index: number) => {
      const wrapped = (index + stories.length) % stories.length;
      trackRef.current?.scrollTo({
        left: slideStarts()[wrapped],
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    },
    [prefersReducedMotion]
  );

  const advance = useCallback(() => goTo(current + 1), [goTo, current]);

  // The cards hold a lot of text, so each photo stays a good while.
  const markStarted = useSlideAutoplay({
    running: inView && !touching && !dragging && !focused && !prefersReducedMotion,
    slideKey: current,
    advance,
    intervalMs: 8000,
    firstMs: 8000,
  });

  const step = (by: number) => {
    markStarted();
    goTo(current + by);
  };

  // Mouse dragging. Fingers already swipe the track natively, so this is
  // for the mouse only. Snapping is off while the track follows the mouse;
  // on release it settles on the next or previous photo if the drag went
  // far enough, otherwise back on the same one.
  const DRAG_THRESHOLD = 50;

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    drag.current = { x: event.clientX, scrollLeft: event.currentTarget.scrollLeft, from: current };
    event.currentTarget.setPointerCapture(event.pointerId);
    markStarted();
    setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    event.currentTarget.scrollLeft = drag.current.scrollLeft - (event.clientX - drag.current.x);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const moved = event.clientX - drag.current.x;
    const by = Math.abs(moved) < DRAG_THRESHOLD ? 0 : moved < 0 ? 1 : -1;
    // No wrapping round here: dragging past the last photo stays on it.
    const target = Math.min(stories.length - 1, Math.max(0, drag.current.from + by));
    drag.current = null;
    setDragging(false);
    goTo(target);
  };

  return (
    <div
      ref={sliderRef}
      aria-roledescription="carousel"
      aria-label="What makes Sanipure different"
      onTouchStart={(event) => {
        const touch = event.touches[0];
        touchStart.current = { x: touch.clientX, y: touch.clientY };
      }}
      onTouchMove={(event) => {
        const start = touchStart.current;
        if (!start || touching) return;
        const touch = event.touches[0];
        const dx = Math.abs(touch.clientX - start.x);
        const dy = Math.abs(touch.clientY - start.y);
        if (dx > 10 && dx > dy) {
          markStarted();
          setTouching(true);
        }
      }}
      onTouchEnd={() => {
        touchStart.current = null;
        setTouching(false);
      }}
      onTouchCancel={() => {
        touchStart.current = null;
        setTouching(false);
      }}
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <div className="relative">
      <div
        ref={trackRef}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex scroll-px-6 items-start gap-3 overflow-x-auto px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          dragging ? "cursor-grabbing select-none" : "cursor-grab snap-x snap-mandatory"
        }`}
      >
        {stories.map((story, index) => (
          <div
            key={story.src}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${stories.length}`}
            className="flex w-[85%] shrink-0 snap-start flex-col sm:w-[80%]"
          >
            <img
              src={story.src}
              alt={story.alt}
              draggable={false}
              className="aspect-[4/5] w-full rounded-3xl object-cover sm:aspect-[4/3]"
            />
            <div className="relative z-10 -mt-10 mx-3 rounded-3xl bg-neutral-900 px-6 py-10 sm:mx-5 sm:px-8">
              <StoryText story={story} />
            </div>
          </div>
        ))}
      </div>

        {/* The arrows sit at the screen's left and right edges, halfway down
            the photos, and stay put while the photos slide under them. The
            invisible box is the size of one photo (same width and shape as
            the slides above), so the arrows find the photos' middle at any
            screen size. pointer-events-none lets drags reach the photos. */}
        <div className="pointer-events-none absolute inset-x-0 top-0">
          <div aria-hidden className="invisible aspect-[4/5] w-[calc((100%-3rem)*0.85)] sm:aspect-[4/3] sm:w-[calc((100%-3rem)*0.8)]" />
          <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className={`${arrowButton} left-3`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-5 w-5">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" onClick={() => step(1)} aria-label="Next photo" className={`${arrowButton} right-3`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden className="h-5 w-5">
              <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center">
        {stories.map((story, index) => (
          <button
            key={story.src}
            type="button"
            onClick={() => {
              markStarted();
              goTo(index);
            }}
            aria-label={`Show ${story.heading}`}
            aria-current={index === current}
            className="flex h-11 w-11 cursor-pointer items-center justify-center"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-300 ${
                index === current ? "w-6 bg-white" : "w-1.5 bg-white/40"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
};

const WhoWeArePage = () => {
  const [activeStory, setActiveStory] = useState(0);
  const story = stories[activeStory];

  return (
    <div className="flow-root bg-black">
      <section className="relative h-screen w-full overflow-hidden bg-black">
        {/* The video has a dark band along its top edge, which showed as a
            black gap under the header. The video is raised past the top of
            the section (overflow-hidden clips it) so the picture starts right
            under the header. Raise the -top/h pair together to clip more. */}
        <video
          className="absolute inset-x-0 -top-[12%] h-[112%] w-full object-cover"
          src={whoWeAreVideo}
          autoPlay
          muted
          loop
          playsInline
        />

        <motion.div
          className="absolute inset-0 bg-black/30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />

        <motion.div
          className="relative z-10 flex h-full flex-col items-start justify-center px-6 text-left sm:px-12 lg:px-20"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.35 }}
        >
          <h1 className="font-brand text-[clamp(2.5rem,8vw,6rem)] font-medium uppercase leading-[0.95] tracking-normal text-white">
            Who
            <br />
            We Are
          </h1>
          <div className="mt-5 h-[0.1875rem] w-24 bg-white" />
        </motion.div>
      </section>

      <section className="mt-20 bg-black pb-16 md:mt-28 md:pb-20">
        {/* Each photo has its own text. On phones and tablets the photos are
            a slider (StorySlider), each with its text card under it. On
            laptops and up they sit in a row over one shared card, which
            shows the text of the photo being hovered (or clicked). */}
        <RevealSection className="lg:hidden">
          <StorySlider />
        </RevealSection>

        <RevealSection className="hidden grid-cols-3 gap-1 lg:grid">
          {stories.map((story, index) => {
            const isActive = index === activeStory;
            return (
              <button
                key={story.src}
                type="button"
                onMouseEnter={() => setActiveStory(index)}
                onFocus={() => setActiveStory(index)}
                onClick={() => setActiveStory(index)}
                aria-pressed={isActive}
                className="relative block aspect-[3/4] w-full cursor-pointer transition-transform duration-500 ease-out hover:z-20 hover:scale-110 hover:shadow-2xl focus-visible:z-20 focus-visible:scale-110"
              >
                <img
                  src={story.src}
                  alt={story.alt}
                  className="h-full w-full object-cover"
                />
                <span
                  aria-hidden
                  className={`absolute inset-x-0 bottom-0 h-[0.1875rem] bg-white transition-opacity duration-300 ${
                    isActive ? "opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </RevealSection>

        <RevealSection
          delay={0.15}
          className="relative -mt-16 mx-12 hidden rounded-3xl bg-neutral-900 px-16 py-12 lg:block xl:px-24"
        >
          <div id="who-we-are-story" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeStory}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <StoryText story={story} />
              </motion.div>
            </AnimatePresence>
          </div>
        </RevealSection>
      </section>
    </div>
  );
};

export default WhoWeArePage;