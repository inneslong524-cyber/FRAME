/**
 * FRAME — daily puzzle dataset
 * ------------------------------------------------------------------
 * Swap in your own puzzles here. Every field is plain data, so this file
 * can be replaced by a JSON import later without touching the game code.
 *
 *  image        Primary image URL. Use any high-res, CORS-agnostic URL
 *               (a file in /public like "/puzzles/my-cover.jpg" is the most
 *               reliable option for production).
 *  fallbacks    Optional extra URLs, tried in order if `image` fails to load.
 *               If every URL fails the game renders a generated placeholder,
 *               so a broken link never breaks the daily puzzle.
 *  focalX/Y     Percentages (0–100) from the image's top-left corner. The
 *               lens zooms out *around* this point, so Stage 1 (6× macro)
 *               lands exactly here. Pick a detail that is intriguing but not
 *               an instant giveaway.
 *  answer       Must match a `title` in src/data/catalog.ts so it shows up in
 *               autocomplete (the build-time check in src/lib/game.ts warns
 *               in dev if it does not).
 *  aliases      Extra accepted spellings.
 *  difficulty   1 (easy) – 5 (hard). Shapes the simulated crowd curve.
 *  tint         Optional fallback glow colour (any CSS colour). The ambient glow
 *               samples the image's dominant colour when the host allows it
 *               (CORS) and falls back to this.
 *  date         Optional "YYYY-MM-DD" (UTC) to force a puzzle into that day's
 *               5-round set. Otherwise each day's 5 puzzles are drawn
 *               deterministically from the whole pool (see src/lib/game.ts).
 *
 * Placeholder imagery: every image below is public domain (pre-1929 works,
 * or works whose copyright has expired) served from Wikimedia Commons /
 * Wikipedia. The "album" puzzles use the public-domain paintings that
 * those albums famously used as cover art. Replace freely.
 */

export type PuzzleKind = "album" | "film";

export interface Puzzle {
  id: string;
  kind: PuzzleKind;
  answer: string;
  creator: string; // artist or director
  year: number;
  category: string; // Stage 2 hint
  trivia: string; // Stage 4 hint
  image: string;
  fallbacks?: string[];
  focalX: number;
  focalY: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  aliases?: string[];
  credit?: string; // image attribution shown on the results card
  tint?: string;
  date?: string;
}

