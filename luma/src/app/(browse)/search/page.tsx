import type { Metadata } from "next";
import { Suspense } from "react";
import { PosterGridSkeleton } from "@/components/poster-grid";
import { SearchView } from "@/components/search-view";
import { getMovies } from "@/lib/catalog";
import { listGenres, searchMovies } from "@/lib/search";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <div className="pt-28">
      <h1 className="sr-only">Search</h1>
      <Suspense fallback={<SearchSkeleton />}>
        <Search searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Search({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const params = await searchParams;
  const movies = await getMovies();
  const genres = listGenres(movies);
  const query = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const genre = genres.find((name) => name === params.genre) ?? null;

  return (
    <SearchView
      key={`${query}|${genre}`}
      genres={genres}
      initialQuery={query}
      initialGenre={genre}
      initialMovies={searchMovies(movies, query, genre)}
    />
  );
}

function SearchSkeleton() {
  return (
    <>
      <div aria-hidden className="px-gutter">
        <div className="skeleton h-16 rounded-full" />
        <div className="mt-7 mb-9 flex gap-2.5 overflow-hidden">
          {Array.from({ length: 7 }, (_, index) => (
            <div key={index} className="skeleton h-11 w-24 shrink-0 rounded-full" />
          ))}
        </div>
      </div>
      <PosterGridSkeleton />
    </>
  );
}
