import type { CaptionTrack, Playback, VideoSource } from "@/lib/types";

/** The parts of PeerTube's public REST responses that we read. */
type PeerTubeFile = {
  fileUrl?: string;
  resolution?: { id: number; label: string };
};

export type PeerTubeVideo = {
  files?: PeerTubeFile[];
  streamingPlaylists?: { playlistUrl?: string; files?: PeerTubeFile[] }[];
};

export type PeerTubeCaptions = {
  data?: {
    language?: { id: string; label: string };
    /** PeerTube 7.1 and later. */
    fileUrl?: string;
    /** Older servers. Relative to the instance. */
    captionPath?: string;
  }[];
};

/** Turns PeerTube's responses into something the player understands. */
export function toPlayback(
  instance: string,
  video: PeerTubeVideo,
  captions: PeerTubeCaptions,
): Playback {
  const sources: VideoSource[] = [];

  for (const playlist of video.streamingPlaylists ?? []) {
    if (playlist.playlistUrl) {
      sources.push({ type: "hls", url: playlist.playlistUrl, label: "Blender Video" });
    }
  }

  // Progressive files are the backup for HLS, so take one sensible size rather
  // than a 4K original: the largest at or below 1080p, or else the smallest.
  const files = (video.files ?? [])
    .filter((file) => file.fileUrl && file.resolution?.id)
    .sort((a, b) => b.resolution!.id - a.resolution!.id);
  const file = files.find((f) => f.resolution!.id <= 1080) ?? files.at(-1);
  if (file) {
    sources.push({
      type: "mp4",
      url: file.fileUrl!,
      label: `Blender Video, ${file.resolution!.label}`,
    });
  }

  const tracks: CaptionTrack[] = [];
  for (const { language, fileUrl, captionPath } of captions.data ?? []) {
    const url = fileUrl ?? (captionPath && new URL(captionPath, instance).href);
    if (language && url) tracks.push({ language: language.id, label: language.label, url });
  }

  return { sources, captions: tracks };
}
