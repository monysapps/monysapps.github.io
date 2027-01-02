"use client";

import { useSyncExternalStore } from "react";

const query = () => window.matchMedia("(prefers-reduced-motion: reduce)");

function subscribe(listener: () => void) {
  const media = query();
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

/** Like Motion's hook, but safe to use for markup: it never differs while hydrating. */
export const useReducedMotion = () =>
  useSyncExternalStore(subscribe, () => query().matches, () => false);
