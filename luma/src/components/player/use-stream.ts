"use client";

import type Hls from "hls.js";
import { useEffect, useState, type RefObject } from "react";
import { getResumePosition, saveProgress } from "@/lib/library";
import type { Playback } from "@/lib/types";

export type CaptionOption = { id: string; language: string; label: string };

type Stream = {
  /** True once every source has been tried. */
  failed: boolean;
  /** Where playback picked up, if it did not start at the beginning. */
  resumedFrom: number;
  captionOptions: CaptionOption[];
  selectCaptions: (option: CaptionOption | null) => void;
};

const SAVE_EVERY_MS = 5000;
const noSelection = () => {};

/**
 * Loads a film into the video element. Tries each source in turn, restores the
 * saved position, and keeps saving it while the film plays.
 */
export function useStream(
  videoRef: RefObject<HTMLVideoElement | null>,
  movieId: string,
  playback: Playback | null,
): Stream {
  const [failed, setFailed] = useState(false);
  const [resumedFrom, setResumedFrom] = useState(0);
  const [captionOptions, setCaptionOptions] = useState<CaptionOption[]>([]);
  const [selector, setSelector] = useState({ select: noSelection as Stream["selectCaptions"] });

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !playback) return;

    const { sources, captions } = playback;
    const abort = new AbortController();
    const { signal } = abort;
    let hls: Hls | null = null;
    let sourceIndex = -1;
    let position = getResumePosition(movieId);
    let announced = false;
    let lastSave = 0;

    // ——— Captions ———
    // Two kinds end up in one list: those inside the HLS stream, and separate
    // WebVTT files. The player draws the text itself, so an active track is
    // "hidden" (running, but not drawn by the browser).

    const sidecarTracks = captions.map((caption) => {
      const element = document.createElement("track");
      element.kind = "subtitles";
      element.label = caption.label;
      element.srclang = caption.language;
      element.src = caption.url;
      video.append(element);
      return { ...caption, element };
    });

    function publishCaptions() {
      const embedded: CaptionOption[] = (hls?.subtitleTracks ?? []).map((track, index) => ({
        id: `hls:${index}`,
        language: track.lang ?? track.name,
        label: track.name,
      }));
      const separate: CaptionOption[] = sidecarTracks.map((track, index) => ({
        id: `file:${index}`,
        language: track.language,
        label: track.label,
      }));
      // Safari's built-in HLS playback adds its tracks straight to the element.
      const native: CaptionOption[] = hls
        ? []
        : subtitleTracks(video!).flatMap((track, index) =>
            sidecarTracks.some(({ element }) => element.track === track)
              ? []
              : { id: `native:${index}`, language: track.language, label: track.label || track.language },
          );
      // A server may offer the same captions both ways. List each language once.
      const all = [...separate, ...embedded, ...native];
      setCaptionOptions(
        all.filter((option, i) => all.findIndex((o) => o.language === option.language) === i),
      );
    }

    function select(option: CaptionOption | null) {
      const [kind, index] = option ? option.id.split(":") : [null, "-1"];
      if (hls) {
        hls.subtitleDisplay = false;
        hls.subtitleTrack = kind === "hls" ? Number(index) : -1;
      }
      const tracks = subtitleTracks(video!);
      const chosen =
        kind === "file"
          ? sidecarTracks[Number(index)]?.element.track
          : kind === "native"
            ? tracks[Number(index)]
            : null;
      for (const track of tracks) {
        // hls.js looks after the tracks it created.
        if (kind === "hls" && !sidecarTracks.some(({ element }) => element.track === track)) continue;
        track.mode = track === chosen ? "hidden" : "disabled";
      }
    }

    // ——— Position ———

    function save() {
      if (!video!.seeking && video!.readyState > 0) {
        position = video!.currentTime;
        saveProgress(movieId, position, video!.duration);
      }
    }

    video.addEventListener(
      "loadedmetadata",
      () => {
        if (position > 0 && Math.abs(video.currentTime - position) > 1) video.currentTime = position;
        if (!announced) setResumedFrom(position);
        announced = true;
        publishCaptions();
      },
      { signal },
    );
    video.addEventListener(
      "timeupdate",
      () => {
        if (video.currentTime > 0) position = video.currentTime;
        if (Date.now() - lastSave < SAVE_EVERY_MS) return;
        lastSave = Date.now();
        save();
      },
      { signal },
    );
    video.addEventListener("pause", save, { signal });
    window.addEventListener("pagehide", save, { signal });
    video.textTracks.addEventListener("addtrack", publishCaptions, { signal });

    // ——— Sources ———

    async function tryNext() {
      sourceIndex += 1;
      hls?.destroy();
      hls = null;
      const source = sources[sourceIndex];
      if (!source) {
        setFailed(true);
        return;
      }

      if (source.type === "hls") {
        const { default: HlsPlayer } = await import("hls.js");
        if (signal.aborted) return;

        if (HlsPlayer.isSupported()) {
          const player = new HlsPlayer({
            startPosition: position > 0 ? position : -1,
            capLevelToPlayerSize: true,
            backBufferLength: 60,
          });
          hls = player;
          let recovered = false;
          player.subtitleDisplay = false;
          player.on(HlsPlayer.Events.SUBTITLE_TRACKS_UPDATED, publishCaptions);
          player.on(HlsPlayer.Events.ERROR, (_event, data) => {
            if (!data.fatal || hls !== player) return;
            if (data.type === HlsPlayer.ErrorTypes.MEDIA_ERROR && !recovered) {
              recovered = true;
              player.recoverMediaError();
            } else {
              console.warn(`[luma] ${source.label} failed: ${data.details}`);
              void tryNext();
            }
          });
          player.loadSource(source.url);
          player.attachMedia(video!);
          play();
          return;
        }
        if (!video!.canPlayType("application/vnd.apple.mpegurl")) {
          void tryNext();
          return;
        }
      }

      video!.src = source.url;
      play();
    }

    // hls.js reports its own errors. This covers sources the browser plays itself.
    video.addEventListener("error", () => !hls && void tryNext(), { signal });

    /** Browsers may refuse to start with sound. The viewer then presses play. */
    function play() {
      video!.play().catch(() => {});
    }

    // Deferred so that React's development double-mount only starts one stream.
    const start = setTimeout(() => {
      setFailed(false);
      setSelector({ select });
      void tryNext();
    });

    return () => {
      clearTimeout(start);
      save();
      abort.abort();
      hls?.destroy();
      hls = null;
      sidecarTracks.forEach(({ element }) => element.remove());
      video.removeAttribute("src");
      video.load();
    };
  }, [videoRef, movieId, playback]);

  return { failed, resumedFrom, captionOptions, selectCaptions: selector.select };
}

export function subtitleTracks(video: HTMLVideoElement): TextTrack[] {
  return [...video.textTracks].filter(
    (track) => track.kind === "subtitles" || track.kind === "captions",
  );
}
