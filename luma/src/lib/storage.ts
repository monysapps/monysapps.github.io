"use client";

import { useSyncExternalStore } from "react";

/**
 * A value kept in localStorage and shared by every component and tab.
 * The server, and the first client render, always see `initial`.
 */
export function createStore<T>(key: string, initial: T, isValid: (value: unknown) => value is T) {
  const listeners = new Set<() => void>();
  let cachedRaw: string | null | undefined;
  let cached = initial;

  function get(): T {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      // Storage can be blocked. Fall through to whatever we hold in memory.
      return cached;
    }
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cached = initial;
      try {
        const value: unknown = raw === null ? initial : JSON.parse(raw);
        if (isValid(value)) cached = value;
      } catch {
        // Someone else's data, or damaged. Start again.
      }
    }
    return cached;
  }

  function set(update: (current: T) => T) {
    const next = update(get());
    const raw = JSON.stringify(next);
    cached = next;
    try {
      window.localStorage.setItem(key, raw);
      cachedRaw = raw;
    } catch {
      // Full or blocked: the value still holds until the page is closed.
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  }

  return { get, set, use: () => useSyncExternalStore(subscribe, get, () => initial) };
}

const noop = () => () => {};

/** False on the server and during hydration, so stored data can show a skeleton. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);
