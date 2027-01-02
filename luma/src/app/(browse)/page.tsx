import { Hero } from "@/components/hero";
import { MovieRail } from "@/components/movie-rail";
import { PersonalRails } from "@/components/personal-rails";
import { getMovies } from "@/lib/catalog";

const FEATURED = 5;
const QUICK_SECONDS = 5 * 60;

export default async function HomePage() {
  const movies = await getMovies();
  const inGenre = (...genres: string[]) =>
    movies.filter((movie) => movie.genres.some((genre) => genres.includes(genre)));

  return (
    <>
      <h1 className="sr-only">Luma</h1>
      <Hero movies={movies.slice(0, FEATURED)} />
      <div className="relative z-10 -mt-12 space-y-4">
        <PersonalRails movies={movies} />
        <MovieRail title="Open movies" movies={movies} />
        <MovieRail
          title="Under five minutes"
          movies={movies.filter((movie) => movie.runtimeSeconds < QUICK_SECONDS)}
        />
        <MovieRail title="Other worlds" movies={inGenre("Science Fiction", "Fantasy")} />
        <MovieRail title="Just for laughs" movies={inGenre("Comedy")} />
      </div>
    </>
  );
}
