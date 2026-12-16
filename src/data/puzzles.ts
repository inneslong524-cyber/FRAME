/**
 * FRAME — Daily Album Cover Challenge · puzzle dataset
 * ======================================================================
 *
 * ADDING AN ALBUM (≈30 seconds)
 * ----------------------------------------------------------------------
 * 1. Copy any entry below and change the text fields.
 * 2. Artwork — pick ONE:
 *
 *    a) Easiest: `imageUrl: itunes("Album Title Artist Name")`
 *       The game looks the cover up on Apple's public iTunes Search API at
 *       runtime and uses the official 1200×1200 square artwork.
 *
 *    b) Paste a direct URL. To grab the official square art yourself, open
 *         https://itunes.apple.com/search?entity=album&limit=5&term=abbey+road+beatles
 *       in your browser, copy an `artworkUrl100` value and change the
 *       "100x100bb" part to "1200x1200bb", e.g.
 *         https://is1-ssl.mzstatic.com/image/thumb/Music…/1200x1200bb.jpg
 *       Wikipedia / Wikimedia Commons file URLs work too (right-click the
 *       cover on the album's Wikipedia page → "Copy image address").
 *
 *    c) Self-host: put `abbey-road.jpg` in /public/covers/ and use
 *       `imageUrl: "/covers/abbey-road.jpg"` (fastest, no third party).
 *
 *    Whatever happens, a broken URL never breaks the puzzle: the game falls
 *    back to a generated sleeve in the album's `tint` colour.
 *
 * 3. focalX / focalY — percentages (0–100) from the cover's top-left. Stage 1
 *    zooms 4.2× around this point, so choose a textured, colourful detail and
 *    keep it AWAY from the title / artist lettering. Open the cover, hover the
 *    spot, and estimate: left edge = 0, right edge = 100.
 *
 * 4. difficulty — which round it plays in (keep at least 2 albums per tier so the
 *    game never repeats yesterday's pick):
 *      1 Mainstream classic · 2 Well-known hit · 3 Solid fan favourite
 *      4 Deep cut / genre staple · 5 Niche / cult classic (the final boss round)
 *
 * 5. Make sure the album is in src/data/catalog.ts so autocomplete offers it.
 *    Players must guess the ALBUM TITLE; add spelling variants to `albumAliases`.
 *
 * Covers are copyrighted by their labels/artists. Check the iTunes Search API
 * terms (or the image licence) before a public launch; the reveal card links
 * each album to Apple Music when the lookup finds it.
 */

export interface AlbumPuzzle {
  id: string;
  album: string;
  artist: string;
  year: number;
  genre: string; // Stage 2 clue is "<decade> <genre>", e.g. "2010s Hip-Hop"
  label: string; // Stage 3 clue (with the exact year)
  hitTrack: string; // Stage 4 clue
  /**
   * Which round the album can appear in. 1 = Round 1 (mainstream classic) … 5 = Round 5
   * (niche / cult classic). Each day draws one album from each tier, in order.
   */
  difficulty: 1 | 2 | 3 | 4 | 5;
  imageUrl: string;
  focalX: number;
  focalY: number;
  /** Optional extras */
  albumAliases?: string[];
  /** Not used for scoring (guesses must name the album); kept for reference. */
  artistAliases?: string[];
  tint?: string; // fallback glow + placeholder colour
  date?: string; // "YYYY-MM-DD" (UTC) to force into that day's set
}

/** Artwork looked up at runtime via Apple's iTunes Search API (see note above). */
export const itunes = (term: string) => `itunes:${term}`;

