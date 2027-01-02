"use client";

import { useEffect, useRef, useState } from "react";
import type { Movie } from "@/lib/types";
import { EmptyState } from "./empty-state";
import { CloseIcon, SearchIcon } from "./icons";
import { buttonStyle } from "./play-button";
import { PosterGrid } from "./poster-grid";

type Results = { key: string; movies: Movie[] | null };

const DEBOUNCE_MS = 160;

const toParams = (query: string, genre: string | null) => {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (genre) params.set("genre", genre);
  return params.toString();
};

export function SearchView({
  genres,
  initialQuery,
  initialGenre,
  initialMovies,
}: {
  genres: string[];
  initialQuery: string;
  initialGenre: string | null;
  initialMovies: Movie[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState(initialGenre);
  const [attempt, setAttempt] = useState(0);
  const key = toParams(query, genre);
  // `movies: null` marks a request that failed.
  const [results, setResults] = useState<Results>({ key, movies: initialMovies });
  const loading = results.key !== key;

  useEffect(() => {
    if (!loading) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      // Keeps the address shareable without adding a history entry per letter.
      window.history.replaceState(null, "", key ? `/search?${key}` : "/search");
      try {
        const response = await fetch(`/api/movies?${key}`, { signal: abort.signal });
        if (!response.ok) throw new Error(`Search failed: ${response.status}`);
        const { movies } = (await response.json()) as { movies: Movie[] };
        setResults({ key, movies });
      } catch {
        if (!abort.signal.aborted) setResults({ key, movies: null });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [key, loading, attempt]);

  const clear = () => {
    setQuery("");
    setGenre(null);
    inputRef.current?.focus();
  };

  const { movies } = results;
  const count = movies?.length ?? 0;

  return (
    <>
      <div className="px-gutter">
        <form role="search" onSubmit={(event) => event.preventDefault()} className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-6 z-10 size-6 -translate-y-1/2 text-paper/70" />
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search films"
            placeholder="Titles, directors, genres"
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            className="glass h-16 w-full rounded-full pr-16 pl-16 text-xl font-medium placeholder:text-paper/55 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full text-paper/70 hover:text-paper"
            >
              <CloseIcon />
            </button>
          )}
        </form>
      </div>

      <div
        role="group"
        aria-label="Filter by genre"
        className="no-scrollbar mt-5 flex gap-2.5 overflow-x-auto px-gutter py-2"
      >
        {[null, ...genres].map((option) => (
          <button
            key={option ?? "all"}
            type="button"
            aria-pressed={genre === option}
            onClick={() => setGenre(option)}
            className={`h-11 shrink-0 rounded-full px-5 font-medium transition-colors ${genre === option ? "bg-paper text-ink" : "bg-white/10 hover:bg-white/18"}`}
          >
            {option ?? "All"}
          </button>
        ))}
      </div>

      <p role="status" className="sr-only">
        {loading ? "Searching" : `${count} ${count === 1 ? "film" : "films"}`}
      </p>

      <div className="mt-7">
        {movies && count > 0 && <PosterGrid movies={movies} dimmed={loading} />}
        {movies && count === 0 && !loading && (
          <EmptyState
            title={query.trim() ? `Nothing for “${query.trim()}”` : "Nothing here"}
            action={
              <button type="button" onClick={clear} className={`${buttonStyle} glass`}>
                Show all films
              </button>
            }
          >
            {genre
              ? `No ${genre.toLowerCase()} film matches. Try another genre, or search all of them.`
              : "Check the spelling, or try a director or a genre instead."}
          </EmptyState>
        )}
        {!movies && !loading && (
          <EmptyState
            title="Search isn’t working"
            action={
              <button
                type="button"
                onClick={() => {
                  setResults({ key: "retry", movies: null });
                  setAttempt(attempt + 1);
                }}
                className={`${buttonStyle} glass`}
              >
                Try again
              </button>
            }
          >
            The film list didn’t load. Check your connection, then try again.
          </EmptyState>
        )}
      </div>
    </>
  );
}
