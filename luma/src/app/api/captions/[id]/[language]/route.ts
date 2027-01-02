import { getVideoProvider } from "@/lib/video";

/**
 * GET /api/captions/sintel/en → WebVTT.
 * The address comes from the provider, never from the request, so this can't be
 * used to fetch arbitrary URLs.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/captions/[id]/[language]">,
) {
  const { id, language } = await params;
  try {
    const playback = await getVideoProvider().getPlayback(id);
    const track = playback?.captions.find((caption) => caption.language === language);
    if (!track) return new Response("No such captions", { status: 404 });

    const upstream = await fetch(track.url, { signal: AbortSignal.timeout(8000) });
    const text = upstream.ok ? await upstream.text() : "";
    if (!text.replace(/^\uFEFF/, "").startsWith("WEBVTT")) throw new Error("Not a WebVTT file");

    return new Response(text, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "cache-control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error(`[luma] No ${language} captions for ${id}:`, error);
    return new Response("Captions can't be reached", { status: 502 });
  }
}
