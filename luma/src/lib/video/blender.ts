import "server-only";
import { cacheLife } from "next/cache";
import type { Movie, Playback, VideoProvider } from "@/lib/types";
import { blenderFilms, type BlenderFilm } from "./blender-catalog";
import { toPlayback, type PeerTubeCaptions, type PeerTubeVideo } from "./peertube";

const INSTANCE = "https://video.blender.org";

/** Errors are thrown rather than returned so that a failure is never cached. */
async function fetchPlayback(peertubeId: string): Promise<Playback> {
  "use cache";
  cacheLife("hours");

  const get = async <T>(path: string): Promise<T> => {
    const response = await fetch(`${INSTANCE}/api/v1/videos/${peertubeId}${path}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Blender Video answered ${response.status}`);
    return response.json();
  };

  const [video, captions] = await Promise.all([
    get<PeerTubeVideo>(""),
    // A film without captions is still worth playing.
    get<PeerTubeCaptions>("/captions").catch((): PeerTubeCaptions => ({})),
  ]);
  return toPlayback(INSTANCE, video, captions);
}

function toMovie({ peertubeId, testStreams, ...movie }: BlenderFilm): Movie {
  void peertubeId;
  void testStreams;
  return movie;
}

/** Blender's open movies, streamed from Blender's own public video server. */
export const blenderProvider: VideoProvider = {
  id: "blender",
  name: "Blender Open Movies",

  async listMovies() {
    return blenderFilms.map(toMovie);
  },

  async getMovie(id) {
    const film = blenderFilms.find((f) => f.id === id);
    return film ? toMovie(film) : null;
  },

  async getPlayback(id) {
    const film = blenderFilms.find((f) => f.id === id);
    if (!film) return null;

    const testStreams = film.testStreams ?? [];
    try {
      const playback = await fetchPlayback(film.peertubeId);
      // HLS adapts to the connection, so it goes ahead of the fixed-size MP4.
      const sources = [...playback.sources, ...testStreams].sort(
        (a, b) => Number(b.type === "hls") - Number(a.type === "hls"),
      );
      return { ...playback, sources };
    } catch (error) {
      if (testStreams.length === 0) throw error;
      console.warn(`[luma] Using only the test stream for ${id}:`, error);
      return { sources: testStreams, captions: [] };
    }
  },
};
