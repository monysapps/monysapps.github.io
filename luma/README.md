# Luma

A movie-streaming demo with a cinematic, TV-style interface. It streams ten
[Blender open movies](https://studio.blender.org/films/), which are free to share under Creative
Commons licences.

Built with Next.js (App Router), TypeScript, Tailwind CSS, Motion and HLS.js.

## Run it

You need Node.js 22 or later.

```bash
cd luma
npm install
cp .env.example .env.local   # optional, see "TMDB" below
npm run dev                  # http://localhost:3000
```

For production:

```bash
npm run build
npm start
```

| Command             | What it does                 |
| ------------------- | ---------------------------- |
| `npm run check`     | Lint, type check, unit tests |
| `npm run lint`      | ESLint only                  |
| `npm run typecheck` | TypeScript only              |
| `npm test`          | Unit tests only              |

Luma needs a Node.js server for its API routes, so GitHub Pages can't host it. Any Next.js host
can. Set the project's root directory to `luma`.

## Pages

| Route         | What's there                                                     |
| ------------- | ---------------------------------------------------------------- |
| `/`           | Rotating hero, continue watching, your watchlist, film rails     |
| `/search`     | Search by title, director or keyword, and filter by genre        |
| `/movie/[id]` | Story, credits, licence, similar films                           |
| `/watch/[id]` | Player with captions, full screen and resume                     |
| `/watchlist`  | Saved films                                                      |

The watchlist, playback positions and player settings are kept in the browser's local storage.

### Player shortcuts

| Key                | Action                 |
| ------------------ | ---------------------- |
| `Space` or `K`     | Play or pause          |
| `←` `→`            | Back or forward 10 sec |
| `↑` `↓`            | Volume                 |
| `M`                | Mute                   |
| `C`                | Captions               |
| `F`                | Full screen            |

On the other pages, `←` and `→` move between the films in a row.

## Where the video comes from

`/api/playback/[id]` asks [video.blender.org](https://video.blender.org), Blender's own public
PeerTube server, for a film's stream and captions. The browser then plays the stream directly from
there. If a source fails, the player tries the next one:

1. The HLS stream from video.blender.org (currently Charge and Wing It!)
2. A public HLS test stream (Big Buck Bunny and Tears of Steel)
3. The MP4 from video.blender.org (every film)

Captions depend on what Blender has uploaded. At the moment only Sprite Fright has them, in English,
German, Spanish and Italian. Others will appear in the player as soon as they exist on the server.

There are no torrents, scrapers or DRM workarounds, and there shouldn't be.

## Add your own films

Everything the interface knows about a film is the `Movie` type in `src/lib/types.ts`. Films come
from a `VideoProvider`:

```ts
interface VideoProvider {
  readonly id: string;
  readonly name: string;
  listMovies(): Promise<Movie[]>;
  getMovie(id: string): Promise<Movie | null>;
  getPlayback(id: string): Promise<Playback | null>;
}
```

- To add another Blender film, add an entry to `src/lib/video/blender-catalog.ts`.
- To stream a different catalogue, implement the interface and return it from
  `src/lib/video/index.ts`. Providers run on the server, so they can use secrets. Only add films
  that you have the right to stream.

## TMDB

Luma works without TMDB. With a key, it adds posters, backdrops, cast and ratings.

1. Get a key from your [TMDB settings](https://www.themoviedb.org/settings/api).
2. Set `TMDB_API_KEY` in `.env.local`.
3. Restart the dev server, or run `npm run build` again for production.

The key stays on the server. TMDB never supplies video. If TMDB is down or has no match, the film
keeps Luma's own details.

The footer shows TMDB's required notice whenever a key is set. TMDB's terms also ask for its logo,
so add one of its [approved logos](https://www.themoviedb.org/about/logos-attribution) to
`src/components/site-footer.tsx` before you publish with a key.

## Credits

- **Films:** © Blender Foundation, under CC BY. Each film's page shows its credit and licence.
- **Artwork:** drawn for this project. It is not official art for the films. The taglines were
  written for this project too.
- **Typeface:** [Instrument Sans](https://github.com/Instrument/instrument-sans), under the SIL
  Open Font License (`src/fonts/OFL.txt`).

Luma is not affiliated with Blender, TMDB, Apple or any streaming service.
