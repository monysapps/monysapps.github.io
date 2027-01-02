import type { Metadata } from "next";
import { WatchlistView } from "@/components/watchlist-view";
import { getMovies } from "@/lib/catalog";

export const metadata: Metadata = { title: "Watchlist" };

export default async function WatchlistPage() {
  return (
    <div className="pt-28">
      <h1 className="title-type px-gutter pb-8 text-5xl sm:text-6xl">Watchlist</h1>
      <WatchlistView movies={await getMovies()} />
    </div>
  );
}
