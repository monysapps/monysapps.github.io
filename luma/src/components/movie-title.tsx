import Image from "next/image";
import type { Movie } from "@/lib/types";

/** The film's own lettering where we have it, otherwise plain type. */
export function MovieTitle({
  movie,
  as: Heading = "h1",
  eager = false,
}: {
  movie: Movie;
  as?: "h1" | "h2";
  eager?: boolean;
}) {
  const art = movie.artwork.title;
  return (
    <Heading className="title-type text-5xl text-balance sm:text-7xl lg:text-8xl">
      {art ? (
        <Image
          src={art.src}
          width={art.width}
          height={art.height}
          alt={movie.title}
          loading={eager ? "eager" : "lazy"}
          className="h-auto max-h-[20svh] md:max-h-[26svh] w-auto max-w-[min(100%,34rem)] object-contain object-left-bottom"
        />
      ) : (
        movie.title
      )}
    </Heading>
  );
}
