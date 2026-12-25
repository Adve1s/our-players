// "Dressing room" (docs/redesign/DIRECTIONS.md): a painted wall, a steel rail, a wooden bench. The shirts on it
// (lib/kits.ts) bring every other colour, so nothing here competes with a team's.
export type Colors = {
  wall: string;
  // A step off the wall: fields, tiles, the tab bar, the row of one of yours.
  panel: string;
  line: string;
  ink: string;
  muted: string;
  // Gloss paint: links, buttons, what is switched on.
  paint: string;
  onPaint: string;
  // Live, and what went wrong.
  horn: string;
  railTop: string;
  railBottom: string;
  hanger: string;
  bench: string;
  benchEdge: string;
  // Drawn round a dark shirt so it doesn't sink into a dark wall.
  seam: string;
  hover: string;
  pressed: string;
};

export const light: Colors = {
  wall: '#CFE3D8',
  panel: '#E3F0E9',
  line: '#A3C2B4',
  ink: '#10261F',
  muted: '#38564B',
  paint: '#0F5540',
  onPaint: '#F4FBF7',
  horn: '#A81E1B',
  railTop: '#F4FAF7',
  railBottom: '#86A498',
  hanger: '#56756A',
  bench: '#CF9A62',
  benchEdge: '#9A6434',
  seam: '#10261F26',
  hover: '#10261F0C',
  pressed: '#10261F1A',
};

export const dark: Colors = {
  wall: '#17382E',
  panel: '#204A3D',
  line: '#3A6A5A',
  ink: '#EDF6F1',
  muted: '#C0D9CE',
  paint: '#A5E3C6',
  onPaint: '#0C2A20',
  horn: '#FFB0A3',
  railTop: '#C9DDD4',
  railBottom: '#5E7F73',
  hanger: '#8FB0A4',
  bench: '#A87443',
  benchEdge: '#6F4722',
  seam: '#EDF6F170',
  hover: '#EDF6F10F',
  pressed: '#EDF6F121',
};

export const FONTS = {
  text: 'SofiaSans_400Regular',
  strong: 'SofiaSans_700Bold',
  // Tackle-twill lettering: the shirts, and the figures and headings that belong with them.
  block: 'Teko_700Bold',
} as const;

// Teko draws small for its size, so its sizes run larger than they look.
export const type = {
  title: { fontFamily: FONTS.block, fontSize: 50, lineHeight: 50 },
  name: { fontFamily: FONTS.block, fontSize: 42, lineHeight: 42 },
  heading: { fontFamily: FONTS.block, fontSize: 30, lineHeight: 34 },
  feat: { fontFamily: FONTS.block, fontSize: 34, lineHeight: 36 },
  figure: { fontFamily: FONTS.block, fontSize: 28, lineHeight: 30 },
  sub: { fontFamily: FONTS.strong, fontSize: 17, lineHeight: 23 },
  body: { fontFamily: FONTS.text, fontSize: 16, lineHeight: 22 },
  strong: { fontFamily: FONTS.strong, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: FONTS.text, fontSize: 14, lineHeight: 19 },
  smallStrong: { fontFamily: FONTS.strong, fontSize: 14, lineHeight: 19 },
} as const;
export type TypeRole = keyof typeof type;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const CAP_EM = 0.72;

// Widths the page switches at: two columns and the side rail from `wide` on.
export const WIDE = 900;
export const SIDE_RAIL = 208;

// Sizes the helpers in lib/ reckon with, at font scale 1.
export const layout = {
  target: 48,
  maxWidth: 600,
  // Every screen's boxes sit this far from the window edge; titles and section headings add space.xs.
  gutter: 12,
  hairline: 1,
  markBar: 3,
  // A dock day's dot (the night has your players) and the room under it, so it clears the dock's edge.
  dayDot: 6,
  dayDotGap: 3,
  statColumn: 34,
  statColumnWide: 52,
  // A winning percentage ("1.000") or a two-part last ten ("10-0") at type.body.
  statColumnMid: 44,
  // An NHL record ("44-13-10") at type.body.
  statColumnRecord: 72,
  // A team's place in its standings group: two digits of type.meta.
  statRank: 17,
  // A bracket spot's seed ("WC2") at type.meta.
  seedSlot: 34,
  // What a team's season so far and its mark take over its wins there, at font scale 1.
  bracketAside: 24,
  // The fixed name column of a scrolling box score, its inset included.
  statLead: 140,
  // Its narrowest at font scale 1, on a 320 dp phone: an initial and a short surname.
  statLeadMin: 104,
  // The gap between stat columns, so "+/−" and "SOG" don't run together.
  statGap: 8,
  // A table that overflows by less than its gaps narrows them to this, so a goalie's five fit at 412 dp.
  statGapMin: 2,
  // A two-line row (a name over its flag and team, a country over its counts): air above and below.
  rowTwoLine: 60,
  // The player page's bar: its four buttons without words, and Hide's word ("Hidden") at font scale 1. A window
  // too narrow for both drops the word, or Hide's target would lie over Home's.
  barButtons: 210,
  hideWord: 60,
  // A stat tile column's narrowest width at font scale 1: a goalie's "30/33" and its gap fit it.
  statTile: 60,
  // A league switch, drawn by hand so Android and web look alike; the whole row is its target.
  switchWidth: 44,
  switchHeight: 24,
  switchThumb: 18,
  // A team color stripe beside its abbreviation.
  stripe: 4,
  // The Last game's rows against his season at font scale 1: the stat's label, its value and his
  // average (wide enough for "17:05" and "19:57", the value in type.stat); the track between them takes what's left.
  normalLabel: 40,
  normalValue: 64,
  normalAverage: 48,
  // The track's height, the width of the tick at his average, and the narrowest track that stays
  // beside the numbers before it takes a line of its own.
  normalTrack: 8,
  normalTick: 2,
  normalTrackMin: 48,
  // A W/L result tag's narrowest width at font scale 1, so W and L are one size.
  tag: 22,
  // The widest abbreviation ("UTAH") and score ("143") at font scale 1: Other games sits two tiles a
  // row only while a tile holds both.
  abbrevSlot: 46,
  scoreSlot: 30,
  // At font scale 1: the widest status beside a tile's scores ("Final"), and the widest word in a
  // tile without scores ("Postponed"); a tile too narrow for its status puts it on a third line.
  markSlot: 30,
  statusSlot: 66,
  // Plate scores stop growing here, so two 3-digit scores and the status fit a 360 dp phone at font scale 2
  // (type.scoreLarge's "137" at most 79 dp wide).
  scoreMaxScale: 1.2,
  // A day swipe on Today's list, in dp: the sideways drag that takes it from a press or the scroll,
  // the drag that steps a day (or a fling, in dp per ms), and each screen edge, left to Android's back gesture.
  swipeSlop: 10,
  swipeDistance: 48,
  swipeFling: 0.5,
  swipeEdge: 32,
  // The list under a day swipe: 1:1 with the finger up to swipeDistance, then this share of the
  // rest, never past swipeMax; a stepping day leaves (and the next arrives) from swipeExit.
  swipeRubber: 0.4,
  swipeMax: 96,
  swipeExit: 128,
} as const;
