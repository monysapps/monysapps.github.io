"use client";

import { useEffect, useState, type RefObject } from "react";
import { subtitleTracks } from "./use-stream";

/** Draws the active caption cues, lifted clear of the controls when they show. */
export function Captions({
  videoRef,
  raised,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  raised: boolean;
}) {
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const abort = new AbortController();
    const { signal } = abort;

    const update = () =>
      setLines(
        subtitleTracks(video)
          .filter((track) => track.mode === "hidden")
          .flatMap((track) => [...(track.activeCues ?? [])])
          // Cues can hold markup such as <i>. Keep the words.
          .map((cue) => (cue as VTTCue).getCueAsHTML().textContent?.trim() ?? "")
          .filter(Boolean),
      );

    const watch = (track: TextTrack) => track.addEventListener("cuechange", update, { signal });
    [...video.textTracks].forEach(watch);
    video.textTracks.addEventListener("addtrack", (e) => e.track && watch(e.track), { signal });
    video.textTracks.addEventListener("change", update, { signal });
    video.addEventListener("seeked", update, { signal });
    return () => abort.abort();
  }, [videoRef]);

  if (lines.length === 0) return null;
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 flex flex-col items-center gap-1 px-6 text-center transition-[bottom] duration-300 ${raised ? "bottom-36" : "bottom-10"}`}
    >
      {lines.map((line, index) => (
        <p
          key={`${index}-${line}`}
          className="max-w-[40ch] rounded-lg bg-black/70 px-3 py-1 text-[clamp(1.05rem,2.3vw,2rem)] leading-snug font-medium text-balance whitespace-pre-line"
        >
          {line}
        </p>
      ))}
    </div>
  );
}
