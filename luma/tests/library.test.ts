import { beforeEach, describe, expect, it, vi } from "vitest";

function fakeStorage(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

/** A fresh copy of the module, as after a page load. */
async function load(seed?: Record<string, string>) {
  vi.stubGlobal("window", { localStorage: fakeStorage(seed) });
  return import("@/lib/library");
}

beforeEach(() => vi.resetModules());

describe("resume position", () => {
  it("resumes from the middle, but not from the first seconds or the credits", async () => {
    const { resumePosition } = await load();
    expect(resumePosition({ position: 300, duration: 600 })).toBe(300);
    expect(resumePosition({ position: 3, duration: 600 })).toBe(0);
    expect(resumePosition({ position: 580, duration: 600 })).toBe(0);
    expect(resumePosition(undefined)).toBe(0);
  });

  it("saves progress, then forgets it once the film is finished", async () => {
    const { saveProgress, getResumePosition } = await load();
    saveProgress("sintel", 120, 888);
    expect(getResumePosition("sintel")).toBe(120);
    saveProgress("sintel", 885, 888);
    expect(getResumePosition("sintel")).toBe(0);
  });

  it("ignores a film whose length isn't known yet", async () => {
    const { saveProgress, getResumePosition } = await load();
    saveProgress("sintel", 120, NaN);
    expect(getResumePosition("sintel")).toBe(0);
  });

  it("survives damaged storage", async () => {
    for (const bad of ["{", "null", "[1]", '{"sintel":{"position":"x"}}']) {
      vi.resetModules();
      const { getResumePosition } = await load({ "luma:progress": bad });
      expect(getResumePosition("sintel")).toBe(0);
    }
  });
});
