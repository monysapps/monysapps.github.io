import { getMovies } from "@/lib/catalog";
import { searchMovies } from "@/lib/search";

/** GET /api/movies?q=dragon&genre=Fantasy */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").slice(0, 100);
  return Response.json({
    movies: searchMovies(await getMovies(), query, searchParams.get("genre")),
  });
}
