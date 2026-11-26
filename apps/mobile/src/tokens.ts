// The S17 token set (design doc "Token set (approved)"). No react-native import, so Vitest can load it.

export type ColorRole =
  | 'background'
  | 'surface'
  | 'plate'
  | 'onPlate'
  | 'onPlateMuted'
  | 'onField'
  | 'onFieldMuted'
  | 'text'
  | 'textMuted'
  | 'textDisabled'
  | 'border'
  | 'accent'
  | 'accentFill'
  | 'onAccent'
  | 'accentWash'
  | 'fill'
  | 'hover'
  | 'pressed'
  | 'inverse'
  | 'onInverse'
  | 'thumb'
  | 'switchOn'
  | 'danger';

export type Colors = Record<ColorRole, string>;

// textDisabled is for disabled controls only, so it's exempt from 4.5:1; test/tokens.test.ts checks the rest.
export const light: Colors = {
  background: '#F1F1EF',
  surface: '#FFFFFF',
  // A light raised tint with ink on it, so the score strip never outweighs the players under it.
  plate: '#E6E7E3',
  onPlate: '#17191C',
  onPlateMuted: '#5B6068',
  // Text on a team's field (tokens below), which is dark in both schemes.
  onField: '#FFFFFF',
  onFieldMuted: '#BFC5CC',
  text: '#17191C',
  textMuted: '#5B6068',
  textDisabled: '#A3A6AB',
  border: '#E3E3E0',
  accent: '#8C5200',
  accentFill: '#FFB547',
  onAccent: '#2A1700',
  accentWash: '#FCEBCB',
  // Neutral tonal fill: secondary buttons and the Hidden pill, never amber.
  fill: '#E6E7E3',
  // Translucent ink over whatever a row or button sits on: web hover, then press.
  hover: '#17191C08',
  pressed: '#17191C10',
  // The Latest pill: a raised white surface with amber text, mirroring dark; its shadow and hairline lift it.
  inverse: '#FFFFFF',
  onInverse: '#8C5200',
  // A switch: a light thumb on the amber track when on; off, a muted thumb on the neutral fill.
  thumb: '#FFFFFF',
  switchOn: '#8C5200',
  danger: '#B3261E',
};

export const dark: Colors = {
  background: '#131517',
  surface: '#1C1F22',
  // Raised above the surface, so a game's plate stands apart from its box in the dark.
  plate: '#353A41',
  onPlate: '#F5F5F4',
  onPlateMuted: '#B4B9C0',
  onField: '#F5F5F4',
  onFieldMuted: '#BFC5CC',
  text: '#ECEDEF',
  textMuted: '#A2A7AF',
  textDisabled: '#5E6268',
  border: '#2C3034',
  accent: '#FFB547',
  accentFill: '#FFB547',
  onAccent: '#2A1700',
  accentWash: '#3A2F1C',
  fill: '#33383E',
  hover: '#ECEDEF0A',
  pressed: '#ECEDEF14',
  // The Latest pill: a raised surface with amber text, not the brightest thing on a night screen.
  inverse: '#3A3F46',
  onInverse: '#FFB547',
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
} as const;

