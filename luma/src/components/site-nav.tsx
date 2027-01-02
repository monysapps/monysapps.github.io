"use client";

import { motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookmarkIcon, HomeIcon, LumaMark, SearchIcon } from "./icons";

const tabs = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/search", label: "Search", icon: SearchIcon },
  { href: "/watchlist", label: "Watchlist", icon: BookmarkIcon },
];

export function SiteNav() {
  const pathname = usePathname();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 40));

  return (
    <>
      <a
        href="#main"
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-full bg-paper px-5 py-2.5 font-semibold text-ink focus:translate-y-0"
      >
        Skip to content
      </a>

      {/* Darkens as the page scrolls so the bar stays legible over any artwork. */}
      <div
        aria-hidden
        className={`pointer-events-none fixed inset-x-0 top-0 z-30 h-32 bg-linear-to-b from-ink/85 to-transparent transition-opacity duration-500 ${scrolled ? "opacity-100" : "opacity-0"}`}
      />

      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-gutter pt-[max(1.1rem,env(safe-area-inset-top))]">
        <div className="relative flex h-12 items-center md:justify-center">
          <Link
            href="/"
            aria-label="Luma home"
            className="pointer-events-auto flex items-center gap-2 rounded-full text-2xl font-semibold tracking-tight md:absolute md:left-0"
          >
            <LumaMark className="size-7" />
            Luma
          </Link>

          <nav
            aria-label="Main"
            className={`glass pointer-events-auto hidden rounded-full p-1 transition-transform duration-500 ease-out-soft motion-reduce:transition-none md:block ${scrolled ? "scale-95" : ""}`}
          >
            <ul className="flex">
              {tabs.map(({ href, label }) => {
                const active = pathname === href;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={`relative block rounded-full px-6 py-2 font-medium transition-colors ${active ? "text-ink" : "text-paper/80 hover:text-paper"}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-pill"
                          className="absolute inset-0 rounded-full bg-paper"
                          transition={{ type: "spring", stiffness: 420, damping: 36 }}
                        />
                      )}
                      <span className="relative">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </header>

      <nav
        aria-label="Main"
        className="glass glass-dark fixed inset-x-5 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm rounded-full p-1.5 md:hidden"
      >
        <ul className="grid grid-cols-3">
          {tabs.map(({ href, label, icon: TabIcon }) => {
            const active = pathname === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 rounded-full py-1.5 text-xs font-medium transition-colors ${active ? "bg-white/15 text-paper" : "text-paper/70"}`}
                >
                  <TabIcon />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
