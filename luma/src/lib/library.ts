"use client";

import { createStore } from "./storage";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

// ——— Watchlist: film ids, newest first ———

const watchlist = createStore<string[]>(
  "luma:watchlist",
  [],
  (value): value is string[] => Array.isArray(value) && value.every((id) => typeof id === "string"),
);

export const useWatchlist = watchlist.use;

export function toggleWatchlist(id: string) {
  watchlist.set((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [id, ...ids]));
}

// ——— Progress: where each film was left ———

export type Progress = { position: number; duration: number; updatedAt: number };

const progress = createStore<Record<string, Progress>>(
  "luma:progress",
  {},
  (value): value is Record<string, Progress> =>
    isRecord(value) &&
    Object.values(value).every(
      (p) =>
        isRecord(p) &&
        Number.isFinite(p.position) &&
        Number.isFinite(p.duration) &&
        Number.isFinite(p.updatedAt),
    ),
);

export const useProgress = progress.use;

/** Too early to be worth resuming. */
const MIN_POSITION = 5;
/** Past this point only credits are left, so the film counts as watched. */
const FINISHED_AT = 0.95;

/** Seconds to resume from, or 0 to start at the beginning. */
export function resumePosition(saved: Pick<Progress, "position" | "duration"> | undefined) {
  if (!saved || saved.duration <= 0 || saved.position < MIN_POSITION) return 0;
  return saved.position / saved.duration >= FINISHED_AT ? 0 : saved.position;
}

export const getResumePosition = (id: string) => resumePosition(progress.get()[id]);

export function saveProgress(id: string, position: number, duration: number) {
  if (!Number.isFinite(duration) || duration <= 0) return;
  if (resumePosition({ position, duration }) === 0) {
    clearProgress(id);
    return;
  }
  progress.set((all) => ({ ...all, [id]: { position, duration, updatedAt: Date.now() } }));
}

export function clearProgress(id: string) {
  if (!(id in progress.get())) return;
  progress.set((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== id)));
}

// ——— Player preferences ———

type PlayerPrefs = { captions: string | null; volume: number; muted: boolean };

const prefs = createStore<PlayerPrefs>(
  "luma:player",
  { captions: null, volume: 1, muted: false },
  (value): value is PlayerPrefs =>
    isRecord(value) &&
    (value.captions === null || typeof value.captions === "string") &&
    typeof value.volume === "number" &&
    value.volume >= 0 &&
    value.volume <= 1 &&
    typeof value.muted === "boolean",
);

export const getPlayerPrefs = prefs.get;
export const savePlayerPrefs = (changes: Partial<PlayerPrefs>) =>
  prefs.set((current) => ({ ...current, ...changes }));
