// The S17 token set (design doc "Token set (approved)"). No react-native import, so Vitest can load it.

export type ColorRole =
  | 'background'
  | 'surface'
  | 'chrome'
  | 'plate'
  | 'onPlate'
  | 'onPlateMuted'
  | 'season'
  | 'text'
  | 'textMuted'
  | 'textDisabled'
  | 'border'
  | 'rule'
  | 'accent'
  | 'accentWash'
  | 'fill'
  | 'hover'
  | 'pressed'
  | 'thumb'
  | 'switchOn'
  | 'danger';

export type Colors = Record<ColorRole, string>;

// textDisabled is for disabled controls only, so it's exempt from 4.5:1; test/tokens.test.ts checks the rest.
export const light: Colors = {
  background: '#F1F1EF',
  surface: '#FFFFFF',
  // The day dock and the tab bar: the cards' white here; dark sets it a step below them.
  chrome: '#FFFFFF',
  // A light raised tint with ink on it, so the score strip never outweighs the players under it.
  plate: '#E6E7E3',
  onPlate: '#17191C',
  onPlateMuted: '#5B6068',
  // The box around an upcoming player's season numbers: fainter than the plate, so it isn't tied to the score.
  season: '#F4F4F2',
  text: '#17191C',
  textMuted: '#5B6068',
  textDisabled: '#A3A6AB',
  border: '#E3E3E0',
  // Hairlines printed on the page, not on a card: a step darker than border, so they read on the grey.
  rule: '#D6D6D2',
  accent: '#8C5200',
  accentWash: '#FCEBCB',
  // Neutral tonal fill: secondary buttons and the Hidden pill, never amber.
  fill: '#E6E7E3',
  // Translucent ink over whatever a row or button sits on: web hover, then press.
  hover: '#17191C08',
  pressed: '#17191C10',
  // A switch: a light thumb on the amber track when on; off, a muted thumb on the neutral fill.
  thumb: '#FFFFFF',
  switchOn: '#8C5200',
  danger: '#B3261E',
};

export const dark: Colors = {
  background: '#000000',
  surface: '#202327',
  // The day dock and the tab bar, recessed like the plate so the bottom of a night screen isn't its heaviest block.
  chrome: '#0E1012',
  // Between the page and the surface: recessed under the players, yet clear of the black, so a card keeps its top.
  plate: '#16181B',
  onPlate: '#DADCE0',
  onPlateMuted: '#B4B9C0',
  // Raised above the surface, where the plate is recessed: two dark blocks in one card read as one thing.
  season: '#2A2E32',
  text: '#ECEDEF',
  textMuted: '#A2A7AF',
  textDisabled: '#5E6268',
  border: '#303439',
  // On black, border already reads.
  rule: '#303439',
  accent: '#FFB547',
  accentWash: '#3A2F1C',
  fill: '#33383E',
  hover: '#ECEDEF0A',
  pressed: '#ECEDEF14',
  // The on track is a deeper amber than the accent, so the light thumb stands out on it.
  thumb: '#F5F5F4',
  switchOn: '#B87400',
  danger: '#F2B8B5',
};

// Weight comes from the static family, never fontWeight, so Android doesn't synthesize bold.
export const FONTS = {
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  semiBold: 'InstrumentSans_600SemiBold',
  bold: 'InstrumentSans_700Bold',
  // The same family at its condensed width (assets/fonts): a scoreboard's figures, large without the room.
  numeral: 'InstrumentSansCondensed_700Bold',
} as const;

// Every face above (OS/2: capHeight 720, typo ascender 970, descender −250 of 1000 units) draws its caps
// 0.72 em tall, centred in a line box: lib/player-page's capHeight and baseline place a line's ink.
export const CAP_EM = 0.72;