export const type = {
  score: { fontFamily: FONTS.bold, fontSize: 30, lineHeight: 34 },
  // The game page's hero: each side's score on its team's field.
  scoreDisplay: { fontFamily: FONTS.bold, fontSize: 56, lineHeight: 60 },
  title: { fontFamily: FONTS.bold, fontSize: 26, lineHeight: 32 },
  heading: { fontFamily: FONTS.semiBold, fontSize: 17, lineHeight: 22 },
  // A winning side on a slim plate; the losing side keeps heading's weight, muted.
  headingBold: { fontFamily: FONTS.bold, fontSize: 17, lineHeight: 22 },
  // A player's headline numbers, the largest thing in his row.
  stat: { fontFamily: FONTS.bold, fontSize: 22, lineHeight: 26 },
  body: { fontFamily: FONTS.regular, fontSize: 15, lineHeight: 20 },
  bodyStrong: { fontFamily: FONTS.semiBold, fontSize: 15, lineHeight: 20 },
  meta: { fontFamily: FONTS.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: FONTS.semiBold, fontSize: 12, lineHeight: 16 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { tag: 4, control: 8, sheet: 12, full: 999 } as const;
// Milliseconds.
export const motion = { press: 100, expand: 200, pulse: 900 } as const;
export const icon = { inline: 16, bar: 22 } as const;
export const layout = {
  target: 48,
  maxWidth: 600,
  // Every screen's boxes sit this far from the window edge; titles and section headings add space.xs.
  gutter: 12,
  hairline: 1,
  markBar: 3,
  statColumn: 34,
  statColumnWide: 52,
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
  // A stat tile column's narrowest width at font scale 1: a goalie's "30/33" and its gap fit it.
  statTile: 60,
  // A league switch, drawn by hand so Android and web look alike; the whole row is its target.
  switchWidth: 44,
  switchHeight: 24,
  switchThumb: 18,
  // A team color stripe beside its abbreviation.
  stripe: 4,
  // The page-coloured gap between the game hero's two team fields.
  seam: 2,
  // The Last game's rows against his season at font scale 1: the stat's label, its value and his
  // average (wide enough for "17:05" and "19:57"); the track between them takes what's left.
  normalLabel: 40,
  normalValue: 60,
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
  // The game hero's scores stop growing here; past it a 3-digit score shrinks to its half on Android.
  scoreMaxScale: 1.3,
  // expo-router's private tab item geometry; test/tokens.test.ts fails when an upgrade changes it.
  tabItemPadding: 5,
  tabIconSlot: 28,
} as const;
// Team color stripes beside abbreviations, never text or under text. A stripe marks a side as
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

// A team's field: the game page's hero halves and the player page's band, under onField text.
// Each is the team's darkest primary colour (black only where black leads; never amber or gold),
// darkened only as far as test/tokens.test.ts needs: muted text at 4.5:1, its bright stripe as an
// edge bar and the active star at 3:1. In dark, near-black fields are lifted to a charcoal that
// stands apart from the page.
export const lightTeamFields: Teams = {
  NHL: {
    ANA: '#000000',
    BOS: '#000000',
    BUF: '#003087',
    CGY: '#7A0A1C',
    CAR: '#7F0000',
    CHI: '#7C061A',
    COL: '#69243A',
    CBJ: '#002654',
    DAL: '#00442F',
    DET: '#790A16',
    EDM: '#041E42',
    FLA: '#041E42',
    LAK: '#111111',
    MIN: '#144331',
    MTL: '#192168',
    NSH: '#041E42',
    NJD: '#790A16',
    NYI: '#005096',
    NYR: '#003296',
    OTT: '#000000',
    PHI: '#000000',
    PIT: '#000000',
    SJS: '#004247',
    SEA: '#001628',
    STL: '#002F87',
    TBL: '#002868',
    TOR: '#00205B',
    UTA: '#010101',
    VAN: '#00205B',
    VGK: '#333F42',
    WSH: '#041E42',
    WPG: '#041E42',
  },
  NBA: {
    ATL: '#7A0A1C',
    BOS: '#00471E',
    BKN: '#000000',
    CHA: '#1D1160',
    CHI: '#790A26',
    CLE: '#7C0034',
    DAL: '#002B5E',
    DEN: '#0E2240',
    DET: '#16328E',
    GS: '#1D428A',
    HOU: '#790A26',
    IND: '#002D62',
    LAC: '#7A0A1C',
    LAL: '#552583',
    MEM: '#12173F',
    MIA: '#98002E',
    MIL: '#00471B',
    MIN: '#0C2340',
    NO: '#0C2340',
    NY: '#00538D',
    OKC: '#002D62',
    ORL: '#003E64',
    PHI: '#002B5C',
    PHX: '#1D1160',
    POR: '#781315',
    SAC: '#512874',
    SA: '#000000',
    TOR: '#790A26',
    UTAH: '#3E2680',
    WSH: '#002B5C',
  },
};

export const darkTeamFields: Teams = {
  NHL: {
    ANA: '#2D2D2D',
    BOS: '#2D2D2D',
    BUF: '#003087',
    CGY: '#7A0A1C',
    CAR: '#7F0000',
    CHI: '#7C061A',
    COL: '#69243A',
    CBJ: '#002B5E',
    DAL: '#00442F',
    DET: '#790A16',
    EDM: '#062A5C',
    FLA: '#062A5C',
    LAK: '#2C2C2C',
    MIN: '#144331',
    MTL: '#1A236E',
    NSH: '#062A5C',
    NJD: '#790A16',
    NYI: '#005096',
    NYR: '#003296',
    OTT: '#2D2D2D',
    PHI: '#2D2D2D',
    PIT: '#2D2D2D',
    SJS: '#004247',
    SEA: '#002E53',
    STL: '#002F87',
    TBL: '#002868',
    TOR: '#00266D',
    UTA: '#2C2C2C',
    VAN: '#00266D',
    VGK: '#333F42',
    WSH: '#062A5C',
    WPG: '#062A5C',
  },
  NBA: {
    ATL: '#7A0A1C',
    BOS: '#00471E',
    BKN: '#2D2D2D',
    CHA: '#26167E',
    CHI: '#790A26',
    CLE: '#7C0034',
    DAL: '#002B5E',
    DEN: '#122C53',
    DET: '#16328E',
    GS: '#1D428A',
    HOU: '#790A26',
    IND: '#002D62',
    LAC: '#7A0A1C',
    LAL: '#552583',
    MEM: '#1D2565',
    MIA: '#98002E',
    MIL: '#00471B',
    MIN: '#0F2C51',
    NO: '#0F2C51',
    NY: '#00538D',
    OKC: '#002D62',
    ORL: '#003E64',
    PHI: '#002B5C',
    PHX: '#26167E',
    POR: '#781315',
    SAC: '#512874',
    SA: '#2D2D2D',
    TOR: '#790A26',
    UTAH: '#3E2680',
    WSH: '#002B5C',
  },
};

// The Latest pill only; boxes stay flat.
export const shadow = { float: '0 4px 14px rgba(0, 0, 0, 0.25)' } as const;
export const opacity = { pressed: 0.6, disabled: 0.4, dimmed: 0.5 } as const;
