"use client";

import { useEffect } from "react";
import { EmptyState } from "@/components/empty-state";
import { buttonStyle } from "@/components/play-button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="grid min-h-svh place-items-center">
      <EmptyState
        title="This page didn’t load"
        action={
          <button type="button" onClick={retry} className={`${buttonStyle} bg-paper text-ink`}>
            Try again
          </button>
        }
      >
        Something went wrong on our side. Your watchlist and progress are safe.
      </EmptyState>
    </main>
  );
}
