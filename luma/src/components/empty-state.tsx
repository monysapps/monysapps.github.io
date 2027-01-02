import type { ReactNode } from "react";

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="grid justify-items-center px-gutter py-20 text-center">
      <svg viewBox="0 0 200 120" aria-hidden className="w-44 text-lamp">
        <defs>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity=".55" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M100 16 30 120h140Z" fill="url(#beam)" />
        <circle cx="100" cy="18" r="11" fill="currentColor" />
      </svg>
      <h2 className="title-type mt-2 text-4xl text-balance sm:text-5xl">{title}</h2>
      <p className="mt-4 max-w-[44ch] text-lg text-pretty text-muted">{children}</p>
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}
