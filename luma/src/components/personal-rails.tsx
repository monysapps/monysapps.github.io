"use client";

import Image from "next/image";
import Link from "next/link";
import { formatRuntime } from "@/lib/format";
import { resumePosition, useProgress, useWatchlist, type Progress } from "@/lib/library";
import type { Movie } from "@/lib/types";
import { PlayIcon } from "./icons";
import { MovieRail } from "./movie-rail";
import { Rail } from "./rail";

/** "Continue watching" and "Your watchlist". Each appears once it has something in it. */
export function PersonalRails({ movies }: { movies: Movie[] }) {
  const progress = useProgress();
  const watchlist = useWatchlist();

  const started = movies
    .filter((movie) => resumePosition(progress[movie.id]) > 0)
    .sort((a, b) => progress[b.id].updatedAt - progress[a.id].updatedAt);

  return (
    <>
      {started.length > 0 && (
        <Rail title="Continue watching" itemClassName="w-[70vw] sm:w-80 2xl:w-96">
          {started.map((movie) => (
            <ContinueCard key={movie.id} movie={movie} progress={progress[movie.id]} />
          ))}
        </Rail>
      )}
      <MovieRail title="Your watchlist" movies={pickMovies(movies, watchlist)} />
    </>
  );
}

/** Keeps the order of `ids` and drops films that have left the catalogue. */
export const pickMovies = (movies: Movie[], ids: string[]) =>
  ids.flatMap((id) => movies.find((movie) => movie.id === id) ?? []);

function ContinueCard({ movie, progress }: { movie: Movie; progress: Progress }) {
  const left = formatRuntime(progress.duration - progress.position);
  return (
    <Link
      href={`/watch/${movie.id}`}
      aria-label={`Resume ${movie.title}, ${left} left`}
      className="group block rounded-3xl focus-visible:outline-none"
    >
      <div className="relative aspect-video overflow-hidden rounded-3xl bg-raised ring-1 ring-white/10 transition duration-400 ease-out-soft group-hover:scale-104 group-focus-visible:scale-104 group-focus-visible:ring-4 group-focus-visible:ring-paper motion-reduce:transform-none">
        <Image
          src={movie.artwork.backdrop}
          alt=""
          fill
          sizes="(min-width: 640px) 384px, 70vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent" />
        <div className="absolute inset-x-5 bottom-5">
          <div className="flex items-center gap-2.5">
            <PlayIcon className="size-4" />
            <span className="truncate font-semibold">{movie.title}</span>
            <span className="ml-auto text-sm whitespace-nowrap text-paper/75">{left} left</span>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/25">
            <div
              className="h-full rounded-full bg-paper"
              style={{ width: `${(progress.position / progress.duration) * 100}%` }}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
