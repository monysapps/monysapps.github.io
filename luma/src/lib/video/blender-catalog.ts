import type { Movie, VideoSource } from "@/lib/types";

export type BlenderFilm = Movie & {
  /** ID on video.blender.org, Blender's own PeerTube server. */
  peertubeId: string;
  /** Public HLS test streams of the same film, for those PeerTube only has as MP4. */
  testStreams?: VideoSource[];
};

const cc = (version: string, attribution: string) => ({
  name: `CC BY ${version}`,
  url: `https://creativecommons.org/licenses/by/${version}/`,
  attribution,
});

/** Blender Studio publishes these as CC BY without naming a version on the film. */
const studioCc = (attribution: string) => ({
  name: "CC BY",
  url: "https://studio.blender.org/remixing/",
  attribution,
});

/** Artwork drawn for Luma. The title's size is that of its image file. */
const art = (id: string, titleWidth: number, titleHeight: number) => ({
  poster: `/art/${id}-poster.webp`,
  backdrop: `/art/${id}-backdrop.webp`,
  title: { src: `/art/${id}-title.webp`, width: titleWidth, height: titleHeight },
});

/** Ordered as they should appear on the home page. */
export const blenderFilms: BlenderFilm[] = [
  {
    id: "sintel",
    title: "Sintel",
    year: 2010,
    runtimeSeconds: 888,
    genres: ["Fantasy", "Adventure", "Drama"],
    tagline: "She raised a dragon. Then it was taken.",
    synopsis:
      "A lone traveller nurses an injured baby dragon back to health and names him Scales. When an adult dragon carries him off, she crosses deserts, jungles and mountains to bring him home.",
    director: "Colin Levy",
    studio: "Blender Institute",
    dialogue: "English",
    artwork: art("sintel", 771, 153),
    license: cc("3.0", "© Blender Foundation | durian.blender.org"),
    homepage: "https://durian.blender.org/",
    peertubeId: "2PcJe5aZqozRvH7MJ8BTmC",
  },
  {
    id: "big-buck-bunny",
    title: "Big Buck Bunny",
    year: 2008,
    runtimeSeconds: 634,
    genres: ["Comedy", "Family"],
    tagline: "Gentle giant. Short fuse.",
    synopsis:
      "A big, good-natured rabbit wants nothing more than a quiet morning in the meadow. Three rodent bullies have other ideas, until they pick on something smaller and he decides to teach them a lesson.",
    director: "Sacha Goedegebure",
    studio: "Blender Institute",
    dialogue: null,
    artwork: art("big-buck-bunny", 813, 412),
    license: cc("3.0", "© 2008 Blender Foundation | www.bigbuckbunny.org"),
    homepage: "https://peach.blender.org/",
    peertubeId: "6402b77c-b61f-4a06-96ca-c8420a2becf4",
    testStreams: [
      {
        type: "hls",
        url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
        label: "Mux test stream",
      },
    ],
  },
  {
    id: "spring",
    title: "Spring",
    year: 2019,
    runtimeSeconds: 464,
    genres: ["Fantasy", "Adventure"],
    tagline: "Winter does not leave on its own.",
    synopsis:
      "High in the mountains, a shepherd girl and her dog set out to face the ancient spirits that hold the seasons in place, and to wake the spring.",
    director: "Andy Goralczyk",
    studio: "Blender Animation Studio",
    dialogue: null,
    artwork: art("spring", 758, 298),
    license: cc("4.0", "(CC) Blender Foundation | cloud.blender.org/spring"),
    homepage: "https://studio.blender.org/films/spring/",
    peertubeId: "3d95fb3d-c866-42c8-9db1-fe82f48ccb95",
  },
  {
    id: "cosmos-laundromat",
    title: "Cosmos Laundromat",
    year: 2015,
    runtimeSeconds: 730,
    genres: ["Science Fiction", "Drama"],
    tagline: "One sheep. Every possible life.",
    synopsis:
      "On a desolate island, a despairing sheep named Franck meets his fate in Victor, a quirky salesman who offers him the gift of a lifetime. This is the First Cycle, the pilot of a larger story.",
    director: "Mathieu Auvray",
    studio: "Blender Institute",
    dialogue: "English",
    artwork: art("cosmos-laundromat", 848, 256),
    license: studioCc("(CC) Blender Foundation | gooseberry.blender.org"),
    homepage: "https://studio.blender.org/films/cosmos-laundromat/",
    peertubeId: "wfW3bDTkUhQKRnEfT9Wpeq",
  },
  {
    id: "tears-of-steel",
    title: "Tears of Steel",
    year: 2012,
    runtimeSeconds: 734,
    genres: ["Science Fiction", "Action"],
    tagline: "Amsterdam. Forty years after the break-up.",
    synopsis:
      "A band of warriors and scientists gathers at the Oude Kerk in Amsterdam to restage a crucial moment from the past, in a desperate attempt to save the world from destructive robots.",
    director: "Ian Hubert",
    studio: "Blender Institute",
    dialogue: "English",
    artwork: art("tears-of-steel", 887, 449),
    license: cc("3.0", "(CC) Blender Foundation | mango.blender.org"),
    homepage: "https://mango.blender.org/",
    peertubeId: "8533ea43-4271-4a57-9694-e9d0b35e1aa1",
    testStreams: [
      {
        type: "hls",
        url: "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
        label: "Unified Streaming test stream",
      },
    ],
  },
  {
    id: "sprite-fright",
    title: "Sprite Fright",
    year: 2021,
    runtimeSeconds: 630,
    genres: ["Comedy", "Horror"],
    tagline: "Leave only footprints. Or else.",
    synopsis:
      "A group of rowdy teenagers hikes into an isolated forest and finds a colony of peaceful mushroom sprites. The sprites turn out to have firm opinions about littering.",
    director: "Matthew Luhn and Hjalti Hjálmarsson",
    studio: "Blender Studio",
    dialogue: "English",
    artwork: art("sprite-fright", 774, 458),
    license: studioCc("(CC) Blender Foundation | studio.blender.org"),
    homepage: "https://studio.blender.org/films/sprite-fright/",
    peertubeId: "mziZQzmf95pGMSqk7BPZvi",
  },
  {
    id: "charge",
    title: "Charge",
    year: 2022,
    runtimeSeconds: 263,
    genres: ["Science Fiction", "Action"],
    tagline: "The last battery is worth dying for.",
    synopsis:
      "In an energy-scarce dystopia, a destitute old man breaks into a battery factory. A deadly security droid is waiting for him, and only one of them can leave with the power.",
    studio: "Blender Studio",
    artwork: art("charge", 849, 124),
    license: studioCc("(CC) Blender Foundation | studio.blender.org"),
    homepage: "https://studio.blender.org/projects/charge/",
    peertubeId: "04da454b-9893-4184-98f3-248d00625efe",
  },
  {
    id: "wing-it",
    title: "Wing It!",
    year: 2023,
    runtimeSeconds: 238,
    genres: ["Comedy", "Family", "Adventure"],
    tagline: "No plan. No brakes. No problem.",
    synopsis:
      "An uptight engineer gets an unwelcome visit from an enthusiastic would-be pilot. Moments later both of them are airborne in a homemade space shuttle that nobody is really flying.",
    studio: "Blender Studio",
    artwork: art("wing-it", 842, 437),
    license: studioCc("(CC) Blender Foundation | studio.blender.org"),
    homepage: "https://studio.blender.org/projects/wing-it/",
    peertubeId: "pkDDcE7HiLU3UTGmRV1nJG",
  },
  {
    id: "caminandes-llamigos",
    title: "Caminandes: Llamigos",
    year: 2016,
    runtimeSeconds: 150,
    genres: ["Comedy", "Family"],
    tagline: "One berry. Two appetites.",
    synopsis:
      "It is winter in Patagonia and food is getting scarce. Koro the llama has his eye on some berries. So does Oti, a small penguin with no intention of sharing.",
    director: "Pablo Vazquez",
    studio: "Blender Institute",
    dialogue: null,
    artwork: art("caminandes-llamigos", 958, 304),
    license: studioCc("(CC) Blender Foundation | www.caminandes.com"),
    homepage: "https://studio.blender.org/films/caminandes-3/",
    peertubeId: "5ruRYckTcQMTMQvyqMnVsr",
  },
  {
    id: "elephants-dream",
    title: "Elephants Dream",
    year: 2006,
    runtimeSeconds: 654,
    genres: ["Science Fiction", "Drama"],
    tagline: "The machine only exists if you see it.",
    synopsis:
      "Proog, old and certain, leads young Emo through the surreal workings of an endless machine. The further they walk, the less the two of them agree on what is really there.",
    director: "Bassam Kurdali",
    studio: "Orange Open Movie Project",
    dialogue: "English",
    artwork: art("elephants-dream", 862, 345),
    license: cc(
      "2.5",
      "© 2006 Blender Foundation | Netherlands Media Art Institute | www.elephantsdream.org",
    ),
    homepage: "https://orange.blender.org/",
    peertubeId: "rhMeBiBURa2KgsAfkC6kda",
  },
];
