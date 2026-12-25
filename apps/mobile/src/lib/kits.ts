import type { League } from '@our-players/shared';

// A team's shirt, drawn from flat colours only: no logo, no crest, no photo.
// base: the coloured shirt; trim and second: its stripes; ink over rim: the number and its outline on the
// coloured shirt; dark: the name and number on the white shirt. test/kits.test.ts holds their contrast.
export type Kit = {
  base: string;
  trim: string;
  second: string;
  ink: string;
  rim: string | null;
  dark: string;
  nick: string;
};

const kit = (
  nick: string,
  base: string,
  trim: string,
  second: string,
  ink = '#FFFFFF',
  rim: string | null = trim,
  dark = base,
): Kit => ({ base, trim, second, ink, rim, dark, nick });

const W = '#FFFFFF';
const K = '#121212';

// Keyed as team-names.ts is.
// shortcut: colours as of 2025–26 written here; update when a team changes its shirt or its code.
export const KITS: Record<League, Record<string, Kit>> = {
  NHL: {
    ANA: kit('Ducks', '#CF4520', K, '#B5985A'),
    BOS: kit('Bruins', K, '#FFB81C', W, '#FFB81C', null),
    BUF: kit('Sabres', '#003087', '#FFB81C', W),
    CGY: kit('Flames', '#C8102E', '#F1BE48', W),
    CAR: kit('Hurricanes', '#CC0000', K, W),
    CHI: kit('Blackhawks', '#C8102E', K, W),
    COL: kit('Avalanche', '#6F263D', '#236192', W),
    CBJ: kit('Blue Jackets', '#041E42', '#C8102E', W),
    DAL: kit('Stars', '#006341', K, '#C4CED4'),
    DET: kit('Red Wings', '#CE1126', W, W, W, null),
    EDM: kit('Oilers', '#00308F', '#FF4C00', W),
    FLA: kit('Panthers', '#C8102E', '#041E42', '#B9975B'),
    LAK: kit('Kings', K, '#A2AAAD', W, W, '#5F676A'),
    MIN: kit('Wild', '#154734', '#A6192E', '#DDCBA4', '#DDCBA4'),
    MTL: kit('Canadiens', '#AF1E2D', '#192168', W),
    NSH: kit('Predators', '#FFB81C', '#041E42', W, '#041E42', W, '#041E42'),
    NJD: kit('Devils', '#CE1126', K, W),
    NYI: kit('Islanders', '#00468B', '#F47D30', W),
    NYR: kit('Rangers', '#0038A8', '#CE1126', W),
    OTT: kit('Senators', K, '#C8102E', '#B79257'),
    PHI: kit('Flyers', '#E03C00', K, W),
    PIT: kit('Penguins', K, '#FCB514', W),
    SJS: kit('Sharks', '#006D75', K, '#EA7200'),
    SEA: kit('Kraken', '#001628', '#99D9D9', '#355464', '#99D9D9', '#355464'),
    STL: kit('Blues', '#002F87', '#FCB514', W),
    TBL: kit('Lightning', '#002868', W, W, W, null),
    TOR: kit('Maple Leafs', '#00205B', W, W, W, null),
    UTA: kit('Mammoth', K, '#6CACE4', W),
    VAN: kit('Canucks', '#00205B', '#00843D', W),
    VGK: kit('Golden Knights', '#333F42', '#B4975A', K),
    WSH: kit('Capitals', '#C8102E', '#041E42', W),
    WPG: kit('Jets', '#041E42', '#55A0D6', W),
  },
  NBA: {
    ATL: kit('Hawks', '#C8102E', '#FDB927', K),
    BOS: kit('Celtics', '#007A33', W, W, W, null),
    BKN: kit('Nets', K, W, W, W, null),
    CHA: kit('Hornets', '#00778B', '#1D1160', W),
    CHI: kit('Bulls', '#CE1141', K, W, W, K),
    CLE: kit('Cavaliers', '#860038', '#FDBB30', W, '#FDBB30', null),
    DAL: kit('Mavericks', '#00538C', '#002B5E', '#B8C4CA'),
    DEN: kit('Nuggets', '#0E2240', '#FEC524', '#8B2131', '#FEC524', null),
    DET: kit('Pistons', '#1D42BA', '#C8102E', W),
    GS: kit('Warriors', '#1D428A', '#FFC72C', '#FFC72C', '#FFC72C', null),
    HOU: kit('Rockets', '#CE1141', W, K, W, null),
    IND: kit('Pacers', '#002D62', '#FDBB30', W, '#FDBB30', null),
    LAC: kit('Clippers', '#0C2340', '#C8102E', W),
    LAL: kit('Lakers', '#FDB927', '#552583', '#552583', '#552583', W, '#552583'),
    MEM: kit('Grizzlies', '#12173F', '#5D76A9', '#F5B112'),
    MIA: kit('Heat', K, '#98002E', '#F9A01B'),
    MIL: kit('Bucks', '#00471B', '#EEE1C6', '#0077C0', '#EEE1C6', null),
    MIN: kit('Timberwolves', '#0C2340', '#78BE20', '#236192', W, '#236192'),
    NO: kit('Pelicans', '#0C2340', '#C8102E', '#85714D'),
    NY: kit('Knicks', '#0062A8', '#F58426', W),
    OKC: kit('Thunder', '#0072B5', '#EF3B24', '#FDBB30'),
    ORL: kit('Magic', '#0070B5', K, W),
    PHI: kit('76ers', '#0062A8', '#ED174C', W),
    PHX: kit('Suns', '#1D1160', '#E56020', '#F9A01B'),
    POR: kit('Blazers', K, '#E03A3E', W),
    SAC: kit('Kings', '#5A2D81', '#A2AAAD', K, W, K),
    SA: kit('Spurs', K, '#C4CED4', W, W, null),
    TOR: kit('Raptors', '#CE1141', K, W),
    UTAH: kit('Jazz', '#3E2680', '#79A3DC', W),
    WSH: kit('Wizards', '#CF142B', '#002B5E', W),
  },
};

const UNKNOWN = kit('', '#4A5F57', '#A9C6B8', W);

// A code the sources start sending later still gets a shirt, with its code as the name.
export const kitOf = (league: League, abbrev: string): Kit =>
  (Object.hasOwn(KITS[league], abbrev) ? KITS[league][abbrev] : undefined) ?? {
    ...UNKNOWN,
    nick: abbrev,
  };

// The shirt worn that night: NHL visitors in white, NBA home teams in white (the leagues' long custom), so the
// two sides of a game never look alike.
export const wearsWhite = (league: League, side: 'away' | 'home'): boolean =>
  side === (league === 'NHL' ? 'away' : 'home');

const brightness = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
  return 0.3 * r + 0.59 * g + 0.11 * b;
};
// Whether a white shirt's number may wear this outline: white on white is none, and one near as dark as the number
// itself only blurs it.
export const outlines = (rim: string, number: string): boolean =>
  brightness(rim) < 235 && brightness(rim) - brightness(number) > 40;
