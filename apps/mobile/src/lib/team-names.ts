import type { League } from '@our-players/shared';

// A team standing alone (a heading, a description of a person, anything spoken) is named by its
// nickname; beside a score or in a table it keeps its code (the
// standings name their teams where there's room: nicknamesFit). Keyed like tokens.ts' team colours.
// shortcut: nicknames as of 2025–26 written here, since game rows carry only codes; upgrade to names from
// the API (as /v1/players' `team.name`) if a team is renamed or added often.
export const TEAM_NAMES: Record<League, Record<string, string>> = {
  NHL: {
    ANA: 'Ducks',
    BOS: 'Bruins',
    BUF: 'Sabres',
    CGY: 'Flames',
    CAR: 'Hurricanes',
    CHI: 'Blackhawks',
    COL: 'Avalanche',
    CBJ: 'Blue Jackets',
    DAL: 'Stars',
    DET: 'Red Wings',
    EDM: 'Oilers',
    FLA: 'Panthers',
    LAK: 'Kings',
    MIN: 'Wild',
    MTL: 'Canadiens',
    NSH: 'Predators',
    NJD: 'Devils',
    NYI: 'Islanders',
    NYR: 'Rangers',
    OTT: 'Senators',
    PHI: 'Flyers',
    PIT: 'Penguins',
    SJS: 'Sharks',
    SEA: 'Kraken',
    STL: 'Blues',
    TBL: 'Lightning',
    TOR: 'Maple Leafs',
    UTA: 'Mammoth',
    VAN: 'Canucks',
    VGK: 'Golden Knights',
    WSH: 'Capitals',
    WPG: 'Jets',
  },
  NBA: {
    ATL: 'Hawks',
    BOS: 'Celtics',
    BKN: 'Nets',
    CHA: 'Hornets',
    CHI: 'Bulls',
    CLE: 'Cavaliers',
    DAL: 'Mavericks',
    DEN: 'Nuggets',
    DET: 'Pistons',
    GS: 'Warriors',
    HOU: 'Rockets',
    IND: 'Pacers',
    LAC: 'Clippers',
    LAL: 'Lakers',
    MEM: 'Grizzlies',
    MIA: 'Heat',
    MIL: 'Bucks',
    MIN: 'Timberwolves',
    NO: 'Pelicans',
    NY: 'Knicks',
    OKC: 'Thunder',
    ORL: 'Magic',
    PHI: '76ers',
    PHX: 'Suns',
    POR: 'Trail Blazers',
    SAC: 'Kings',
    SA: 'Spurs',
    TOR: 'Raptors',
    UTAH: 'Jazz',
    WSH: 'Wizards',
  },
};

// A team the table doesn't know still shows, as its code.
export const teamName = (league: League, abbrev: string): string =>
  (Object.hasOwn(TEAM_NAMES[league], abbrev) ? TEAM_NAMES[league][abbrev] : undefined) ?? abbrev;

type Teams = { league: League; away: { abbrev: string }; home: { abbrev: string } };

// The game with both sides named, for labels a screen reader says ("Penguins 7–2 at Avalanche"):
// the text helpers that write codes on screen then write names.
export const withTeamNames = <G extends Teams>(game: G): G => ({
  ...game,
  away: { ...game.away, abbrev: teamName(game.league, game.away.abbrev) },
  home: { ...game.home, abbrev: teamName(game.league, game.home.abbrev) },
});
