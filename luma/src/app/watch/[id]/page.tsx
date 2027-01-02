import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Player } from "@/components/player/player";
import { getMovie, getMovies } from "@/lib/catalog";
import { relatedMovies } from "@/lib/search";

export async function generateStaticParams() {
  return (await getMovies()).map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/watch/[id]">): Promise<Metadata> {
  const movie = await getMovie((await params).id);
  return { title: movie ? `Watching ${movie.title}` : "Not found" };
}

export default async function WatchPage({ params }: PageProps<"/watch/[id]">) {
  const movie = await getMovie((await params).id);
  if (!movie) notFound();
  const [next = null] = relatedMovies(await getMovies(), movie, 1);
  return (
    <main>
      <Player movie={movie} next={next} />
    </main>
  );
}
