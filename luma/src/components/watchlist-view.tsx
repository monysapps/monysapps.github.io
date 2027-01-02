"use client";

import Link from "next/link";
import { useWatchlist } from "@/lib/library";
import { useHydrated } from "@/lib/storage";
import type { Movie } from "@/lib/types";
import { EmptyState } from "./empty-state";
import { pickMovies } from "./personal-rails";
import { buttonStyle } from "./play-button";
import { PosterGrid, PosterGridSkeleton } from "./poster-grid";

export function WatchlistView({ movies }: { movies: Movie[] }) {
  const hydrated = useHydrated();
  const saved = pickMovies(movies, useWatchlist());

  if (!hydrated) return <PosterGridSkeleton count={5} />;
  if (saved.length > 0) return <PosterGrid movies={saved} />;
  return (
    <EmptyState
      title="Nothing saved yet"
      action={
        <Link href="/search" className={`${buttonStyle} bg-paper text-ink`}>
          Browse films
        </Link>
      }
    >
      Press Watchlist on any film to keep it here. Your list stays in this browser.
    </EmptyState>
  );
}
