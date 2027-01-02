"use client";

import {
  Children,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "./icons";

/**
 * A titled row that scrolls sideways. Swipe or wheel it, use the arrows, or
 * move between cards with the left and right arrow keys.
 */
export function Rail({
  title,
  children,
  itemClassName = "w-[42vw] sm:w-52 lg:w-60 2xl:w-72",
}: {
  title: string;
  children: ReactNode;
  itemClassName?: string;
}) {
  const headingId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const start = list.scrollLeft < 8;
    const end = list.scrollLeft + list.clientWidth > list.scrollWidth - 8;
    setEdges((now) => (now.start === start && now.end === end ? now : { start, end }));
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    // Also fires once straight away, which takes the first measurement.
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [measure]);

  const page = (direction: 1 | -1) =>
    listRef.current?.scrollBy({
      left: direction * listRef.current.clientWidth * 0.8,
      behavior: scrollBehavior(),
    });

  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    const links = [...event.currentTarget.querySelectorAll<HTMLElement>("li a")];
    const index = links.indexOf(document.activeElement as HTMLElement);
    const next = links[index + (event.key === "ArrowRight" ? 1 : -1)];
    if (index < 0 || !next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
    next.scrollIntoView({ behavior: scrollBehavior(), inline: "center", block: "nearest" });
  }

  return (
    <section aria-labelledby={headingId} className="group/rail relative">
      <h2 id={headingId} className="px-gutter text-xl font-semibold tracking-tight sm:text-2xl">
        {title}
      </h2>
      <div className="relative">
        <ul
          ref={listRef}
          onScroll={measure}
          onKeyDown={onKeyDown}
          className="no-scrollbar flex snap-x snap-proximity scroll-px-gutter gap-4 overflow-x-auto overscroll-x-contain px-gutter pt-5 pb-10 sm:gap-6"
        >
          {Children.map(children, (child) => (
            <li className={`shrink-0 snap-start ${itemClassName}`}>{child}</li>
          ))}
        </ul>
        <RailArrow side="left" hidden={edges.start} title={title} onClick={() => page(-1)} />
        <RailArrow side="right" hidden={edges.end} title={title} onClick={() => page(1)} />
      </div>
    </section>
  );
}

const scrollBehavior = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";

/** For the mouse only: the keyboard already has the arrow keys and Tab. */
function RailArrow({
  side,
  hidden,
  title,
  onClick,
}: {
  side: "left" | "right";
  hidden: boolean;
  title: string;
  onClick: () => void;
}) {
  const Chevron = side === "left" ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={`Scroll ${title} ${side}`}
      onClick={onClick}
      className={`glass absolute top-[calc(50%-0.6rem)] z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full opacity-0 transition duration-300 hover:scale-110 motion-reduce:transform-none pointer-fine:grid ${side === "left" ? "left-4" : "right-4"} ${hidden ? "pointer-events-none" : "group-hover/rail:opacity-100"}`}
    >
      <Chevron />
    </button>
  );
}
