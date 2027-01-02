import { describe, expect, it } from "vitest";
import { findMatch, mergeTmdb } from "@/lib/metadata/tmdb-merge";
import { blenderFilms } from "@/lib/video/blender-catalog";
import { toPlayback } from "@/lib/video/peertube";

describe("toPlayback", () => {
  const file = (id: number) => ({
    fileUrl: `https://video.example/${id}.mp4`,
    resolution: { id, label: `${id}p` },
  });

  it("prefers HLS, then the best file up to 1080p", () => {
    const { sources } = toPlayback(
      "https://video.example",
      {
        streamingPlaylists: [{ playlistUrl: "https://video.example/master.m3u8" }],
        files: [file(480), file(2160), file(1080)],
      },
      {},
    );
    expect(sources.map((source) => source.url)).toEqual([
      "https://video.example/master.m3u8",
      "https://video.example/1080.mp4",
    ]);
  });

  it("takes a larger file when nothing smaller exists", () => {
    const { sources } = toPlayback("https://video.example", { files: [file(2160)] }, {});
    expect(sources[0].url).toContain("2160");
  });

  it("reads caption addresses from both old and new servers", () => {
    const language = { id: "en", label: "English" };
    const { captions } = toPlayback("https://video.example", {}, {
      data: [{ language, captionPath: "/en.vtt" }, { language, fileUrl: "https://cdn.example/en.vtt" }],
    });
    expect(captions.map((caption) => caption.url)).toEqual([
      "https://video.example/en.vtt",
      "https://cdn.example/en.vtt",
    ]);
  });
});

describe("TMDB", () => {
  it("only matches the same title from about the same year", () => {
    const results = [
      { id: 1, title: "Spring", release_date: "2014-09-05" },
      { id: 2, title: "Spring Breakers", release_date: "2019-01-01" },
      { id: 3, title: "Spring", release_date: "2019-04-04" },
    ];
    expect(findMatch(results, "Spring", 2019)?.id).toBe(3);
    expect(findMatch(results.slice(0, 2), "Spring", 2019)).toBeUndefined();
    expect(findMatch([{ id: 4, title: "Spring" }], "Spring", 2019)).toBeUndefined();
  });

  it("keeps our own artwork and director where TMDB has nothing better", () => {
    const [film] = blenderFilms;
    const merged = mergeTmdb(film, {
      poster_path: "/p.jpg",
      backdrop_path: null,
      credits: { crew: [{ name: "Someone Else", job: "Director" }] },
    });
    expect(merged.artwork.poster).toBe("https://image.tmdb.org/t/p/w780/p.jpg");
    expect(merged.artwork.backdrop).toBe(film.artwork.backdrop);
    expect(merged.director).toBe(film.director);
    expect(merged.score).toBeUndefined();
  });
});
