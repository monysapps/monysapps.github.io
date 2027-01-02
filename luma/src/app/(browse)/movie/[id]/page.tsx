import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Backdrop, BackdropShade } from "@/components/backdrop";
import { MovieMeta } from "@/components/movie-meta";
import { MovieRail } from "@/components/movie-rail";
import { MovieTitle } from "@/components/movie-title";
import { PlayButton } from "@/components/play-button";
import { WatchlistButton } from "@/components/watchlist-button";
import { getMovie, getMovies } from "@/lib/catalog";
import { relatedMovies } from "@/lib/search";
import type { Movie } from "@/lib/types";

export async function generateStaticParams() {
  return (await getMovies()).map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/movie/[id]">): Promise<Metadata> {
  const movie = await getMovie((await params).id);
  return movie ? { title: movie.title, description: movie.synopsis } : { title: "Not found" };
}

export default async function MoviePage({ params }: PageProps<"/movie/[id]">) {
  const movie = await getMovie((await params).id);
  if (!movie) notFound();

  return (
    <>
      <section className="relative flex min-h-[88svh] items-end overflow-hidden">
        <Backdrop movie={movie} preload />
        <BackdropShade />
        <div className="relative w-full px-gutter pt-[32svh] pb-28 md:pb-14">
          <MovieTitle movie={movie} eager />
          <MovieMeta movie={movie} className="mt-6 text-paper/80" />
          <div className="mt-6 flex flex-wrap gap-3">
            <PlayButton movie={movie} restart />
            <WatchlistButton movie={movie} />
          </div>
          <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-pretty">{movie.synopsis}</p>
        </div>
      </section>

      <MovieRail title="More like this" movies={relatedMovies(await getMovies(), movie)} />
      <MovieFacts movie={movie} />
    </>
  );
}

function MovieFacts({ movie }: { movie: Movie }) {
  const facts: [string, React.ReactNode][] = [
    ["Director", movie.director],
    ["Cast", movie.cast?.join(", ")],
    ["Studio", movie.studio],
    ["Language", movie.dialogue === null ? "No dialogue" : movie.dialogue],
    ["Score", movie.score && `${movie.score.value.toFixed(1)} out of 10 on ${movie.score.source}`],
    [
      "Licence",
      <a key="licence" className="underline underline-offset-4" href={movie.license.url}>
        {movie.license.name}
      </a>,
    ],
    ["Credit", movie.license.attribution],
    [
      "Official page",
      <a key="home" className="underline underline-offset-4" href={movie.homepage}>
        {new URL(movie.homepage).hostname}
      </a>,
    ],
  ];

  return (
    <section aria-labelledby="facts" className="mt-8 px-gutter">
      <h2 id="facts" className="text-xl font-semibold tracking-tight sm:text-2xl">
        About the film
      </h2>
      <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {facts
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="mt-1 wrap-anywhere">{value}</dd>
            </div>
          ))}
      </dl>
    </section>
  );
}
