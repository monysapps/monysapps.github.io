"use client";

import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Movie } from "@/lib/types";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { Backdrop, BackdropShade } from "./backdrop";
import { PauseIcon, PlayIcon } from "./icons";
import { MovieMeta } from "./movie-meta";
import { MovieTitle } from "./movie-title";
import { PlayButton } from "./play-button";
import { WatchlistButton } from "./watchlist-button";

const SLIDE_MS = 9000;

export function Hero({ movies }: { movies: Movie[] }) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const inView = useInView(ref, { amount: 0.5 });
  const movie = movies[index];

  // The artwork sinks and dims a little as the rails slide over it.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.25]);

  const advancing = !paused && !held && !reduceMotion && inView && movies.length > 1;
  useEffect(() => {
    if (!advancing) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % movies.length), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [advancing, index, movies.length]);

  return (
    <section
      ref={ref}
      aria-roledescription="carousel"
      aria-label="Featured films"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="relative h-[92svh] min-h-[36rem] overflow-hidden"
    >
      <motion.div
        style={reduceMotion ? undefined : { y, opacity }}
        className="absolute inset-0"
      >
        <AnimatePresence initial={false}>
          <motion.div
            key={movie.id}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1.1 }, scale: { duration: 7, ease: "easeOut" } }}
            className="absolute inset-0"
          >
            <Backdrop movie={movie} preload={index === 0} />
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <BackdropShade />

      <div className="absolute inset-x-0 bottom-0 px-gutter pb-32 sm:pb-36">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={movie.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: 0.2 } }}
            transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
            className="max-w-2xl"
          >
            <Link href={`/movie/${movie.id}`} className="block w-fit rounded-xl">
              <MovieTitle movie={movie} as="h2" eager={index === 0} />
            </Link>
            <MovieMeta movie={movie} className="mt-5 text-paper/80" />
            <p className="mt-2 max-w-[46ch] text-lg text-pretty sm:text-xl">{movie.tagline}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <PlayButton movie={movie} />
              <WatchlistButton movie={movie} />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="absolute inset-x-0 bottom-20 flex items-center gap-1 px-gutter">
        <div className="-ml-1.5 flex">
          {movies.map((other, i) => (
            <button
              key={other.id}
              type="button"
              aria-label={`Show ${other.title}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => setIndex(i)}
              className="group/dot grid h-8 place-items-center px-1.5"
            >
              <span
                className={`block h-1.5 overflow-hidden rounded-full transition-all duration-500 motion-reduce:transition-none ${i === index ? "w-9 bg-white/30" : "w-1.5 bg-white/45 group-hover/dot:bg-white"}`}
              >
                {i === index && (
                  <motion.span
                    key={`${index}-${advancing}`}
                    className="block h-full origin-left rounded-full bg-paper"
                    initial={{ scaleX: advancing ? 0 : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: advancing ? SLIDE_MS / 1000 : 0, ease: "linear" }}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
        {!reduceMotion && (
          <button
            type="button"
            aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
            onClick={() => setPaused(!paused)}
            className="grid size-8 place-items-center rounded-full text-paper/70 hover:text-paper"
          >
            {paused ? <PlayIcon className="size-3.5" /> : <PauseIcon className="size-3.5" />}
          </button>
        )}
      </div>
    </section>
  );
}
