import { useEffect, useRef } from "react";
import { animate, useInView } from "motion/react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

interface CountUpProps {
  /** The number to count up to. */
  to: number;
  /** Digits after the point, e.g. 1 for "4.5". */
  decimals?: number;
  /** Text after the number, e.g. "%" or " L". */
  suffix?: string;
  /** Seconds the count takes. */
  duration?: number;
  className?: string;
}

/**
 * A number that counts up from 0 each time it scrolls into view (like the
 * reveals beside it, it plays again on the way back). Screen readers get the
 * final value only, and with reduced motion it simply shows the final value.
 */
const CountUp = ({ to, decimals = 0, suffix = "", duration = 2.2, className }: CountUpProps) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { amount: 0.6 });
  const prefersReducedMotion = usePrefersReducedMotion();
  const format = (value: number) => `${value.toFixed(decimals)}${suffix}`;

  // The count is written straight into the element each frame, so React
  // doesn't re-render 60 times a second.
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (prefersReducedMotion) {
      node.textContent = format(to);
      return;
    }
    if (!inView) {
      node.textContent = format(0);
      return;
    }
    const controls = animate(0, to, {
      duration,
      // Ease-out: quick at first, slowing as it nears the number.
      ease: [0.33, 1, 0.68, 1],
      onUpdate: (value) => {
        node.textContent = format(value);
      },
    });
    return () => controls.stop();
    // format only depends on decimals and suffix, listed below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, prefersReducedMotion, to, decimals, suffix, duration]);

  return (
    <span className={className}>
      {/* tabular-nums keeps the digits the same width, so the number doesn't
          jiggle as it counts. */}
      <span ref={ref} aria-hidden className="tabular-nums">
        {format(to)}
      </span>
      <span className="sr-only">{format(to)}</span>
    </span>
  );
};

export default CountUp;
