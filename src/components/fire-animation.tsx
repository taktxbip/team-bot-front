"use client";

import { useEffect, useId, useRef } from "react";
import type { SVGProps } from "react";

type FireAnimationProps = SVGProps<SVGSVGElement> & {
  /** Pause all flame/spark motion */
  paused?: boolean;
};

const SPARK_PATHS = [
  "M13 90c-8,-10 -6,-14 -5,-21 3,-3 0,-7 -2,-19 8,11 18,12 7,40l0 0z",
  "M36 45c8,-10 6,-14 5,-21 -3,-3 0,-7 2,-19 -8,11 -18,12 -7,40l0 0z",
  "M63 48c8,-10 6,-14 5,-21 -3,-3 0,-7 2,-19 -8,11 -18,12 -7,40l0 0z",
  "M83 80c-8,-10 -6,-14 -5,-21 3,-3 0,-7 -2,-19 8,11 18,12 7,40l0 0z",
  "M94 126c8,-10 6,-14 5,-21 -3,-3 0,-7 2,-19 -8,11 -18,12 -7,40l0 0z",
] as const;

const FLAME_PATHS = [
  {
    d: "M46 50c1,13 -15,26 -13,44 0,11 -4,-17 -2,-26 -1,-8 -3,-16 -9,-21 8,42 -28,33 -5,88 -4,-2 -8,-4 -12,-7 4,13 9,21 15,28 9,9 21,13 39,16 13,4 28,2 38,-6 10,-7 15,-19 12,-34 -3,6 -7,10 -13,12 3,-17 -14,-25 -7,-42 10,-20 3,-45 0,-32 -4,12 -11,21 -20,29 22,-70 -10,-53 -11,-88 -9,12 -14,23 -12,39z",
    gradient: "basic" as const,
  },
  {
    d: "M51 168c-55,-58 30,-62 -11,-121 11,39 -13,64 -21,76 -5,-15 -1,-21 5,-39 -38,42 -9,63 27,84l0 0z",
    gradient: "yellow" as const,
  },
  {
    d: "M55 168c-1,-14 -3,-25 15,-38 31,-22 16,-34 -3,-57 5,22 -4,40 -12,52 -5,8 -23,23 0,43z",
    gradient: "yellow" as const,
  },
  {
    d: "M63 172c9,-5 11,-20 12,-37 2,-17 7,-33 34,-36 -11,9 -20,20 -16,41 -1,31 -24,29 -30,32l0 0z",
    gradient: "red" as const,
  },
] as const;

const originStyle = {
  transformBox: "fill-box",
  transformOrigin: "center bottom",
} as const;

export default function FireAnimation({
  className,
  paused = false,
  ...props
}: FireAnimationProps) {
  const reactId = useId();
  const uid = reactId.replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const gradientBasic = `fire-gradient-basic-${uid}`;
  const gradientRed = `fire-gradient-red-${uid}`;
  const gradientYellow = `fire-gradient-yellow-${uid}`;

  const gradientHref = {
    basic: gradientBasic,
    red: gradientRed,
    yellow: gradientYellow,
  };

  useEffect(() => {
    const root = svgRef.current;
    if (!root) return;

    let cancelled = false;
    const running = new Set<Animation>();

    const track = (anim: Animation) => {
      running.add(anim);
      anim.finished.finally(() => running.delete(anim)).catch(() => {});
      if (pausedRef.current) anim.pause();
      return anim;
    };

    const loopSpark = (el: SVGPathElement) => {
      if (cancelled) return;
      const anim = track(
        el.animate(
          [
            { transform: "scale(2) translateY(40px)" },
            { transform: "scale(0) translateY(-60px)" },
          ],
          {
            duration: (Math.random() + 0.2) * 1000,
            easing: "linear",
            fill: "forwards",
          },
        ),
      );
      anim.finished
        .then(() => loopSpark(el))
        .catch(() => {});
    };

    const loopFlame = (el: SVGPathElement, idx: number) => {
      if (cancelled) return;
      const scaleY = 1.1 + (idx ? 0.2 : 0);
      const scaleX = idx ? 1 : 0.8;
      const half = (Math.random() * 0.4 + 0.2) * 1000;
      const anim = track(
        el.animate(
          [
            { transform: "scale(1, 1)" },
            { transform: `scale(${scaleX}, ${scaleY})` },
            { transform: "scale(1, 1)" },
          ],
          {
            duration: half * 2,
            easing: "ease-in-out",
            fill: "forwards",
          },
        ),
      );
      anim.finished
        .then(() => loopFlame(el, idx))
        .catch(() => {});
    };

    root.querySelectorAll<SVGPathElement>("[data-spark]").forEach(loopSpark);
    root.querySelectorAll<SVGPathElement>("[data-flame]").forEach((el, idx) => {
      loopFlame(el, idx);
    });

    return () => {
      cancelled = true;
      running.forEach((anim) => anim.cancel());
      running.clear();
    };
  }, []);

  useEffect(() => {
    const root = svgRef.current;
    if (!root) return;

    root.getAnimations({ subtree: true }).forEach((anim) => {
      if (paused) anim.pause();
      else anim.play();
    });
  }, [paused]);

  return (
    <svg
      ref={svgRef}
      className={className}
      viewBox="0 -20 120 240"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id={gradientBasic} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stopColor="#ffb200" offset="0.2" />
          <stop stopColor="#dc0000" offset="1" />
        </linearGradient>
        <linearGradient id={gradientRed} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stopColor="#ffb200" offset="0" />
          <stop stopColor="#dc0000" offset="0.9" />
        </linearGradient>
        <linearGradient id={gradientYellow} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stopColor="#ffb200" offset="0.3" />
          <stop stopColor="#dc0000" offset="1" />
        </linearGradient>
      </defs>

      <g strokeWidth="0.5" strokeOpacity="0.5">
        {SPARK_PATHS.map((d) => (
          <path
            key={d}
            data-spark
            fill="#ffd700"
            stroke="#ff0"
            d={d}
            style={originStyle}
          />
        ))}
        {FLAME_PATHS.map(({ d, gradient }) => (
          <path
            key={d}
            data-flame
            fill={`url(#${gradientHref[gradient]})`}
            stroke="#ff0"
            d={d}
            style={originStyle}
          />
        ))}
      </g>
    </svg>
  );
}
