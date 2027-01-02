import { formatRuntime } from "@/lib/format";
import type { Movie } from "@/lib/types";

export function MovieMeta({ movie, className = "" }: { movie: Movie; className?: string }) {
  const facts = [String(movie.year), formatRuntime(movie.runtimeSeconds), movie.genres.join(", ")];
  return (
    <ul className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-medium ${className}`}>
      {facts.map((fact, index) => (
        <li key={fact} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden className="size-1 rounded-full bg-current opacity-50" />}
          {fact}
        </li>
      ))}
    </ul>
  );
}
