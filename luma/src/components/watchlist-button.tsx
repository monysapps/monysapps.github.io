"use client";

import { AnimatePresence, motion } from "motion/react";
import { toggleWatchlist, useWatchlist } from "@/lib/library";
import type { Movie } from "@/lib/types";
import { CheckIcon, PlusIcon } from "./icons";
import { buttonStyle } from "./play-button";

export function WatchlistButton({ movie }: { movie: Movie }) {
  const saved = useWatchlist().includes(movie.id);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`Watchlist: ${movie.title}`}
      onClick={() => toggleWatchlist(movie.id)}
      className={`${buttonStyle} glass`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={saved ? "saved" : "add"}
          initial={{ scale: 0.4, opacity: 0, rotate: -45 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 0.4, opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 26 }}
        >
          {saved ? <CheckIcon /> : <PlusIcon />}
        </motion.span>
      </AnimatePresence>
      {saved ? "In watchlist" : "Watchlist"}
    </button>
  );
}
