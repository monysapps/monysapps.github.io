"use client";

import Link from "next/link";
import { formatTime } from "@/lib/format";
import { clearProgress, resumePosition, useProgress } from "@/lib/library";
import type { Movie } from "@/lib/types";
import { PlayIcon, RewindIcon } from "./icons";

export const buttonStyle =
  "inline-flex h-13 items-center justify-center gap-2.5 rounded-full px-7 text-lg font-semibold whitespace-nowrap transition duration-300 ease-out-soft hover:scale-104 active:scale-97 motion-reduce:transform-none";

/** Says "Resume" once the film has been started. */
export function PlayButton({ movie, restart = false }: { movie: Movie; restart?: boolean }) {
  const position = resumePosition(useProgress()[movie.id]);
  const href = `/watch/${movie.id}`;
  return (
    <>
      <Link href={href} className={`${buttonStyle} bg-paper text-ink hover:bg-white`}>
        <PlayIcon />
        {position > 0 ? (
          <>
            Resume <span className="font-medium tabular-nums opacity-60">{formatTime(position)}</span>
          </>
        ) : (
          "Play"
        )}
        <span className="sr-only">{movie.title}</span>
      </Link>
      {restart && position > 0 && (
        <Link
          href={href}
          onClick={() => clearProgress(movie.id)}
          className={`${buttonStyle} glass`}
        >
          <RewindIcon />
          Start over
        </Link>
      )}
    </>
  );
}
