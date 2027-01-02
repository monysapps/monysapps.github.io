import type { Movie } from "./types";

const fold = (text: string) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Every word must match somewhere. Title matches come first. */
export function searchMovies(movies: Movie[], query: string, genre?: string | null): Movie[] {
  const words = fold(query).split(/\s+/).filter(Boolean);

  return movies
    .filter((movie) => !genre || movie.genres.includes(genre))
    .map((movie) => {
      const title = fold(movie.title);
      const rest = fold(
        [
          movie.year,
          movie.director,
          movie.studio,
          movie.tagline,
          movie.synopsis,
          ...movie.genres,
          ...(movie.cast ?? []),
        ].join(" "),
      );
      let score = 0;
      for (const word of words) {
        if (title.startsWith(word)) score += 3;
        else if (title.includes(word)) score += 2;
        else if (rest.includes(word)) score += 1;
        else return { movie, score: -1 };
      }
      return { movie, score };
    })
    .filter(({ score }) => score >= 0)
    .sort((a, b) => b.score - a.score)
    .map(({ movie }) => movie);
}

export function listGenres(movies: Movie[]): string[] {
  return [...new Set(movies.flatMap((movie) => movie.genres))].sort();
}

/** Films that share the most genres with the given one. */
export function relatedMovies(movies: Movie[], to: Movie, limit = 8): Movie[] {
  const shared = (movie: Movie) => movie.genres.filter((g) => to.genres.includes(g)).length;
  return movies
    .filter((movie) => movie.id !== to.id)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, limit);
}
