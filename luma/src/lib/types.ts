/** A film as the interface sees it. Nothing here is specific to one provider. */
export interface Movie {
  id: string;
  title: string;
  year: number;
  runtimeSeconds: number;
  genres: string[];
  tagline: string;
  synopsis: string;
  director?: string;
  studio: string;
  /** Spoken language, or null for a film without dialogue. Omit when unknown. */
  dialogue?: string | null;
  cast?: string[];
  artwork: Artwork;
  license: License;
  /** The film's official page. */
  homepage: string;
  /** Audience score out of 10. Only present when a metadata source supplies it. */
  score?: { value: number; votes: number; source: string };
}

export interface Artwork {
  /** 2:3 portrait. */
  poster: string;
  /** 16:9 landscape. */
  backdrop: string;
  /** Transparent title lettering. Falls back to plain text when absent. */
  title?: { src: string; width: number; height: number };
}

export interface License {
  name: string;
  url: string;
  /** Credit line that the licence requires us to show. */
  attribution: string;
}

export type VideoSource = {
  type: "hls" | "mp4";
  url: string;
  label: string;
};

export type CaptionTrack = {
  language: string;
  label: string;
  /** WebVTT. */
  url: string;
};

export type Playback = {
  /** In order of preference. The player moves down the list if one fails. */
  sources: VideoSource[];
  captions: CaptionTrack[];
};

/**
 * Where films come from. Implement this to add another catalogue you hold the
 * rights to stream, then return it from `src/lib/video/index.ts`.
 */
export interface VideoProvider {
  readonly id: string;
  readonly name: string;
  listMovies(): Promise<Movie[]>;
  getMovie(id: string): Promise<Movie | null>;
  /** Null when the film is unknown. Throws when it exists but can't be reached. */
  getPlayback(id: string): Promise<Playback | null>;
}

/** Optional layer that improves a film's metadata. It never supplies video. */
export interface MetadataProvider {
  readonly id: string;
  enrich(movie: Movie): Promise<Movie>;
}
