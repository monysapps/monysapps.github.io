"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import type { PointerEvent } from "react";
import type { Movie } from "@/lib/types";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const spring = { stiffness: 260, damping: 24 };
const MAX_TILT = 9;

/** A large poster that leans towards the pointer and catches the light. */
export function PosterCard({ movie, sizes }: { movie: Movie; sizes?: string }) {
  const reduceMotion = useReducedMotion();
  const rotateX = useSpring(0, spring);
  const rotateY = useSpring(0, spring);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(0);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgb(255 255 255 / 0.34), transparent 55%)`;

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    rotateY.set((x - 0.5) * 2 * MAX_TILT);
    rotateX.set((0.5 - y) * 2 * MAX_TILT);
    glareX.set(x * 100);
    glareY.set(y * 100);
  }

  function settle() {
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <Link
      href={`/movie/${movie.id}`}
      onPointerMove={onPointerMove}
      onPointerLeave={settle}
      className="group relative block rounded-3xl perspective-[900px] focus-visible:z-10 focus-visible:outline-none"
    >
      <motion.div style={{ rotateX, rotateY }} className="transform-3d">
        <div className="relative aspect-2/3 overflow-hidden rounded-3xl bg-raised shadow-[0_14px_30px_-14px_rgb(0_0_0/0.8)] ring-1 ring-white/10 transition duration-400 ease-out-soft group-hover:scale-106 group-hover:shadow-[0_36px_60px_-22px_rgb(0_0_0/0.95)] group-focus-visible:scale-106 group-focus-visible:shadow-[0_36px_60px_-22px_rgb(0_0_0/0.95)] group-focus-visible:ring-4 group-focus-visible:ring-paper motion-reduce:transform-none">
          <Image
            src={movie.artwork.poster}
            alt={movie.title}
            fill
            sizes={sizes ?? "(min-width: 1280px) 300px, (min-width: 640px) 240px, 46vw"}
            className="object-cover"
          />
          <motion.div
            aria-hidden
            style={{ background: glare }}
            className="absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-400 group-hover:opacity-100"
          />
        </div>
      </motion.div>
    </Link>
  );
}
