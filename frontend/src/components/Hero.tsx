import { Link } from "react-router-dom";
import { motion } from "motion/react";
import heroVideo from "../assets/hero  video.mp4";
import { HERO_FADE_LAYER_RAISED } from "../lib/heroFade";
import SiteSearch from "./SiteSearch";

// The video fades out past the bottom of the hero (see lib/heroFade.ts);
// HomePage's wrapper provides the isolate/overflow-clip it needs.
const Hero = () => {
  return (
    <section className="relative h-screen w-full">
      <div className={HERO_FADE_LAYER_RAISED}>
        <video
          className="h-full w-full object-cover"
          src={heroVideo}
          autoPlay
          muted
          loop
          playsInline
        />

        <motion.div
          className="absolute inset-0 bg-white/10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>

      <SiteSearch />

      <motion.div
        className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.35 }}
      >
        <h1 className="whitespace-normal font-brand text-[clamp(2rem,5vw,4rem)] font-medium uppercase tracking-normal text-black min-[601px]:whitespace-nowrap">
          Shaping Spaces Worldwide
        </h1>
        <p className="mt-6 max-w-xl font-brand text-xl font-medium text-black/80">
          Premium sanitaryware crafted with innovative technology
        </p>
        <div className="mt-8 flex items-center gap-4">
          <Link
            to="/products"
            className="rounded-full bg-black px-6 py-3 text-sm font-medium uppercase tracking-wide text-white transition-colors hover:bg-black/80"
          >
            Explore Products
          </Link>
          <Link
            to="/projects"
            className="rounded-full bg-black px-6 py-3 text-sm font-medium uppercase tracking-wide text-white transition-colors hover:bg-black/80"
          >
            View Projects
          </Link>
        </div>
      </motion.div>
    </section>
  );
};

export default Hero;


