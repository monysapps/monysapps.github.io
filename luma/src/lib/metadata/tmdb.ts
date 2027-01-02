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

/** Errors are thrown rather than returned so that a failure is never cached. */
async function lookUp(title: string, year: number): Promise<TmdbDetails | null> {
  "use cache";
  cacheLife("days");

  const { results } = await tmdb<{ results: TmdbSearchResult[] }>("/search/movie", {
    query: title,
  });
  const match = findMatch(results, title, year);
  return match
    ? tmdb<TmdbDetails>(`/movie/${match.id}`, { append_to_response: "credits" })
    : null;
}

export const tmdbProvider: MetadataProvider = {
  id: "tmdb",
  async enrich(movie: Movie) {
    try {
      const details = await lookUp(movie.title, movie.year);
      return details ? mergeTmdb(movie, details) : movie;
    } catch (error) {
      console.warn(`[luma] No TMDB metadata for ${movie.id}:`, error);
      return movie;
    }
  },
};
