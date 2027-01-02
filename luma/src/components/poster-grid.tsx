import type { Movie } from "@/lib/types";
import { PosterCard } from "./poster-card";

const grid =
  "grid grid-cols-2 gap-x-4 gap-y-6 px-gutter sm:grid-cols-3 sm:gap-7 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6";

export function PosterGrid({ movies, dimmed = false }: { movies: Movie[]; dimmed?: boolean }) {
  return (
    <ul className={`${grid} transition-opacity duration-300 ${dimmed ? "opacity-45" : ""}`}>
      {movies.map((movie) => (
        <li key={movie.id}>
          <PosterCard movie={movie} />
        </li>
      ))}
    </ul>
  );
}

export function PosterGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div role="status">
      <span className="sr-only">Loading films</span>
      <div aria-hidden className={grid}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="skeleton aspect-2/3 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}