/** Wikipedia's FilePath endpoint resolves both local and Commons files. */
const wiki = (file: string, width = 1600) =>
  `https://en.wikipedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
const commons = (file: string, width = 1600) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;

export const puzzles: Puzzle[] = [
  {
    id: "viva-la-vida",
    kind: "album",
    answer: "Viva la Vida or Death and All His Friends",
    creator: "Coldplay",
    year: 2008,
    category: "2000s Alt-Rock Album",
    trivia: "The cover is an 1830 painting that hangs in the Louvre.",
    image: commons("Eugène Delacroix - La liberté guidant le peuple.jpg"),
    fallbacks: [wiki("Eugène Delacroix - La liberté guidant le peuple.jpg")],
    // ↓ Drop your own focal point here (the raised tricolour flag)
    focalX: 42,
    focalY: 14,
    difficulty: 3,
    aliases: ["Viva la Vida"],
    credit: "Eugène Delacroix, Liberty Leading the People (1830). Public domain.",
    tint: "#5b6fa8",
  },
  {
    id: "metropolis",
    kind: "film",
    answer: "Metropolis",
    creator: "Fritz Lang",
    year: 1927,
    category: "Silent Sci-Fi Film",
    trivia: "Its gleaming robot 'Maschinenmensch' inspired C-3PO.",
    image: wiki("Metropolis (German three-sheet poster).jpg"),
    fallbacks: [commons("Metropolis (German three-sheet poster).jpg")],
    focalX: 50,
    focalY: 30,
    difficulty: 2,
    credit: "Heinz Schulz-Neudamm, Metropolis poster (1927). Public domain.",
    tint: "#c9a227",
  },
  {
    id: "fleet-foxes",
    kind: "album",
    answer: "Fleet Foxes",
    creator: "Fleet Foxes",
    year: 2008,
    category: "2000s Indie Folk Album",
    trivia: "The cover packs over 100 Flemish proverbs into one village scene.",
    image: commons("Pieter Brueghel the Elder - The Dutch Proverbs - Google Art Project.jpg"),
    fallbacks: [wiki("Pieter Brueghel the Elder - The Dutch Proverbs - Google Art Project.jpg")],
    focalX: 36,
    focalY: 62,
    difficulty: 5,
    credit: "Pieter Bruegel the Elder, Netherlandish Proverbs (1559). Public domain.",
    tint: "#7d8c5a",
  },
  {
    id: "trip-to-the-moon",
    kind: "film",
    answer: "A Trip to the Moon",
    creator: "Georges Méliès",
    year: 1902,
    category: "Silent Fantasy Short",
    trivia: "A capsule fired from a giant cannon hits the Man in the Moon in the eye.",
    image: commons("Le Voyage dans la lune.jpg"),
    fallbacks: [commons("Voyage dans la lune (1902) still03.jpg"), wiki("Le Voyage dans la lune.jpg")],
    focalX: 42,
    focalY: 40,
    difficulty: 2,
    aliases: ["Le Voyage dans la Lune", "Trip to the Moon"],
    credit: "Georges Méliès, Le Voyage dans la Lune (1902). Public domain.",
    tint: "#9a9a9a",
  },
  {
    id: "nosferatu",
    kind: "film",
    answer: "Nosferatu",
    creator: "F. W. Murnau",
    year: 1922,
    category: "Silent Horror Film",
    trivia: "An unauthorised adaptation of Dracula — a court ordered all prints destroyed.",
    image: wiki("Schreck.jpg"),
    fallbacks: [commons("Schreck.jpg")],
    focalX: 50,
    focalY: 32,
    difficulty: 3,
    aliases: ["Nosferatu, a Symphony of Horror", "Nosferatu: A Symphony of Horror"],
    credit: "Max Schreck in Nosferatu (1922). Public domain.",
    tint: "#556070",
  },
  {
    id: "safety-last",
    kind: "film",
    answer: "Safety Last!",
    creator: "Fred C. Newmeyer & Sam Taylor",
    year: 1923,
    category: "Silent Comedy Film",
    trivia: "Its star performed this famous stunt with a partially amputated hand.",
    image: commons("Safetylast-1.jpg"),
    fallbacks: [wiki("Safetylast-1.jpg")],
    focalX: 50,
    focalY: 38,
    difficulty: 3,
    aliases: ["Safety Last"],
    credit: "Harold Lloyd in Safety Last! (1923). Public domain.",
    tint: "#8f8f8f",
  },
  {
    id: "caligari",
    kind: "film",
    answer: "The Cabinet of Dr. Caligari",
    creator: "Robert Wiene",
    year: 1920,
    category: "German Expressionist Film",
    trivia: "Its jagged sets were painted directly onto canvas backdrops.",
    image: wiki("CABINET DES DR CALIGARI 01.jpg"),
    fallbacks: [commons("CABINET DES DR CALIGARI 01.jpg")],
    focalX: 50,
    focalY: 45,
    difficulty: 4,
    aliases: ["Das Cabinet des Dr. Caligari", "Cabinet of Dr Caligari"],
    credit: "The Cabinet of Dr. Caligari (1920). Public domain.",
    tint: "#7a8a5e",
  },
  {
    id: "deep-purple",
    kind: "album",
    answer: "Deep Purple",
    creator: "Deep Purple",
    year: 1969,
    category: "1960s Hard Rock Album",
    trivia: "The band's third LP borrowed a 500-year-old triptych from the Prado.",
    image: commons("The Garden of Earthly Delights by Bosch High Resolution.jpg"),
    fallbacks: [wiki("The Garden of Earthly Delights by Bosch High Resolution.jpg")],
    focalX: 84,
    focalY: 30,
    difficulty: 5,
    aliases: ["Deep Purple III"],
    credit: "Hieronymus Bosch, The Garden of Earthly Delights (c. 1500). Public domain.",
    tint: "#6d5a8c",
  },
  {
    id: "rum-sodomy",
    kind: "album",
    answer: "Rum Sodomy & the Lash",
    creator: "The Pogues",
    year: 1985,
    category: "1980s Celtic Punk Album",
    trivia: "The cover pastes the band's faces onto an 1819 shipwreck painting.",
    image: wiki("JEAN LOUIS THÉODORE GÉRICAULT - La Balsa de la Medusa (Museo del Louvre, 1818-19).jpg"),
    fallbacks: [commons("JEAN LOUIS THÉODORE GÉRICAULT - La Balsa de la Medusa (Museo del Louvre, 1818-19).jpg")],
    focalX: 78,
    focalY: 30,
    difficulty: 5,
    aliases: ["Rum, Sodomy and the Lash", "Rum Sodomy and the Lash"],
    credit: "Théodore Géricault, The Raft of the Medusa (1819). Public domain.",
    tint: "#7a5a32",
  },
  {
    id: "jazz-singer",
    kind: "film",
    answer: "The Jazz Singer",
    creator: "Alan Crosland",
    year: 1927,
    category: "Early Musical Film",
    trivia: "\"You ain't heard nothin' yet!\" — the first feature with synchronised dialogue.",
    image: wiki("The Jazz Singer 1927 Poster.jpg"),
    fallbacks: [commons("The Jazz Singer 1927 Poster.jpg")],
    focalX: 50,
    focalY: 40,
    difficulty: 3,
    credit: "The Jazz Singer poster (1927). Public domain.",
    tint: "#b0563a",
  },
  {
    id: "phantom-opera",
    kind: "film",
    answer: "The Phantom of the Opera",
    creator: "Rupert Julian",
    year: 1925,
    category: "Silent Horror Film",
    trivia: "Lon Chaney designed his own skull-like make-up and kept it secret until release.",
    image: wiki("Phantom of the opera 1925 poster.jpg"),
    fallbacks: [commons("Phantom of the opera 1925 poster.jpg")],
    focalX: 50,
    focalY: 30,
    difficulty: 2,
    credit: "The Phantom of the Opera poster (1925). Public domain.",
    tint: "#2f6b5a",
  },
  {
    id: "the-general",
    kind: "film",
    answer: "The General",
    creator: "Buster Keaton & Clyde Bruckman",
    year: 1926,
    category: "Silent Action Comedy",
    trivia: "A Civil War locomotive chase — they really wrecked a real train on a burning bridge.",
    image: wiki("The general movie poster.jpg"),
    fallbacks: [commons("The general movie poster.jpg")],
    focalX: 50,
    focalY: 35,
    difficulty: 3,
    credit: "The General poster (1926). Public domain.",
    tint: "#a0662e",
  },
  {
    id: "great-train-robbery",
    kind: "film",
    answer: "The Great Train Robbery",
    creator: "Edwin S. Porter",
    year: 1903,
    category: "Silent Western Short",
    trivia: "Its final shot of an outlaw firing straight at the audience made viewers duck.",
    image: commons("Great train robbery still.jpg"),
    fallbacks: [wiki("Great train robbery still.jpg")],
    focalX: 50,
    focalY: 40,
    difficulty: 4,
    credit: "The Great Train Robbery (1903). Public domain.",
    tint: "#8a7a5c",
  },
  {
    id: "potemkin",
    kind: "film",
    answer: "Battleship Potemkin",
    creator: "Sergei Eisenstein",
    year: 1925,
    category: "Soviet Silent Drama",
    trivia: "Its Odessa Steps massacre and runaway pram are among cinema's most copied scenes.",
    image: commons("Vintage Potemkin.jpg"),
    fallbacks: [wiki("Vintage Potemkin.jpg")],
    focalX: 50,
    focalY: 40,
    difficulty: 3,
    aliases: ["The Battleship Potemkin", "Potemkin"],
    credit: "Battleship Potemkin poster (1925). Public domain.",
    tint: "#b23a2e",
  },
  {
    id: "the-kid",
    kind: "film",
    answer: "The Kid",
    creator: "Charlie Chaplin",
    year: 1921,
    category: "Silent Comedy-Drama",
    trivia: "The Tramp raises an abandoned baby who grows up to break windows for business.",
    image: wiki("Chaplin The Kid.jpg"),
    fallbacks: [commons("Chaplin The Kid.jpg")],
    focalX: 45,
    focalY: 40,
    difficulty: 2,
    credit: "Charlie Chaplin and Jackie Coogan in The Kid (1921). Public domain.",
    tint: "#8c8c8c",
  },
  {
    id: "gold-rush",
    kind: "film",
    answer: "The Gold Rush",
    creator: "Charlie Chaplin",
    year: 1925,
    category: "Silent Adventure Comedy",
    trivia: "A starving prospector cooks and eats his own boot, laces and all.",
    image: wiki("Gold rush poster.jpg"),
    fallbacks: [wiki("Chaplin the gold rush boot.jpg")],
    focalX: 50,
    focalY: 40,
    difficulty: 2,
    credit: "The Gold Rush (1925). Public domain.",
    tint: "#c2a04a",
  },
  {
    id: "sunrise",
    kind: "film",
    answer: "Sunrise",
    creator: "F. W. Murnau",
    year: 1927,
    category: "Silent Romantic Drama",
    trivia: "Won a one-off Oscar for 'Unique and Artistic Production' at the very first ceremony.",
    image: wiki("Janet Gaynor - Sunrise (1927).jpg"),
    fallbacks: [commons("Janet Gaynor - Sunrise (1927).jpg")],
    focalX: 50,
    focalY: 35,
    difficulty: 4,
    aliases: ["Sunrise: A Song of Two Humans"],
    credit: "Janet Gaynor in Sunrise (1927). Public domain.",
    tint: "#d9a066",
  },
  {
    id: "wings",
    kind: "film",
    answer: "Wings",
    creator: "William A. Wellman",
    year: 1927,
    category: "Silent War Film",
    trivia: "The first film ever to win the Academy Award for Best Picture.",
    image: wiki("Wings poster.jpg"),
    fallbacks: [commons("Wings poster.jpg")],
    focalX: 50,
    focalY: 35,
    difficulty: 3,
    credit: "Wings poster (1927). Public domain.",
    tint: "#4a78a8",
  },
];
