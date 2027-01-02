"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { buttonStyle } from "@/components/play-button";
import {
  CaptionsIcon,
  CheckIcon,
  ChevronLeftIcon,
  ExpandIcon,
  ForwardIcon,
  MutedIcon,
  PauseIcon,
  PlayIcon,
  RewindIcon,
  ShrinkIcon,
  VolumeIcon,
} from "@/components/icons";
import { formatTime, speakTime } from "@/lib/format";
import { getPlayerPrefs, savePlayerPrefs } from "@/lib/library";
import type { Movie, Playback } from "@/lib/types";
import { Captions } from "./captions";
import { useStream, type CaptionOption } from "./use-stream";

const HIDE_AFTER_MS = 3000;
const SKIP_SECONDS = 10;

/** Only on iPhone, where just the video itself can go full screen. */
type IPhoneVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

export function Player({ movie, next }: { movie: Movie; next: Movie | null }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <PlayerAttempt
      key={`${movie.id}-${attempt}`}
      movie={movie}
      next={next}
      onRetry={() => setAttempt(attempt + 1)}
    />
  );
}

function PlayerAttempt({
  movie,
  next,
  onRetry,
}: {
  movie: Movie;
  next: Movie | null;
  onRetry: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [playback, setPlayback] = useState<Playback | null>(null);
  const [unreachable, setUnreachable] = useState(false);
  const stream = useStream(videoRef, movie.id, playback);
  const failed = unreachable || stream.failed;

  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [ended, setEnded] = useState(false);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [captions, setCaptions] = useState<CaptionOption | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [awake, setAwake] = useState(true);
  const [resumeNoticeClosed, setResumeNoticeClosed] = useState(false);

  // ——— Load ———

  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/playback/${movie.id}`, { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Playback request failed: ${response.status}`);
        return response.json() as Promise<Playback>;
      })
      .then(setPlayback)
      .catch(() => !abort.signal.aborted && setUnreachable(true));
    return () => abort.abort();
  }, [movie.id]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const saved = getPlayerPrefs();
    video.volume = saved.volume;
    video.muted = saved.muted;
  }, []);

  // ——— Captions ———

  const { captionOptions, selectCaptions, resumedFrom } = stream;

  const chooseCaptions = useCallback(
    (option: CaptionOption | null) => {
      setCaptions(option);
      selectCaptions(option);
    },
    [selectCaptions],
  );

  // Apply the viewer's usual language once the film's tracks are known.
  const captionKey = captionOptions.map((option) => option.id).join();
  useEffect(() => {
    const language = getPlayerPrefs().captions;
    const option = captionOptions.find((o) => o.language === language) ?? null;
    const timer = setTimeout(() => chooseCaptions(option));
    return () => clearTimeout(timer);
    // The list is rebuilt often. Its contents are what matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [captionKey, chooseCaptions]);

  const pickCaptions = (option: CaptionOption | null) => {
    chooseCaptions(option);
    savePlayerPrefs({ captions: option?.language ?? null });
    setMenuOpen(false);
  };

  // ——— Actions ———

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  }, []);

  const seek = useCallback((to: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.min(Math.max(0, to), video.duration);
    setTime(video.currentTime);
  }, []);

  const skip = useCallback(
    (by: number) => seek((videoRef.current?.currentTime ?? 0) + by),
    [seek],
  );

  const changeVolume = useCallback((to: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = Math.min(Math.max(0, to), 1);
    video.muted = video.volume === 0;
    savePlayerPrefs({ volume: video.volume || 1, muted: video.muted });
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) video.volume = 1;
    savePlayerPrefs({ muted: video.muted });
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (containerRef.current?.requestFullscreen) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      (videoRef.current as IPhoneVideo | null)?.webkitEnterFullscreen?.();
    }
  }, []);

  const restart = () => {
    seek(0);
    setResumeNoticeClosed(true);
    videoRef.current?.play().catch(() => {});
  };

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", update);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, []);

  // ——— Controls fade out while nothing happens ———

  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wake = useCallback(() => {
    setAwake(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setAwake(false), HIDE_AFTER_MS);
  }, []);
  useEffect(() => () => clearTimeout(hideTimer.current), []);

  const showControls = awake || !playing || menuOpen || failed;

  // ——— Keyboard ———

  const cycleCaptions = useCallback(() => {
    if (captionOptions.length === 0) return;
    const language = getPlayerPrefs().captions;
    const option = captions
      ? null
      : (captionOptions.find((o) => o.language === language) ??
        captionOptions.find((o) => o.language.startsWith("en")) ??
        captionOptions[0]);
    chooseCaptions(option);
    savePlayerPrefs({ captions: option?.language ?? null });
  }, [captionOptions, captions, chooseCaptions]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      wake();
      const target = event.target as HTMLElement;
      const onControl = Boolean(target.closest("button, a"));
      const onSlider = target instanceof HTMLInputElement;

      const actions: Record<string, (() => void) | undefined> = {
        " ": onControl ? undefined : togglePlay,
        k: togglePlay,
        ArrowLeft: onSlider ? undefined : () => skip(-SKIP_SECONDS),
        ArrowRight: onSlider ? undefined : () => skip(SKIP_SECONDS),
        ArrowUp: onSlider ? undefined : () => changeVolume((videoRef.current?.volume ?? 1) + 0.1),
        ArrowDown: onSlider ? undefined : () => changeVolume((videoRef.current?.volume ?? 1) - 0.1),
        m: toggleMute,
        f: toggleFullscreen,
        c: cycleCaptions,
        Escape: () => setMenuOpen(false),
      };
      const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
      if (!action) return;
      if (event.key !== "Escape") event.preventDefault();
      action();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [wake, togglePlay, skip, changeVolume, toggleMute, toggleFullscreen, cycleCaptions]);

  const percent = (value: number) => (duration > 0 ? `${(value / duration) * 100}%` : "0%");
  const silent = muted || volume === 0;

  return (
    <div
      ref={containerRef}
      onPointerMove={wake}
      onFocus={wake}
      className={`fixed inset-0 overflow-hidden bg-black ${showControls ? "" : "cursor-none"}`}
    >
      <video
        ref={videoRef}
        playsInline
        aria-label={movie.title}
        className="absolute inset-0 size-full object-contain"
        onClick={(event) => {
          // A tap shows the controls first. A mouse click plays or pauses.
          const touch = (event.nativeEvent as unknown as globalThis.PointerEvent).pointerType === "touch";
          if (menuOpen) setMenuOpen(false);
          else if (!touch || showControls) togglePlay();
          wake();
        }}
        onDoubleClick={toggleFullscreen}
        onPlay={() => {
          setPlaying(true);
          setEnded(false);
          wake();
        }}
        onPause={() => setPlaying(false)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onWaiting={() => setWaiting(true)}
        onSeeking={() => setEnded(false)}
        onEnded={() => setEnded(true)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        onDurationChange={(event) => {
          const { duration: length } = event.currentTarget;
          setDuration(Number.isFinite(length) ? length : 0);
        }}
        onProgress={(event) => {
          const { buffered: ranges, currentTime } = event.currentTarget;
          for (let i = 0; i < ranges.length; i++) {
            if (ranges.start(i) <= currentTime + 0.5 && ranges.end(i) >= currentTime) {
              setBuffered(ranges.end(i));
            }
          }
        }}
        onVolumeChange={(event) => {
          setVolume(event.currentTarget.volume);
          setMuted(event.currentTarget.muted);
        }}
      />

      <Captions videoRef={videoRef} raised={showControls} />

      {waiting && !failed && !ended && <Loading movie={movie} started={duration > 0} />}
      {failed && <Failed movie={movie} onRetry={onRetry} />}
      {ended && !failed && <UpNext next={next} onReplay={restart} />}

      {/* Top bar */}
      <div
        className={`absolute inset-x-0 top-0 flex items-center gap-4 bg-linear-to-b from-black/80 to-transparent px-gutter pt-[max(1.25rem,env(safe-area-inset-top))] pb-16 transition-opacity duration-300 ${showControls ? "" : "pointer-events-none opacity-0"}`}
      >
        <Link
          href={`/movie/${movie.id}`}
          aria-label={`Back to ${movie.title}`}
          className="glass grid size-12 shrink-0 place-items-center rounded-full transition hover:scale-106 motion-reduce:transform-none"
        >
          <ChevronLeftIcon />
        </Link>
        <h1 className="truncate text-xl font-semibold tracking-tight">{movie.title}</h1>
      </div>

      {/* Bottom bar */}
      {!failed && (
        <div
          className={`absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/45 to-transparent px-gutter pt-24 pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-opacity duration-300 ${showControls ? "" : "pointer-events-none opacity-0"}`}
        >
          <AnimatePresence>
            {resumedFrom > 0 && !resumeNoticeClosed && showControls && !ended && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-3 flex items-center gap-4"
              >
                <p role="status">Resumed from {formatTime(resumedFrom)}</p>
                <button
                  type="button"
                  onClick={restart}
                  className="font-semibold underline decoration-white/40 underline-offset-4 hover:decoration-paper"
                >
                  Start over
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <input
            type="range"
            aria-label="Position"
            aria-valuetext={`${speakTime(time)} of ${speakTime(duration)}`}
            min={0}
            max={duration || 1}
            step={1}
            value={Math.min(time, duration || 1)}
            disabled={duration === 0}
            onChange={(event) => seek(Number(event.target.value))}
            style={{ "--fill": percent(time), "--buffer": percent(Math.max(buffered, time)) } as CSSProperties}
            className="slider block w-full"
          />

          <div className="mt-1 flex items-center gap-1 sm:gap-2">
            <ControlButton label={playing ? "Pause" : "Play"} onClick={togglePlay}>
              {playing ? <PauseIcon className="size-6" /> : <PlayIcon className="size-6" />}
            </ControlButton>
            <ControlButton label="Back 10 seconds" onClick={() => skip(-SKIP_SECONDS)}>
              <RewindIcon className="size-6" />
            </ControlButton>
            <ControlButton label="Forward 10 seconds" onClick={() => skip(SKIP_SECONDS)}>
              <ForwardIcon className="size-6" />
            </ControlButton>
            <p className="ml-2 text-sm whitespace-nowrap text-paper/85 tabular-nums sm:text-base">
              {formatTime(time)} <span className="text-paper/55">/ {formatTime(duration)}</span>
            </p>

            <div className="ml-auto flex items-center gap-1 sm:gap-2">
              <ControlButton label={silent ? "Unmute" : "Mute"} onClick={toggleMute}>
                {silent ? <MutedIcon className="size-6" /> : <VolumeIcon className="size-6" />}
              </ControlButton>
              <input
                type="range"
                aria-label="Volume"
                aria-valuetext={`${Math.round((silent ? 0 : volume) * 100)}%`}
                min={0}
                max={1}
                step={0.05}
                value={silent ? 0 : volume}
                onChange={(event) => changeVolume(Number(event.target.value))}
                style={{ "--fill": `${(silent ? 0 : volume) * 100}%`, "--buffer": "0%" } as CSSProperties}
                className="slider hidden w-24 md:block"
              />
              <CaptionMenu
                open={menuOpen}
                onToggle={() => setMenuOpen(!menuOpen)}
                options={captionOptions}
                selected={captions}
                onSelect={pickCaptions}
              />
              <ControlButton
                label={fullscreen ? "Exit full screen" : "Full screen"}
                onClick={toggleFullscreen}
              >
                {fullscreen ? <ShrinkIcon className="size-6" /> : <ExpandIcon className="size-6" />}
              </ControlButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ControlButton({
  label,
  onClick,
  children,
  ...props
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
} & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full transition-colors hover:bg-white/15 aria-expanded:bg-white/15"
      {...props}
    >
      {children}
    </button>
  );
}

function CaptionMenu({
  open,
  onToggle,
  options,
  selected,
  onSelect,
}: {
  open: boolean;
  onToggle: () => void;
  options: CaptionOption[];
  selected: CaptionOption | null;
  onSelect: (option: CaptionOption | null) => void;
}) {
  const choices: (CaptionOption | null)[] = [null, ...options];
  return (
    <div className="relative">
      <ControlButton label="Captions" aria-expanded={open} onClick={onToggle}>
        <span className="relative">
          <CaptionsIcon className="size-6" />
          {selected && (
            <span className="absolute inset-x-1 -bottom-2 h-0.5 rounded-full bg-lamp" />
          )}
        </span>
      </ControlButton>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute right-0 bottom-14 max-h-[50svh] w-60 origin-bottom-right overflow-y-auto rounded-2xl border border-white/10 bg-raised/95 p-2 shadow-2xl"
          >
            {options.length === 0 ? (
              <p className="px-3 py-2 text-muted">This film has no captions.</p>
            ) : (
              <div role="group" aria-label="Captions">
                {choices.map((option) => {
                  const active = option?.id === selected?.id;
                  return (
                    <button
                      key={option?.id ?? "off"}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelect(option)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left font-medium hover:bg-white/10"
                    >
                      {option?.label ?? "Off"}
                      {active && <CheckIcon />}
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** First load shows the film's artwork. Later stalls show only the spinner. */
function Loading({ movie, started }: { movie: Movie; started: boolean }) {
  return (
    <div role="status" className="pointer-events-none absolute inset-0 grid place-items-center">
      {!started && (
        <Image
          src={movie.artwork.backdrop}
          alt=""
          fill
          sizes="100vw"
          loading="eager"
          className="object-cover opacity-35 blur-xl"
        />
      )}
      <span className="relative size-12 animate-spin rounded-full border-3 border-white/25 border-t-paper motion-reduce:animate-pulse" />
      <span className="sr-only">Loading {movie.title}</span>
    </div>
  );
}

function Failed({ movie, onRetry }: { movie: Movie; onRetry: () => void }) {
  return (
    <div role="alert" className="absolute inset-0 grid place-items-center px-gutter text-center">
      <Image
        src={movie.artwork.backdrop}
        alt=""
        fill
        sizes="100vw"
        loading="eager"
        className="object-cover opacity-25 blur-xl"
      />
      <div className="relative max-w-md">
        <h2 className="title-type text-5xl">This film won’t load</h2>
        <p className="mt-4 text-lg text-pretty text-paper/80">
          Its video server isn’t answering. Check your connection, then try again.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onRetry} className={`${buttonStyle} bg-paper text-ink`}>
            Try again
          </button>
          <Link href={`/movie/${movie.id}`} className={`${buttonStyle} glass`}>
            Back to film
          </Link>
        </div>
      </div>
    </div>
  );
}

function UpNext({ next, onReplay }: { next: Movie | null; onReplay: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 grid place-items-center bg-black/75 px-gutter"
    >
      <div className="flex flex-col items-center gap-7 text-center sm:flex-row sm:text-left">
        {next && (
          <div className="relative aspect-2/3 w-28 overflow-hidden rounded-2xl ring-1 ring-white/15 sm:w-44">
            <Image src={next.artwork.poster} alt="" fill sizes="176px" className="object-cover" />
          </div>
        )}
        <div>
          {next && (
            <>
              <p className="text-paper/70">Up next</p>
              <h2 className="title-type mt-1 text-4xl sm:text-5xl">{next.title}</h2>
            </>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
            {next && (
              <Link href={`/watch/${next.id}`} className={`${buttonStyle} bg-paper text-ink`}>
                <PlayIcon />
                Play next
              </Link>
            )}
            <button type="button" onClick={onReplay} className={`${buttonStyle} glass`}>
              <RewindIcon />
              Watch again
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
