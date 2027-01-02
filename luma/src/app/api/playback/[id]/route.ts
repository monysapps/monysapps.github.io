import type { Playback } from "@/lib/types";
import { getVideoProvider } from "@/lib/video";

/** GET /api/playback/sintel → sources and captions for the player. */
export async function GET(_request: Request, { params }: RouteContext<"/api/playback/[id]">) {
  const { id } = await params;
  try {
    const playback = await getVideoProvider().getPlayback(id);
    if (!playback) return Response.json({ error: "Unknown film" }, { status: 404 });

    // Browsers refuse caption files from another origin, so serve them from ours.
    const body: Playback = {
      sources: playback.sources,
      captions: playback.captions.map((track) => ({
        ...track,
        url: `/api/captions/${encodeURIComponent(id)}/${encodeURIComponent(track.language)}`,
      })),
    };
    return Response.json(body);
  } catch (error) {
    console.error(`[luma] No playback for ${id}:`, error);
    return Response.json({ error: "The video source can't be reached" }, { status: 502 });
  }
}
