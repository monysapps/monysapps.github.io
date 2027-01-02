import type { Movie } from "@/lib/types";

const IMAGES = "https://image.tmdb.org/t/p";

export type TmdbSearchResult = { id: number; title: string; release_date?: string };

export type TmdbDetails = {
  poster_path?: string | null;
  backdrop_path?: string | null;
  vote_average?: number;
  vote_count?: number;
  credits?: {
    cast?: { name: string; order: number }[];
    crew?: { name: string; job: string }[];
  };
};

const normalise = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * "Spring" and "Charge" are common titles, so a film only counts as a match if
 * the title is identical and the year is within one of ours.
 */
export function findMatch(results: TmdbSearchResult[], title: string, year: number) {
  return results.find((result) => {
    const released = Number(result.release_date?.slice(0, 4));
    return normalise(result.title) === normalise(title) && Math.abs(released - year) <= 1;
  });
}

/** TMDB adds to our own record. It replaces artwork only when it has some. */
export function mergeTmdb(movie: Movie, details: TmdbDetails): Movie {
  const cast = [...(details.credits?.cast ?? [])]
    .sort((a, b) => a.order - b.order)
    .slice(0, 6)
    .map((person) => person.name);
  const directors = (details.credits?.crew ?? [])
    .filter((person) => person.job === "Director")
    .map((person) => person.name);

  return {
    ...movie,
    director: movie.director ?? (directors.join(", ") || undefined),
    cast: cast.length > 0 ? cast : movie.cast,
    artwork: {
      ...movie.artwork,
      poster: details.poster_path
        ? `${IMAGES}/w780${details.poster_path}`
        : movie.artwork.poster,
      backdrop: details.backdrop_path
        ? `${IMAGES}/original${details.backdrop_path}`
        : movie.artwork.backdrop,
    },
    score: details.vote_count
      ? { value: details.vote_average ?? 0, votes: details.vote_count, source: "TMDB" }
      : movie.score,
  };
}
