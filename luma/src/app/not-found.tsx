import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { buttonStyle } from "@/components/play-button";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center">
      <EmptyState
        title="That page isn’t here"
        action={
          <Link href="/" className={`${buttonStyle} bg-paper text-ink`}>
            Go home
          </Link>
        }
      >
        The film may have left the catalogue, or the address may be mistyped.
      </EmptyState>
    </main>
  );
}
