import { motion, type Variants } from "motion/react";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

const title: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.22 } },
};

// Each word drops into place from above, hidden until it enters its own line.
const word: Variants = {
  hidden: { y: "-110%", opacity: 0 },
  shown: { y: 0, opacity: 1, transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } },
};

// The orange line then draws itself out from the last word.
const line: Variants = {
  hidden: { scaleX: 0 },
  shown: { scaleX: 1, transition: { duration: 0.6, ease: "easeOut", delay: 0.3 } },
};

const Word = ({ children }: { children: string }) => (
  <span className="inline-block overflow-hidden align-top">
    <motion.span variants={word} className="inline-block">
      {children}
    </motion.span>
  </span>
);

// "Let's Work Together —" on the Contact Us page. Plays each time the title
// scrolls into view; shown as is for visitors who ask for less motion.
const WorkTogetherTitle = () => {
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <motion.h2
      key={prefersReducedMotion ? "still" : "animated"}
      variants={title}
      initial={prefersReducedMotion ? false : "hidden"}
      {...(prefersReducedMotion
        ? { animate: "shown" }
        : { whileInView: "shown", viewport: { once: false, amount: 0.8, margin: "0px 0px -12% 0px" } })}
      className="font-brand text-4xl font-semibold uppercase leading-tight text-white lg:text-3xl xl:text-5xl xl:leading-[1.15]"
    >
      <Word>Let's</Word> <Word>Work</Word>
      <br />
      <span className="flex items-center gap-2">
        <Word>Together</Word>
        <motion.span
          variants={line}
          aria-hidden="true"
          className="h-[0.3125rem] w-[4.25rem] origin-left bg-sani-500 lg:w-10 xl:w-[4.25rem]"
        />
      </span>
    </motion.h2>
  );
};

export default WorkTogetherTitle;
