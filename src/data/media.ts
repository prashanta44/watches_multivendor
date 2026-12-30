/**
 * Media manifest — the single source of truth for every photograph in the app.
 *
 * All images are real photographs from Wikimedia Commons under open licences
 * (CC0 / CC BY / CC BY-SA), self-hosted as exact-width WebP in /public/media
 * (800w + 1600w). Unmodified photos keep their Commons thumbnail as a remote
 * fallback. Photos with `edited` set (real-brand dial marks blurred) never fall
 * back to the original. There are no illustrations or generated artwork anywhere.
 *
 * Fallback chain for any slot (see `photoChain`):
 *   local WebP → remote Commons original → category fallback (local) → global fallback (local)
 *
 * Note: these are editorial stand-ins for fictional ateliers, not product shots of
 * the listed SKUs. Production needs owned product photography on a CDN (see README).
 */
import type { Category } from './types';

export interface PhotoCredit {
  author: string;
  license: string;
  source: string;
}

export interface Photo {
  alt: string;
  /** CSS object-position, so crops keep the watch in frame. */
  focal: string;
  w: number;
  h: number;
  credit: PhotoCredit;
  remote: string;
  /**
   * Set when the local file was adapted, e.g. real-brand dial marks blurred so that no
   * real brand appears on a fictional atelier's product. The original is never used as
   * a fallback for an edited photo.
   */
  edited?: string;
}