export const puzzles: AlbumPuzzle[] = [
  {
    id: "abbey-road",
    album: "Abbey Road",
    artist: "The Beatles",
    year: 1969,
    genre: "Rock",
    label: "Apple Records",
    hitTrack: "Features 'Come Together' and 'Here Comes the Sun'",
    imageUrl: itunes("Abbey Road The Beatles"),
    focalX: 50, // the zebra-crossing stripes underfoot
    focalY: 80,
    difficulty: 1,
    artistAliases: ["Beatles"],
    tint: "#6d8fb3",
  },
  {
    id: "dark-side",
    album: "The Dark Side of the Moon",
    artist: "Pink Floyd",
    year: 1973,
    genre: "Progressive Rock",
    label: "Harvest",
    hitTrack: "Features 'Money' and 'Time'",
    imageUrl: itunes("The Dark Side of the Moon Pink Floyd"),
    focalX: 80, // the rainbow fanning out of the prism
    focalY: 54,
    difficulty: 1,
    albumAliases: ["Dark Side of the Moon"],
    tint: "#6b3fa0",
  },
  {
    id: "rumours",
    album: "Rumours",
    artist: "Fleetwood Mac",
    year: 1977,
    genre: "Soft Rock",
    label: "Warner Bros.",
    hitTrack: "Features 'Dreams' and 'Go Your Own Way'",
    imageUrl: itunes("Rumours Fleetwood Mac"),
    focalX: 52, // flowing chiffon sleeve
    focalY: 48,
    difficulty: 1,
    tint: "#b7a58a",
  },
  {
    id: "nevermind",
    album: "Nevermind",
    artist: "Nirvana",
    year: 1991,
    genre: "Grunge",
    label: "DGC",
    hitTrack: "Features the breakthrough hit 'Smells Like Teen Spirit'",
    imageUrl: itunes("Nevermind Nirvana"),
    focalX: 72, // the dollar bill on the fish-hook
    focalY: 50,
    difficulty: 1,
    tint: "#1f7fbf",
  },
  {
    id: "thriller",
    album: "Thriller",
    artist: "Michael Jackson",
    year: 1982,
    genre: "Pop",
    label: "Epic",
    hitTrack: "Features 'Billie Jean' and 'Beat It'",
    imageUrl: itunes("Thriller Michael Jackson"),
    focalX: 52, // white suit lapel and shirt collar
    focalY: 62,
    difficulty: 1,
    artistAliases: ["MJ"],
    tint: "#d9d2c5",
  },
  {
    id: "ok-computer",
    album: "OK Computer",
    artist: "Radiohead",
    year: 1997,
    genre: "Alternative Rock",
    label: "Parlophone",
    hitTrack: "Features 'Karma Police' and 'Paranoid Android'",
    imageUrl: itunes("OK Computer Radiohead"),
    focalX: 42, // blue-white motorway collage
    focalY: 60,
    difficulty: 3,
    tint: "#8fb4c9",
  },
  {
    id: "velvet-underground",
    album: "The Velvet Underground & Nico",
    artist: "The Velvet Underground",
    year: 1967,
    genre: "Art Rock",
    label: "Verve",
    hitTrack: "Features 'Sunday Morning' and 'I'm Waiting for the Man'",
    imageUrl: itunes("The Velvet Underground & Nico"),
    focalX: 58, // speckled banana skin
    focalY: 48,
    difficulty: 4,
    albumAliases: ["The Velvet Underground and Nico", "Velvet Underground & Nico"],
    artistAliases: ["Velvet Underground"],
    tint: "#e8c94a",
  },
  {
    id: "back-to-black",
    album: "Back to Black",
    artist: "Amy Winehouse",
    year: 2006,
    genre: "Soul",
    label: "Island",
    hitTrack: "Features 'Rehab' and 'You Know I'm No Good'",
    imageUrl: itunes("Back to Black Amy Winehouse"),
    focalX: 48, // beehive hair
    focalY: 30,
    difficulty: 2,
    tint: "#3a3633",
  },
  {
    id: "viva-la-vida",
    album: "Viva la Vida or Death and All His Friends",
    artist: "Coldplay",
    year: 2008,
    genre: "Alternative Rock",
    label: "Parlophone",
    hitTrack: "Features the lead single 'Violet Hill'",
    imageUrl: itunes("Viva la Vida or Death and All His Friends Coldplay"),
    focalX: 30, // smoke and figures on the barricade
    focalY: 62,
    difficulty: 3,
    albumAliases: ["Viva la Vida"],
    tint: "#5b6fa8",
  },
  {
    id: "mbdtf",
    album: "My Beautiful Dark Twisted Fantasy",
    artist: "Kanye West",
    year: 2010,
    genre: "Hip-Hop",
    label: "Roc-A-Fella / Def Jam",
    hitTrack: "Features 'Runaway' and 'Power'",
    imageUrl: itunes("My Beautiful Dark Twisted Fantasy Kanye West"),
    focalX: 50, // the framed painting's brushwork
    focalY: 50,
    difficulty: 3,
    albumAliases: ["MBDTF"],
    artistAliases: ["Kanye", "Ye"],
    tint: "#c0262d",
  },
  {
    id: "21",
    album: "21",
    artist: "Adele",
    year: 2011,
    genre: "Pop Soul",
    label: "XL Recordings",
    hitTrack: "Features 'Rolling in the Deep' and 'Someone Like You'",
    imageUrl: itunes("21 Adele"),
    focalX: 58, // hand and hair, black-and-white
    focalY: 66,
    difficulty: 2,
    tint: "#8c8c8c",
  },
  {
    id: "ram",
    album: "Random Access Memories",
    artist: "Daft Punk",
    year: 2013,
    genre: "Electronic",
    label: "Columbia",
    hitTrack: "Features the #1 hit 'Get Lucky'",
    imageUrl: itunes("Random Access Memories Daft Punk"),
    focalX: 38, // chrome helmet reflection
    focalY: 52,
    difficulty: 2,
    albumAliases: ["RAM"],
    tint: "#9c8a6a",
  },
  {
    id: "am",
    album: "AM",
    artist: "Arctic Monkeys",
    year: 2013,
    genre: "Indie Rock",
    label: "Domino",
    hitTrack: "Features 'Do I Wanna Know?' and 'R U Mine?'",
    imageUrl: itunes("AM Arctic Monkeys"),
    focalX: 30, // edge of the white sound-wave lines
    focalY: 50,
    difficulty: 2,
    tint: "#5a5a5a",
  },
  {
    id: "tpab",
    album: "To Pimp a Butterfly",
    artist: "Kendrick Lamar",
    year: 2015,
    genre: "Hip-Hop",
    label: "Top Dawg / Aftermath / Interscope",
    hitTrack: "Features 'Alright' and 'King Kunta'",
    imageUrl: itunes("To Pimp a Butterfly Kendrick Lamar"),
    focalX: 50, // crowd on the White House lawn
    focalY: 62,
    difficulty: 3,
    albumAliases: ["TPAB"],
    artistAliases: ["Kendrick"],
    tint: "#7a7a7a",
  },
  {
    id: "currents",
    album: "Currents",
    artist: "Tame Impala",
    year: 2015,
    genre: "Psychedelic Pop",
    label: "Modular / Interscope",
    hitTrack: "Features 'The Less I Know the Better'",
    imageUrl: itunes("Currents Tame Impala"),
    focalX: 30, // swirling vortex lines
    focalY: 60,
    difficulty: 4,
    tint: "#b4472d",
  },
  {
    id: "1989",
    album: "1989",
    artist: "Taylor Swift",
    year: 2014,
    genre: "Pop",
    label: "Big Machine",
    hitTrack: "Features 'Shake It Off', 'Blank Space' and 'Style'",
    imageUrl: itunes("1989 Taylor Swift"),
    focalX: 45, // seagull sweatshirt
    focalY: 78,
    difficulty: 2,
    artistAliases: ["Taylor", "T Swift"],
    tint: "#c9b8a2",
  },
  {
    id: "blonde",
    album: "Blonde",
    artist: "Frank Ocean",
    year: 2016,
    genre: "R&B",
    label: "Boys Don't Cry",
    hitTrack: "Features 'Nikes', 'Ivy' and 'Pink + White'",
    imageUrl: itunes("Blonde Frank Ocean"),
    focalX: 42, // green-dyed hair and shower tiles
    focalY: 30,
    difficulty: 3,
    albumAliases: ["Blond"],
    tint: "#5f8a5b",
  },
  {
    id: "igor",
    album: "Igor",
    artist: "Tyler, The Creator",
    year: 2019,
    genre: "Hip-Hop",
    label: "Columbia",
    hitTrack: "Features 'Earfquake'",
    imageUrl: itunes("Igor Tyler, The Creator"),
    focalX: 50, // blond bowl-cut against pink
    focalY: 28,
    difficulty: 4,
    artistAliases: ["Tyler"],
    tint: "#e7a1b0",
  },
  {
    id: "sos",
    album: "SOS",
    artist: "SZA",
    year: 2022,
    genre: "R&B",
    label: "Top Dawg / RCA",
    hitTrack: "Features the #1 hit 'Kill Bill' and 'Snooze'",
    imageUrl: itunes("SOS SZA"),
    focalX: 22, // open blue ocean
    focalY: 75,
    difficulty: 3,
    tint: "#2b6ea8",
  },
  {
    id: "brat",
    album: "Brat",
    artist: "Charli XCX",
    year: 2024,
    genre: "Electropop",
    label: "Atlantic",
    hitTrack: "Features '360', 'Von Dutch' and 'Apple'",
    imageUrl: itunes("Brat Charli XCX"),
    focalX: 88, // pure lime-green corner, far from the lettering
    focalY: 88,
    difficulty: 2,
    artistAliases: ["Charli"],
    tint: "#8ace00",
  },
  // ── Tier 1 · mainstream classic ─────────────────────────────────────
  {
    id: "graduation",
    album: "Graduation",
    artist: "Kanye West",
    year: 2007,
    genre: "Hip-Hop",
    label: "Roc-A-Fella / Def Jam",
    hitTrack: "Features 'Stronger' and 'Good Life'",
    imageUrl: itunes("Graduation Kanye West"),
    focalX: 30, // candy-coloured cartoon cityscape
    focalY: 42,
    difficulty: 1,
    tint: "#c45fb5",
  },
  // ── Tier 4 · deep cut / genre staple ────────────────────────────────
  {
    id: "illmatic",
    album: "Illmatic",
    artist: "Nas",
    year: 1994,
    genre: "Hip-Hop",
    label: "Columbia",
    hitTrack: "Features 'N.Y. State of Mind' and 'The World Is Yours'",
    imageUrl: itunes("Illmatic Nas"),
    focalX: 50, // Queensbridge street behind the childhood photo
    focalY: 78,
    difficulty: 4,
    tint: "#7a6a55",
  },
  {
    id: "miseducation",
    album: "The Miseducation of Lauryn Hill",
    artist: "Lauryn Hill",
    year: 1998,
    genre: "Neo Soul",
    label: "Ruffhouse / Columbia",
    hitTrack: "Features 'Doo Wop (That Thing)' and 'Ex-Factor'",
    imageUrl: itunes("The Miseducation of Lauryn Hill"),
    focalX: 28, // carved school-desk wood grain
    focalY: 72,
    difficulty: 4,
    albumAliases: ["Miseducation"],
    tint: "#8a6a45",
  },
  {
    id: "in-rainbows",
    album: "In Rainbows",
    artist: "Radiohead",
    year: 2007,
    genre: "Alternative Rock",
    label: "XL Recordings (self-released online)",
    hitTrack: "Features 'Reckoner' and 'Nude'",
    imageUrl: itunes("In Rainbows Radiohead"),
    focalX: 70, // dripping paint colours on black
    focalY: 70,
    difficulty: 4,
    tint: "#d6582b",
  },
  {
    id: "funeral",
    album: "Funeral",
    artist: "Arcade Fire",
    year: 2004,
    genre: "Indie Rock",
    label: "Merge",
    hitTrack: "Features 'Wake Up' and 'Rebellion (Lies)'",
    imageUrl: itunes("Funeral Arcade Fire"),
    focalX: 50, // ornate illustrated border
    focalY: 82,
    difficulty: 4,
    tint: "#6e2a2a",
  },
  // ── Tier 5 · niche / cult classic ───────────────────────────────────
  {
    id: "madvillainy",
    album: "Madvillainy",
    artist: "Madvillain",
    year: 2004,
    genre: "Hip-Hop",
    label: "Stones Throw",
    hitTrack: "Features 'Accordion' and 'All Caps'",
    imageUrl: itunes("Madvillainy Madvillain"),
    focalX: 55, // the metal mask in black and white
    focalY: 45,
    difficulty: 5,
    artistAliases: ["MF DOOM & Madlib"],
    tint: "#e07b2c",
  },
  {
    id: "loveless",
    album: "Loveless",
    artist: "My Bloody Valentine",
    year: 1991,
    genre: "Shoegaze",
    label: "Creation",
    hitTrack: "Features 'Only Shallow' and 'Soon'",
    imageUrl: itunes("Loveless My Bloody Valentine"),
    focalX: 45, // pink smear of a blurred guitar
    focalY: 55,
    difficulty: 5,
    tint: "#d6337a",
  },
  {
    id: "aeroplane",
    album: "In the Aeroplane Over the Sea",
    artist: "Neutral Milk Hotel",
    year: 1998,
    genre: "Indie Folk",
    label: "Merge",
    hitTrack: "Features 'Holland, 1945' and 'Two-Headed Boy'",
    imageUrl: itunes("In the Aeroplane Over the Sea Neutral Milk Hotel"),
    focalX: 72, // faded postcard seashore
    focalY: 80,
    difficulty: 5,
    albumAliases: ["Aeroplane Over the Sea", "In the Airplane Over the Sea"],
    tint: "#c9a46a",
  },
  {
    id: "endtroducing",
    album: "Endtroducing.....",
    artist: "DJ Shadow",
    year: 1996,
    genre: "Trip-Hop",
    label: "Mo' Wax",
    hitTrack: "Features 'Midnight in a Perfect World' and 'Organ Donor'",
    imageUrl: itunes("Endtroducing DJ Shadow"),
    focalX: 50, // record-shop crates
    focalY: 72,
    difficulty: 5,
    tint: "#8b6d4c",
  },
  {
    id: "saw-85-92",
    album: "Selected Ambient Works 85–92",
    artist: "Aphex Twin",
    year: 1992,
    genre: "Ambient Techno",
    label: "Apollo",
    hitTrack: "Features 'Xtal' and 'Ageispolis'",
    imageUrl: itunes("Selected Ambient Works 85-92 Aphex Twin"),
    focalX: 30,
    focalY: 30,
    difficulty: 5,
    albumAliases: ["Selected Ambient Works 85-92", "Selected Ambient Works"],
    tint: "#3d6fa8",
  },
  {
    id: "donuts",
    album: "Donuts",
    artist: "J Dilla",
    year: 2006,
    genre: "Instrumental Hip-Hop",
    label: "Stones Throw",
    hitTrack: "Features 'Workinonit' and 'Last Donut of the Night'",
    imageUrl: itunes("Donuts J Dilla"),
    focalX: 50,
    focalY: 50,
    difficulty: 5,
    tint: "#b9853b",
  },
];
