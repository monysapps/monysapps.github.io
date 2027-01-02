import { isTmdbEnabled } from "@/lib/metadata/tmdb";

const link = "underline decoration-white/30 underline-offset-4 hover:decoration-paper";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-white/10 px-gutter pt-10 pb-32 text-sm leading-relaxed text-muted md:pb-14">
      <div className="max-w-[72ch] space-y-3">
        <p>
          The films are Creative Commons works by the{" "}
          <a className={link} href="https://studio.blender.org/films/">
            Blender Foundation
          </a>
          , streamed from Blender’s own video server or a public test stream. Each film’s page carries
          its licence and credit.
        </p>
        {isTmdbEnabled() && (
          <p>
            Extra artwork and ratings come from{" "}
            <a className={link} href="https://www.themoviedb.org/">
              TMDB
            </a>
            . This product uses the TMDB API but is not endorsed or certified by TMDB.
          </p>
        )}
        <p>Luma is a demo. It is not affiliated with Blender or any streaming service.</p>
      </div>
    </footer>
  );
}
