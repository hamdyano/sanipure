import { useCallback, useRef, useState, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import { useInView } from "motion/react";
import DirectionalReveal from "./shared/DirectionalReveal";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useSlideAutoplay } from "../hooks/useSlideAutoplay";
import toiletImage from "../assets/why sani photos/1.jpeg";
import washbasinImage from "../assets/why sani photos/2.jpeg";
import bathtubImage from "../assets/why sani photos/3.PNG";

const images = [
  { src: toiletImage, alt: "Sanipure close-coupled toilet" },
  { src: washbasinImage, alt: "Sanipure countertop washbasin" },
  { src: bathtubImage, alt: "Sanipure freestanding bathtub" },
];

const SWIPE_THRESHOLD = 40; // px a finger must travel to change photo

// Phones: the photos turn like a slide, on their own or with a swipe. The
// middle photo is 56% of the screen wide and stands taller (2:3); the ones
// beside it (4:5) run off the screen's edges.
// `position` only ever counts up or down and the photo is picked from it by
// remainder, so the loop never has to rewind. Two photos are kept on each
// side: the outer ones wait off screen, ready to slide in.
const PhotoSlider = () => {
  const sliderRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sliderRef, { amount: 0.4 });
  const prefersReducedMotion = usePrefersReducedMotion();
  const [position, setPosition] = useState(1); // starts on the middle photo, as on desktop
  const dragStart = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [dragX, setDragX] = useState(0);

  const advance = useCallback(() => setPosition((current) => current + 1), []);
  const markStarted = useSlideAutoplay({
    running: inView && !dragging && !prefersReducedMotion,
    slideKey: position,
    advance,
    intervalMs: 3500,
    firstMs: 2000,
  });

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragStart.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || dragStart.current === null) return;
    // One photo per swipe, so never follow the finger further than that.
    const limit = window.innerWidth * 0.56;
    setDragX(Math.max(-limit, Math.min(limit, event.clientX - dragStart.current)));
  };

  // `settle` is false when the browser takes the touch over to scroll the page.
  const endDrag = (event: PointerEvent<HTMLDivElement>, settle: boolean) => {
    if (!event.isPrimary || dragStart.current === null) return;
    const moved = event.clientX - dragStart.current;
    dragStart.current = null;
    setDragging(false);
    setDragX(0);
    if (settle && Math.abs(moved) >= SWIPE_THRESHOLD) {
      markStarted();
      setPosition((current) => current + (moved < 0 ? 1 : -1));
    }
  };

  return (
    <div
      ref={sliderRef}
      role="group"
      aria-roledescription="carousel"
      aria-label="Sanipure bathrooms"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => endDrag(event, true)}
      onPointerCancel={(event) => endDrag(event, false)}
      className="relative h-[84vw] touch-pan-y select-none"
    >
      {[-2, -1, 0, 1, 2].map((offset) => {
        const slot = position + offset;
        const image = images[((slot % images.length) + images.length) % images.length];
        return (
          <img
            key={slot}
            src={image.src}
            alt={image.alt}
            aria-hidden={Math.abs(offset) > 1}
            draggable={false}
            style={{
              transform: `translate(calc(-50% + ${offset} * (56vw + 0.75rem) + ${dragX}px), -50%)`,
            }}
            className={`absolute left-1/2 top-1/2 w-[56vw] max-w-none rounded-2xl object-cover shadow-2xl ${
              offset === 0 ? "h-[84vw]" : "h-[70vw]"
            } ${
              dragging
                ? ""
                : "transition-[transform,height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
            }`}
          />
        );
      })}
    </div>
  );
};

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
          <p className="mx-auto mt-6 max-w-5xl text-lg leading-relaxed text-white/65 md:mt-8 md:text-2xl md:leading-relaxed">
            Built on more than four decades of industry expertise, Sanipure is an
            Egyptian manufacturer of ceramic and acrylic sanitary ware, combining
            advanced manufacturing technology with skilled craftsmanship to deliver
            reliable, functional, and refined bathroom solutions.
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
            Phones get the slider above instead, which runs off the screen's
            edges (overflow-x-clip cuts it there). */}
        <DirectionalReveal direction="up" className="md:hidden">
          <PhotoSlider />
        </DirectionalReveal>
        <div className="relative z-10 mx-auto hidden max-w-page grid-cols-3 items-center gap-6 px-6 md:grid">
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
