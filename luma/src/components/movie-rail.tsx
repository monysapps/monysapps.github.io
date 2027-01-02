import type { Movie } from "@/lib/types";
import { PosterCard } from "./poster-card";
import { Rail } from "./rail";

export function MovieRail({ title, movies }: { title: string; movies: Movie[] }) {
  if (movies.length === 0) return null;
  return (
    <Rail title={title}>
      {movies.map((movie) => (
        <PosterCard key={movie.id} movie={movie} />
      ))}
    </Rail>
  );
}
