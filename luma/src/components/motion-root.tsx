"use client";

import { MotionConfig } from "motion/react";

/** `user` turns off movement for people who ask for reduced motion. */
export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
