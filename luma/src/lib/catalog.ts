import "server-only";
import type { Movie } from "@/lib/types";
import { isTmdbEnabled, tmdbProvider } from "@/lib/metadata/tmdb";
import { getVideoProvider } from "@/lib/video";

const enrich = (movie: Movie) => (isTmdbEnabled() ? tmdbProvider.enrich(movie) : movie);

export async function getMovies(): Promise<Movie[]> {
  return Promise.all((await getVideoProvider().listMovies()).map(enrich));
}

export async function getMovie(id: string): Promise<Movie | null> {
  const movie = await getVideoProvider().getMovie(id);
  return movie && enrich(movie);
}
