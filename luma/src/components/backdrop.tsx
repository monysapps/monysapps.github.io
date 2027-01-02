import Image from "next/image";
import type { Movie } from "@/lib/types";

/** Full-bleed artwork that melts into the page at the bottom and left. */
export function Backdrop({ movie, preload = false }: { movie: Movie; preload?: boolean }) {
  return (
    <Image
      src={movie.artwork.backdrop}
      alt=""
      fill
      sizes="100vw"
      preload={preload}
      className="object-cover object-[72%_50%] md:object-center"
    />
  );
}

export function BackdropShade() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(7_8_12/0.82),rgb(7_8_12/0.38)_38%,transparent_66%)] max-md:opacity-40" />
      <div className="absolute inset-x-0 bottom-0 h-3/4 max-md:h-[92%] bg-[linear-gradient(0deg,var(--color-ink)_4%,rgb(7_8_12/0.72)_30%,rgb(7_8_12/0.25)_62%,transparent)]" />
    </div>
  );
}
