import "server-only";
import type { VideoProvider } from "@/lib/types";
import { blenderProvider } from "./blender";

/** Swap this to stream a different catalogue. */
export function getVideoProvider(): VideoProvider {
  return blenderProvider;
}
