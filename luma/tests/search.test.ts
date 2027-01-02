import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { listGenres, relatedMovies, searchMovies } from "@/lib/search";
import { blenderFilms as films } from "@/lib/video/blender-catalog";

const ids = (query: string, genre?: string) =>
  searchMovies(films, query, genre).map((film) => film.id);

describe("searchMovies", () => {
  it("returns everything for an empty search", () => {
    expect(ids("  ")).toHaveLength(films.length);
  });

  it("puts title matches ahead of matches elsewhere", () => {
    expect(ids("dream")[0]).toBe("elephants-dream");
    expect(ids("spring")[0]).toBe("spring");
  });

  it("needs every word, in any order and case", () => {
    expect(ids("BUNNY big")).toEqual(["big-buck-bunny"]);
    expect(ids("bunny dragon")).toEqual([]);
  });

  it("ignores accents", () => {
    expect(ids("hjalmarsson")).toContain("sprite-fright");
  });

  it("combines a query with a genre", () => {
    expect(ids("amsterdam", "Action")).toEqual(["tears-of-steel"]);
    expect(ids("amsterdam", "Family")).toEqual([]);
  });
});

describe("relatedMovies", () => {
  it("leaves out the film itself and starts with the closest match", () => {
    const bunny = films.find((film) => film.id === "big-buck-bunny")!;
    const related = relatedMovies(films, bunny);
    expect(related).not.toContain(bunny);
    expect(related[0].genres).toEqual(expect.arrayContaining(["Comedy", "Family"]));
  });
});

describe("the catalogue", () => {
  it("has unique ids, artwork on disk, and a licence credit for every film", () => {
    expect(new Set(films.map((film) => film.id)).size).toBe(films.length);
    for (const film of films) {
      const { poster, backdrop, title } = film.artwork;
      for (const path of [poster, backdrop, title!.src]) {
        expect(existsSync(`public${path}`), path).toBe(true);
      }
      expect(film.license.name).toMatch(/^CC BY/);
      expect(film.license.attribution).toContain("Blender Foundation");
    }
  });

  it("lists genres once, in order", () => {
    const genres = listGenres(films);
    expect(genres).toEqual([...new Set(genres)].sort());
  });
});