export const PHOTOS = {
  "business-cuff": {
    alt: "Steel dress watch with a white dial on a black leather strap, worn at the wrist beside a laptop",
    focal: "45% 40%",
    w: 1280,
    h: 939,
    credit: { author: "rawpixel.com", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Elegant_business_watch_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/37/Elegant_business_watch_%28Unsplash%29.jpg/1280px-Elegant_business_watch_%28Unsplash%29.jpg",
  },
  "white-shirt-gold": {
    alt: "Gold-tone watch on a wrist, adjusted at a white French cuff with cufflinks",
    focal: "55% 40%",
    w: 1280,
    h: 853,
    credit: { author: "Jonna Fransa", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:White_shirt_and_gold_watch_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/20/White_shirt_and_gold_watch_%28Unsplash%29.jpg/1280px-White_shirt_and_gold_watch_%28Unsplash%29.jpg",
  },
  "gold-denim": {
    alt: "Rose-gold mesh bracelet watch with a pale dial, worn against frayed denim",
    focal: "50% 55%",
    w: 1280,
    h: 853,
    credit: { author: "AJ Garcia", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Gold_Watch_Denim_Cuffs_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Gold_Watch_Denim_Cuffs_%28Unsplash%29.jpg/1280px-Gold_Watch_Denim_Cuffs_%28Unsplash%29.jpg",
  },
  "street-drive": {
    alt: "Silver-dial watch on a brown leather strap, worn while gripping a steering wheel",
    focal: "50% 60%",
    w: 1280,
    h: 791,
    credit: { author: "Nino Ubezio", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Watch_your_street_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/eb/Watch_your_street_%28Unsplash%29.jpg/1280px-Watch_your_street_%28Unsplash%29.jpg",
  },
  "wrist-chrono": {
    alt: "Steel chronograph with a cream dial on a grey leather strap, worn on a resting wrist",
    focal: "40% 60%",
    w: 1280,
    h: 853,
    credit: { author: "Sven van der Pluijm", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Watch_on_a_wrist_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Watch_on_a_wrist_%28Unsplash%29.jpg/1280px-Watch_on_a_wrist_%28Unsplash%29.jpg",
  },
  "mountain-strap": {
    alt: "Navy-dial watch on a tan leather strap, laid on rock above a valley",
    focal: "50% 55%",
    w: 1280,
    h: 853,
    credit: { author: "Bradley Ziffer", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Watch_in_the_mountains_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Watch_in_the_mountains_%28Unsplash%29.jpg/1280px-Watch_in_the_mountains_%28Unsplash%29.jpg",
  },
  "no-numbers-wrist": {
    alt: "Minimal black watch with a slate dial and no numerals, worn over a tweed cuff",
    focal: "45% 45%",
    w: 1280,
    h: 853,
    credit: { author: "Bruno Nascimento", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Watch_without_numbers_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cb/Watch_without_numbers_%28Unsplash%29.jpg/1280px-Watch_without_numbers_%28Unsplash%29.jpg",
  },
  "hand-held-bicolor": {
    alt: "Hand holding a minimalist watch with a half-white, half-black dial",
    focal: "40% 60%",
    w: 1280,
    h: 854,
    credit: { author: "Jonatan Pie", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:On_the_watch_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/On_the_watch_%28Unsplash%29.jpg/1280px-On_the_watch_%28Unsplash%29.jpg",
    edited: "Dial marks blurred",
  },
  "openheart-studio": {
    alt: "Steel watch with a white multi-register dial on a black croc-grain strap, studio shot",
    focal: "50% 50%",
    w: 1280,
    h: 853,
    credit: { author: "www.Pixel.la Free Stock Photos", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Fashion-wristwatch-time-watch_(24217032812).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/Fashion-wristwatch-time-watch_%2824217032812%29.jpg/1280px-Fashion-wristwatch-time-watch_%2824217032812%29.jpg",
    edited: "Dial marks blurred",
  },
  "bw-quartz": {
    alt: "Black-dial steel watch on a black strap, photographed in black and white on knitwear",
    focal: "50% 45%",
    w: 1536,
    h: 2048,
    credit: { author: "Daniil Ivanov", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Wristwatch_(61221352).jpeg" },
    remote: "https://upload.wikimedia.org/wikipedia/commons/a/a4/Wristwatch_%2861221352%29.jpeg",
    edited: "Dial marks blurred",
  },
  "white-dress": {
    alt: "Slim steel dress watch with a white dial and baton indices, studio shot on cream",
    focal: "50% 50%",
    w: 1280,
    h: 853,
    credit: { author: "Anton Ehrola", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Wristwatch_Prologue.jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Wristwatch_Prologue.jpg/1280px-Wristwatch_Prologue.jpg",
    edited: "Dial marks blurred",
  },
  "ten-past": {
    alt: "Steel mesh-bracelet watch with a disc dial and a jumping-hour window",
    focal: "50% 45%",
    w: 1280,
    h: 1703,
    credit: { author: "OlEnglish", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:10_Past_wristwatch.jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/96/10_Past_wristwatch.jpg/1280px-10_Past_wristwatch.jpg",
  },
  "vintage-diver": {
    alt: "1970s steel diver with a blue dial, luminous numerals and a rotating bezel",
    focal: "50% 50%",
    w: 1280,
    h: 1358,
    credit: { author: "Joost J. Bakker IJmuiden", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Ancre_Wristwatch_1970s_17_Jewels_Incabloc_(51885919047).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c2/Ancre_Wristwatch_1970s_17_Jewels_Incabloc_%2851885919047%29.jpg/1280px-Ancre_Wristwatch_1970s_17_Jewels_Incabloc_%2851885919047%29.jpg",
  },
  "movement-innards": {
    alt: "Macro of a mechanical movement: gear train, jewels and perlage-finished bridges",
    focal: "50% 50%",
    w: 1000,
    h: 825,
    credit: { author: "Michel Villeneuve", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Innards_of_an_AI-139a_mechanical_watch.jpg" },
    remote: "https://upload.wikimedia.org/wikipedia/commons/4/47/Innards_of_an_AI-139a_mechanical_watch.jpg",
  },
  "movement-jig": {
    alt: "Mechanical movement held in a watchmaker's jig on the bench",
    focal: "45% 50%",
    w: 1280,
    h: 851,
    credit: { author: "Doug Coldwell", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Manistee_watch_gear_works_in_jig.jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/24/Manistee_watch_gear_works_in_jig.jpg/1280px-Manistee_watch_gear_works_in_jig.jpg",
  },
  "movement-gears": {
    alt: "Watch movement with its gear train exposed, clamped in a jig",
    focal: "50% 50%",
    w: 1280,
    h: 851,
    credit: { author: "Doug Coldwell", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Manistee_watch_many_gear_works.jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/05/Manistee_watch_many_gear_works.jpg/1280px-Manistee_watch_many_gear_works.jpg",
  },
  "verge-pocket": {
    alt: "Antique pair-case verge pocket watch, open to show the pierced balance cock",
    focal: "60% 45%",
    w: 1280,
    h: 853,
    credit: { author: "Auckland Museum Collections from Auckland, Aotearoa New Zealand", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:Watch_(Pair_Case_Verge_Watch)_(48709608221).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Watch_%28Pair_Case_Verge_Watch%29_%2848709608221%29.jpg/1280px-Watch_%28Pair_Case_Verge_Watch%29_%2848709608221%29.jpg",
  },
  "flatlay-retro": {
    alt: "Black watch, film camera and spectacles laid out on a white table",
    focal: "75% 50%",
    w: 1280,
    h: 960,
    credit: { author: "Dmitry Ratushny", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Retro_items_on_white_table_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/ba/Retro_items_on_white_table_%28Unsplash%29.jpg/1280px-Retro_items_on_white_table_%28Unsplash%29.jpg",
  },
  "glove-cuff": {
    alt: "Steel watch under a shirt cuff and tan leather glove, navy check suit",
    focal: "55% 50%",
    w: 1280,
    h: 853,
    credit: { author: "Joshua Reddekopp", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Businessman%27s_leather_glove_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7e/Businessman%27s_leather_glove_%28Unsplash%29.jpg/1280px-Businessman%27s_leather_glove_%28Unsplash%29.jpg",
  },
  "skeleton-leather": {
    alt: "Skeletonised watch with visible gears, resting on dark leather",
    focal: "45% 55%",
    w: 1280,
    h: 854,
    credit: { author: "Ken Lawrence", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Timepiece_on_leather_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Timepiece_on_leather_%28Unsplash%29.jpg/1280px-Timepiece_on_leather_%28Unsplash%29.jpg",
  },
  "wood-sand": {
    alt: "Wooden watch on a tan strap, held up against warm desert sand",
    focal: "50% 45%",
    w: 1280,
    h: 1920,
    credit: { author: "Greg Rakozy", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Time_Flies_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a0/Time_Flies_%28Unsplash%29.jpg/1280px-Time_Flies_%28Unsplash%29.jpg",
  },
  "still-black": {
    alt: "All-black watch on a black bracelet, worn on a relaxed wrist in low light",
    focal: "35% 50%",
    w: 1280,
    h: 921,
    credit: { author: "steven avila", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:Still_(Unsplash).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8a/Still_%28Unsplash%29.jpg/1280px-Still_%28Unsplash%29.jpg",
  },
  "quarter-repeater": {
    alt: "Close-up of a quarter-repeater movement: gongs, hammers and gilt plates",
    focal: "50% 50%",
    w: 1280,
    h: 960,
    credit: { author: "Jjcasalo", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Closeup_Quarter_Repeater.jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Closeup_Quarter_Repeater.jpg/1280px-Closeup_Quarter_Repeater.jpg",
  },
  "heritage-chrono": {
    alt: "Heritage chronograph with a cream dial, blued hands and gold numerals",
    focal: "45% 50%",
    w: 1280,
    h: 960,
    credit: { author: "Daniel Zimmermann from Bayern, Deutschland (Germany)", license: "CC BY 2.0", source: "https://commons.wikimedia.org/wiki/File:%E4%B8%AD%E5%9B%BD%E5%88%B6%E9%80%A0_-_Seagull_1963_Closeup_(25871232304).jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/%E4%B8%AD%E5%9B%BD%E5%88%B6%E9%80%A0_-_Seagull_1963_Closeup_%2825871232304%29.jpg/1280px-%E4%B8%AD%E5%9B%BD%E5%88%B6%E9%80%A0_-_Seagull_1963_Closeup_%2825871232304%29.jpg",
    edited: "Dial marks blurred",
  },
  "black-red-34": {
    alt: "Black three-quarter view of a modern watch with red accents on a rubber strap",
    focal: "50% 50%",
    w: 1280,
    h: 859,
    credit: { author: "Soulful", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Watch_needles_in_wristwatch_closeup_2.jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Watch_needles_in_wristwatch_closeup_2.jpg/1280px-Watch_needles_in_wristwatch_closeup_2.jpg",
    edited: "Dial marks blurred",
  },
  "black-red-front": {
    alt: "Front view of a black-dial watch with red indices on a black rubber strap",
    focal: "50% 50%",
    w: 1280,
    h: 859,
    credit: { author: "Soulful", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Watch_needles_in_wristwatch_closeup_1.jpg" },
    remote: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Watch_needles_in_wristwatch_closeup_1.jpg/1280px-Watch_needles_in_wristwatch_closeup_1.jpg",
    edited: "Dial marks blurred",
  },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof PHOTOS;
export const isPhotoKey = (k: string): k is PhotoKey => k in PHOTOS;

export const MEDIA_WIDTHS = [800, 1600] as const;
export const localSrc = (key: PhotoKey, w: (typeof MEDIA_WIDTHS)[number] = 800) => `/media/${key}-${w}.webp`;
export const localSrcSet = (key: PhotoKey) => MEDIA_WIDTHS.map((w) => `${localSrc(key, w)} ${Math.min(w, PHOTOS[key].w)}w`).join(', ');

/* ------------------------------------------------------------------ */
/* Slot assignments                                                   */
/* ------------------------------------------------------------------ */

export type Angle = 'front' | 'alt' | 'movement' | 'wrist';

/** Per-SKU photography. `front` is the card image, `alt` crossfades in on hover. */
export const WATCH_MEDIA: Record<string, Record<Angle, PhotoKey>> = {
  'vsp-nocturne-36': { front: 'business-cuff', alt: 'glove-cuff', movement: 'movement-innards', wrist: 'business-cuff' },
  'vsp-lumiere-34': { front: 'gold-denim', alt: 'white-shirt-gold', movement: 'quarter-repeater', wrist: 'gold-denim' },
  'vsp-meridienne-38': { front: 'white-dress', alt: 'white-shirt-gold', movement: 'movement-jig', wrist: 'gold-denim' },
  'mt-abyssal-200': { front: 'vintage-diver', alt: 'mountain-strap', movement: 'movement-gears', wrist: 'mountain-strap' },
  'mt-tidewalker-gmt-39': { front: 'black-red-34', alt: 'black-red-front', movement: 'movement-innards', wrist: 'still-black' },
  'mt-reefline-36': { front: 'hand-held-bicolor', alt: 'mountain-strap', movement: 'movement-jig', wrist: 'no-numbers-wrist' },
  'mt-ember-41': { front: 'still-black', alt: 'no-numbers-wrist', movement: 'movement-gears', wrist: 'still-black' },
  'ow-orrery-skeleton-40': { front: 'skeleton-leather', alt: 'movement-innards', movement: 'quarter-repeater', wrist: 'glove-cuff' },
  'ow-open-heart-38': { front: 'openheart-studio', alt: 'movement-jig', movement: 'movement-innards', wrist: 'street-drive' },
  'ow-tourbillon-42': { front: 'quarter-repeater', alt: 'verge-pocket', movement: 'movement-gears', wrist: 'glove-cuff' },
  'hh-field-38': { front: 'street-drive', alt: 'wrist-chrono', movement: 'movement-jig', wrist: 'street-drive' },
  'hh-railway-37': { front: 'wrist-chrono', alt: 'flatlay-retro', movement: 'verge-pocket', wrist: 'wrist-chrono' },
  'hh-pilot-chrono-41': { front: 'heritage-chrono', alt: 'street-drive', movement: 'movement-gears', wrist: 'wrist-chrono' },
  'sm-traveller-gmt-40': { front: 'black-red-front', alt: 'black-red-34', movement: 'movement-innards', wrist: 'still-black' },
  'sm-sunburst-35': { front: 'white-shirt-gold', alt: 'gold-denim', movement: 'quarter-repeater', wrist: 'white-shirt-gold' },
  'sm-worldtimer-42': { front: 'ten-past', alt: 'bw-quartz', movement: 'movement-jig', wrist: 'wood-sand' },
};

/** Used for new SKUs created in the back-office without a photo, and as a fallback tier. */
export const CATEGORY_MEDIA: Record<Category, Record<Angle, PhotoKey>> = {
  Dress: { front: 'white-dress', alt: 'business-cuff', movement: 'movement-jig', wrist: 'business-cuff' },
  'Mechanical / Skeleton': { front: 'skeleton-leather', alt: 'movement-innards', movement: 'quarter-repeater', wrist: 'glove-cuff' },
  'Diver / GMT': { front: 'vintage-diver', alt: 'black-red-34', movement: 'movement-gears', wrist: 'mountain-strap' },
  Heritage: { front: 'heritage-chrono', alt: 'wrist-chrono', movement: 'verge-pocket', wrist: 'street-drive' },
  Jewelry: { front: 'gold-denim', alt: 'white-shirt-gold', movement: 'quarter-repeater', wrist: 'gold-denim' },
};

export const GLOBAL_FALLBACK: PhotoKey = 'business-cuff';

/** Atelier "avatars": a bench or lifestyle photograph per vendor. */
export const VENDOR_MEDIA: Record<string, PhotoKey> = {
  vespera: 'glove-cuff',
  'marrow-tide': 'mountain-strap',
  orrery: 'movement-gears',
  halden: 'flatlay-retro',
  'saffron-meridian': 'wood-sand',
};

export const HERO_ANGLES: { id: string; label: string; photo: PhotoKey; caption: string }[] = [
  { id: 'front', label: 'Front', photo: 'vintage-diver', caption: 'Dial, bezel and lume in full view' },
  { id: 'three-quarter', label: '3/4', photo: 'heritage-chrono', caption: 'Pushers, crown and case profile' },
  { id: 'caseback', label: 'Caseback', photo: 'movement-jig', caption: 'The movement on the bench' },
  { id: 'strap', label: 'Strap', photo: 'mountain-strap', caption: 'Leather, stitching and buckle' },
];

export const SECTION_MEDIA = {
  caliber: ['movement-gears', 'movement-innards', 'quarter-repeater'] as PhotoKey[],
  sizingWrist: 'no-numbers-wrist' as PhotoKey,
  heritage: 'verge-pocket' as PhotoKey,
  modern: 'still-black' as PhotoKey,
  trust: 'movement-jig' as PhotoKey,
};

/* ------------------------------------------------------------------ */
/* Resolution + fallback chain                                        */
/* ------------------------------------------------------------------ */

export interface Source {
  src: string;
  srcSet?: string;
  /** Photo key for alt text / focal point; absent for vendor-uploaded images. */
  key?: PhotoKey;
}

export function sourcesFor(key: PhotoKey): Source[] {
  return [
    { src: localSrc(key, 800), srcSet: localSrcSet(key), key },
    // Remote original only when the local file is unmodified.
    ...((PHOTOS[key] as Photo).edited ? [] : [{ src: PHOTOS[key].remote, key }]),
  ];
}

/**
 * Ordered candidates for one slot. A vendor's own image (URL or uploaded data URL)
 * comes first, then the manifest photo, the category fallback and the global fallback.
 */
export function photoChain(opts: { custom?: string; key?: PhotoKey; category?: Category; angle?: Angle }): Source[] {
  const angle = opts.angle ?? 'front';
  const chain: Source[] = [];
  if (opts.custom) chain.push({ src: opts.custom });
  if (opts.key) chain.push(...sourcesFor(opts.key));
  if (opts.category) chain.push({ src: localSrc(CATEGORY_MEDIA[opts.category][angle]), key: CATEGORY_MEDIA[opts.category][angle] });
  chain.push({ src: localSrc(GLOBAL_FALLBACK), key: GLOBAL_FALLBACK });
  // De-duplicate while preserving order.
  const seen = new Set<string>();
  return chain.filter((s) => (seen.has(s.src) ? false : (seen.add(s.src), true)));
}

export function watchPhotoKey(watch: { id: string; category: Category }, angle: Angle = 'front'): PhotoKey {
  return WATCH_MEDIA[watch.id]?.[angle] ?? CATEGORY_MEDIA[watch.category][angle];
}
