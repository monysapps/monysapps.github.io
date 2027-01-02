import "server-only";
import { cacheLife } from "next/cache";
import type { MetadataProvider, Movie } from "@/lib/types";
import { findMatch, mergeTmdb, type TmdbDetails, type TmdbSearchResult } from "./tmdb-merge";

const API = "https://api.themoviedb.org/3";

export const isTmdbEnabled = () => Boolean(process.env.TMDB_API_KEY);

async function tmdb<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const key = process.env.TMDB_API_KEY!;
  const url = new URL(API + path);
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);

  // TMDB issues two credentials. The long "read access token" is a JWT and goes
  // in a header; the short v3 key goes in the query string.
  const headers: HeadersInit = { accept: "application/json" };
  if (key.startsWith("eyJ")) headers.authorization = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);

  const response = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  // Never put the URL in this message: it can contain the key.
  if (!response.ok) throw new Error(`TMDB answered ${response.status} for ${path}`);
  return response.json();
}

/**
 * Null when TMDB has no match or can't be reached. A failure is remembered only
 * for about a minute, so pages pick up the extra details once TMDB is back.
 */
async function lookUp(title: string, year: number): Promise<TmdbDetails | null> {
  "use cache";
  try {
    const { results } = await tmdb<{ results: TmdbSearchResult[] }>("/search/movie", {
      query: title,
    });
    const match = findMatch(results, title, year);
    const details = match
      ? await tmdb<TmdbDetails>(`/movie/${match.id}`, { append_to_response: "credits" })
      : null;
    cacheLife("days");
    return details;
  } catch (error) {
    console.warn(`[luma] No TMDB details for ${title}: ${(error as Error).message}`);
    cacheLife("minutes");
    return null;
  }
}

export const tmdbProvider: MetadataProvider = {
  id: "tmdb",
  async enrich(movie: Movie) {
    const details = await lookUp(movie.title, movie.year);
    return details ? mergeTmdb(movie, details) : movie;
  },
};
