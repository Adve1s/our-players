// "Overnight" (docs/redesign/DIRECTIONS.md): every page hangs somewhere between one morning and the evening before,
// so there is no single background but a sky by the hour, and a set of inks for each part of it.
export type Colors = {
  // The sky itself, where words stand.
  wall: string;
  // A step off it: a field, a row picked out.
  panel: string;
  line: string;
  ink: string;
  muted: string;
  // What can be pressed, and what is yours.
  paint: string;
  onPaint: string;
  // Live, and what went wrong.
  horn: string;
  star: string;
  hover: string;
  pressed: string;
};
export type Tone = 'day' | 'dusk' | 'night' | 'ground';
export type Sky = Record<Tone, Colors>;

const night: Colors = {
  wall: '#0C1F38',
  panel: '#1A3353',
  line: '#38527A',
  ink: '#F7F2E6',
  muted: '#B5C5DA',
  paint: '#FFD37C',
  onPaint: '#231703',
  horn: '#FFA08C',
  star: '#FFE9BC',
  hover: '#F7F2E612',
  pressed: '#F7F2E622',
};
export const light: Sky = {
  day: {
    wall: '#C9E3F1',
    panel: '#E2F0F8',
    line: '#94B9CE',
    ink: '#0C1F38',
    muted: '#31506B',
    paint: '#0B4A7D',
    onPaint: '#F4FAFE',
    horn: '#9E1F12',
    star: '#0B4A7D',
    hover: '#0C1F380D',
    pressed: '#0C1F381A',
  },
  // The band between: apricot, for the play-in places.
  dusk: {
    wall: '#F9C79C',
    panel: '#FCDDC0',
    line: '#D19A6C',
    ink: '#33190A',
    muted: '#64391F',
    paint: '#6E2D12',
    onPaint: '#FFF6EC',
    horn: '#8A1608',
    star: '#6E2D12',
    hover: '#33190A0D',
    pressed: '#33190A1A',
  },
  night,
  // Under the horizon.
  ground: {
    wall: '#3B2A24',
    panel: '#523C34',
    line: '#6D5247',
    ink: '#FAEEE3',
    muted: '#D9C2B2',
    paint: '#FFC79A',
    onPaint: '#2A1408',
    horn: '#FFB0A0',
    star: '#FFE9BC',
    hover: '#FAEEE312',
    pressed: '#FAEEE321',
  },
};
// A winter sky: the morning too is dark, only bluer than the night.
export const dark: Sky = {
  day: {
    ...night,
    wall: '#1B3A57',
    panel: '#2A4C6D',
    line: '#4A6E90',
    muted: '#C8D8E6',
    horn: '#FFC4B6',
  },
  dusk: {
    ...light.ground,
    wall: '#5A3524',
    panel: '#6F4632',
    line: '#8E6047',
    muted: '#EACFBC',
    horn: '#FFC4B6',
  },
  night: { ...night, wall: '#071426', panel: '#13294A', line: '#2C466C' },
  ground: { ...light.ground, wall: '#241814', panel: '#3A2923', line: '#573F35' },
};

// The sky's way from the light to the dark, over the horizon. It holds no words, so nothing has to read on it.
export const HORIZON = {
  light: ['#C9E3F1', '#F3E3C6', '#F7B98B', '#C46A46', '#5C4650', '#23385A', '#0C1F38'],
  dark: ['#1B3A57', '#3E5262', '#A0633F', '#6E3A2C', '#33303F', '#122440', '#071426'],
} as const;

export const FONTS = {
  text: 'Jost_400Regular',
  strong: 'Jost_600SemiBold',
  block: 'Jost_500Medium',
} as const;

export const type = {
  title: { fontFamily: FONTS.block, fontSize: 36, lineHeight: 43 },
  name: { fontFamily: FONTS.block, fontSize: 36, lineHeight: 42 },
  heading: { fontFamily: FONTS.block, fontSize: 25, lineHeight: 32 },
  feat: { fontFamily: FONTS.block, fontSize: 27, lineHeight: 33 },
  figure: { fontFamily: FONTS.block, fontSize: 23, lineHeight: 29 },
  sub: { fontFamily: FONTS.strong, fontSize: 18, lineHeight: 25 },
  body: { fontFamily: FONTS.text, fontSize: 17, lineHeight: 24 },
  strong: { fontFamily: FONTS.strong, fontSize: 17, lineHeight: 24 },
  small: { fontFamily: FONTS.text, fontSize: 15, lineHeight: 21 },
  smallStrong: { fontFamily: FONTS.strong, fontSize: 15, lineHeight: 21 },
} as const;
export type TypeRole = keyof typeof type;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
// Instrument Sans' caps, which lib/player-page.ts and its tests measure.
export const CAP_EM = 0.72;
export const WIDE = 900;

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