export const type = {
  score: { fontFamily: FONTS.bold, fontSize: 30, lineHeight: 34 },
  scoreLarge: { fontFamily: FONTS.numeral, fontSize: 44, lineHeight: 46 },
  title: { fontFamily: FONTS.bold, fontSize: 26, lineHeight: 32 },
  // A conference over its divisions: between the page's title and a section's heading.
  subtitle: { fontFamily: FONTS.bold, fontSize: 21, lineHeight: 26 },
  heading: { fontFamily: FONTS.semiBold, fontSize: 17, lineHeight: 22 },
  // A winning side on a slim plate; the losing side keeps heading's weight, muted.
  headingBold: { fontFamily: FONTS.bold, fontSize: 17, lineHeight: 22 },
  // A player's headline numbers, the largest thing in his row; 32 is the ceiling a goalie's "30/33" leaves.
  stat: { fontFamily: FONTS.numeral, fontSize: 32, lineHeight: 34 },
  // The score on a Today card's band, in the scoreboard face the game page's is in.
  scoreBand: { fontFamily: FONTS.numeral, fontSize: 26, lineHeight: 28 },
  // The season grid, one step under a game's tiles.
  statSmall: { fontFamily: FONTS.numeral, fontSize: 22, lineHeight: 24 },
  // The player page's jersey number beside his name, what a fan knows him by without a photo; the "#"
  // smaller, and its line height puts its top level with the figures' (CAP_EM: the caps start at
  // lineHeight / 2 − 0.36 × fontSize in a line box, 8.96 at 64/64, 8.6 at 40/46).
  jersey: { fontFamily: FONTS.numeral, fontSize: 64, lineHeight: 64 },
  jerseyHash: { fontFamily: FONTS.numeral, fontSize: 40, lineHeight: 46 },
  body: { fontFamily: FONTS.regular, fontSize: 15, lineHeight: 20 },
  bodyStrong: { fontFamily: FONTS.semiBold, fontSize: 15, lineHeight: 20 },
  meta: { fontFamily: FONTS.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: FONTS.semiBold, fontSize: 12, lineHeight: 16 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { tag: 4, control: 8, sheet: 12, full: 999 } as const;
// Milliseconds.
// tapGuard: how long the dock ignores presses after Latest, while a day slides under the finger.
// A day swipe's release: the old day leaving, the new one arriving, a short drag easing back.
export const motion = {
  press: 100,
  expand: 200,
  pulse: 900,
  tapGuard: 400,
  swipeOut: 120,
  swipeIn: 200,
  swipeBack: 160,
} as const;
export const icon = { mark: 14, inline: 16, bar: 22 } as const;
export const layout = {
  target: 48,
  maxWidth: 600,
  // Every screen's boxes sit this far from the window edge; titles and section headings add space.xs.
  gutter: 12,
  hairline: 1,
  markBar: 3,
  // A dock day's dot (the night has your players) and the room under it, so it clears the dock's edge.
  dayDot: 6,
  dayDotGap: 5,
  statColumn: 34,
  statColumnWide: 52,
  // A winning percentage ("1.000") or a two-part last ten ("10-0") at type.body.
  statColumnMid: 44,
  // Two digits ("82") at type.body; three, strong ("131"), or the label "OTL".
  statColumnTwo: 19,
  statColumnThree: 28,
  // A team's place in its standings group: two digits of type.meta.
  statRank: 17,
  // A bracket spot's seed ("WC2") at type.meta.
  seedSlot: 34,
  // What a team's season so far and its mark take over its wins there, at font scale 1.
  bracketAside: 24,
  // The lines between two rounds of the drawn bracket.
  bracketLine: 14,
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
  // Today's eyebrow at font scale 1 ("12 months ago", the longest): with less beside the header's buttons it goes under them.
  eyebrow: 102,
  // A stat tile column's narrowest width at font scale 1: a goalie's "30/33" and its gap fit it.
  statTile: 60,
  // The same in a season's grid when all its tiles stand on one line ("17:05", "TOI/GP").
  tileLine: 50,
  // A league switch, drawn by hand so Android and web look alike; the whole row is its target.
  switchWidth: 44,
  switchHeight: 24,
  switchThumb: 18,
  // A team color stripe beside its abbreviation.
  stripe: 4,
  // The same color along a Today card's edge, where the rounded corner takes some of it.
  edge: 5,
  // The Last game's rows against his season at font scale 1: the stat's label, its value and his
  // average (wide enough for "17:05" and "19:57", the value in type.stat); the track between them takes what's left.
  normalLabel: 40,
  normalValue: 74,
  normalAverage: 48,
  // The track's height, the width of the tick at his average, and the narrowest track that stays
  // beside the numbers before it takes a line of its own.
  normalTrack: 5,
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
// Team color stripes and edges, never under text and as text only in a jersey number (large type, 3:1). A stripe marks a side as
// a graphic, so each reaches 3:1 on its scheme's surface and plate (test/tokens.test.ts):
// the team's own hue, darkened for light and lightened for dark where it has to be.
export type Teams = Record<'NHL' | 'NBA', Record<string, string>>;

export const lightTeams: Teams = {
  NHL: {
    ANA: '#DD560C',
    BOS: '#AD7700',
    BUF: '#2E6FD8',
    CGY: '#D2001C',
    CAR: '#CE1126',
    CHI: '#CF0A2C',
    COL: '#236192',
    CBJ: '#C8102E',
    DAL: '#00843D',
    DET: '#CE1126',
    EDM: '#EB4600',
    FLA: '#C8102E',
    LAK: '#778287',
    MIN: '#2E7D4F',
    MTL: '#AF1E2D',
    NSH: '#AD7700',
    NJD: '#CE1126',
    NYI: '#D65B0B',
    NYR: '#0038A8',
    OTT: '#DA1A32',
    PHI: '#EA4502',
    PIT: '#AA7702',
    SJS: '#006D75',
    SEA: '#358D8D',
    STL: '#1E56B0',
    TBL: '#2453A6',
    TOR: '#2A5BB0',
    UTA: '#2784D6',
    VAN: '#00843D',
    VGK: '#987E45',
    WSH: '#C8102E',
    WPG: '#004C97',
  },
  NBA: {
    ATL: '#E03A3E',
    BOS: '#007A33',
    BKN: '#818185',
    CHA: '#00788C',
    CHI: '#CE1141',
    CLE: '#9A2045',
    DAL: '#00538C',
    DEN: '#A47A01',
    DET: '#C8102E',
    GS: '#A67A00',
    HOU: '#CE1141',
    IND: '#AE7702',
    LAC: '#C8102E',
    LAL: '#AD7702',
    MEM: '#5D76A9',
    MIA: '#B87005',
    MIL: '#2F7D32',
    MIN: '#236192',
    NO: '#C8102E',
    NY: '#CF630A',
    OKC: '#007AC1',
    ORL: '#0077C0',
    PHI: '#006BB6',
    PHX: '#DA5819',
    POR: '#E03A3E',
    SAC: '#724BB3',
    SA: '#6B8493',
    TOR: '#CE1141',
    UTAH: '#753BBD',
    WSH: '#E31837',
  },
};

export const darkTeams: Teams = {
  NHL: {
    ANA: '#F47A38',
    BOS: '#FFB81C',
    BUF: '#4E85DE',
    CGY: '#FF2C48',
    CAR: '#F04659',
    CHI: '#F63D5D',
    COL: '#358BCF',
    CBJ: '#F04460',
    DAL: '#009B48',
    DET: '#F04659',
    EDM: '#FF4C00',
    FLA: '#F04460',
    LAK: '#A2AAAD',
    MIN: '#38975F',
    MTL: '#E25665',
    NSH: '#FFB81C',
    NJD: '#F04659',
    NYI: '#F47D30',
    NYR: '#3F7FFF',
    OTT: '#EA4D60',
    PHI: '#F74902',
    PIT: '#FCB514',
    SJS: '#0095A0',
    SEA: '#99D9D9',
    STL: '#4C85E0',
    TBL: '#5484DA',
    TOR: '#5786D7',
    UTA: '#71AFE5',
    VAN: '#009B48',
    VGK: '#B4975A',
    WSH: '#F04460',
    WPG: '#0683FF',
  },
  NBA: {
    ATL: '#E45458',
    BOS: '#009B41',
    BKN: '#A1A1A4',
    CHA: '#0092AB',
    CHI: '#F0446F',
    CLE: '#DC5880',
    DAL: '#0089E8',
    DEN: '#FEC524',
    DET: '#F04460',
    GS: '#FFC72C',
    HOU: '#F0446F',
    IND: '#FDBB30',
    LAC: '#F04460',
    LAL: '#FDB927',
    MEM: '#7187B4',
    MIA: '#F9A01B',
    MIL: '#39993D',
    MIN: '#358BCF',
    NO: '#F04460',
    NY: '#F58426',
    OKC: '#008CDD',
    ORL: '#008ADF',
    PHI: '#0089E9',
    PHX: '#E56020',
    POR: '#E45458',
    SAC: '#9578C6',
    SA: '#C4CED4',
    TOR: '#F0446F',
    UTAH: '#9D72D3',
    WSH: '#EC4A63',
  },
};

// The Latest pill only; boxes stay flat.
export const shadow = { float: '0 4px 14px rgba(0, 0, 0, 0.25)' } as const;
// veil: the page over a table's cut columns, so they show faint until they are whole.
// swipe: the list at swipeMax under a day swipe, a light dim that says the drag is taken.
export const opacity = { pressed: 0.6, disabled: 0.4, dimmed: 0.5, veil: 0.6, swipe: 0.7 } as const;
