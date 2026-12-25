import type { League } from '@our-players/shared';

// A team is written as its code (beside a score, in a tight table) or its full name, never a nickname alone
// (D-083). Keyed like tokens.ts' team colours; written as the sources write them.
// shortcut: names as of 2025–26 written here, since game rows carry only codes; upgrade to names from
// the API (as /v1/standings' `team.fullName`) if a team is renamed or added often.
export const TEAM_NAMES: Record<League, Record<string, string>> = {
  NHL: {
    ANA: 'Anaheim Ducks',
    BOS: 'Boston Bruins',
    BUF: 'Buffalo Sabres',
    CGY: 'Calgary Flames',
    CAR: 'Carolina Hurricanes',
    CHI: 'Chicago Blackhawks',
    COL: 'Colorado Avalanche',
    CBJ: 'Columbus Blue Jackets',
    DAL: 'Dallas Stars',
    DET: 'Detroit Red Wings',
    EDM: 'Edmonton Oilers',
    FLA: 'Florida Panthers',
    LAK: 'Los Angeles Kings',
    MIN: 'Minnesota Wild',
    MTL: 'Montréal Canadiens',
    NSH: 'Nashville Predators',
    NJD: 'New Jersey Devils',
    NYI: 'New York Islanders',
    NYR: 'New York Rangers',
    OTT: 'Ottawa Senators',
    PHI: 'Philadelphia Flyers',
    PIT: 'Pittsburgh Penguins',
    SJS: 'San Jose Sharks',
    SEA: 'Seattle Kraken',
    STL: 'St. Louis Blues',
    TBL: 'Tampa Bay Lightning',
    TOR: 'Toronto Maple Leafs',
    UTA: 'Utah Mammoth',
    VAN: 'Vancouver Canucks',
    VGK: 'Vegas Golden Knights',
    WSH: 'Washington Capitals',
    WPG: 'Winnipeg Jets',
  },
  NBA: {
    ATL: 'Atlanta Hawks',
    BOS: 'Boston Celtics',
    BKN: 'Brooklyn Nets',
    CHA: 'Charlotte Hornets',
    CHI: 'Chicago Bulls',
    CLE: 'Cleveland Cavaliers',
    DAL: 'Dallas Mavericks',
    DEN: 'Denver Nuggets',
    DET: 'Detroit Pistons',
    GS: 'Golden State Warriors',
    HOU: 'Houston Rockets',
    IND: 'Indiana Pacers',
    LAC: 'LA Clippers',
    LAL: 'Los Angeles Lakers',
    MEM: 'Memphis Grizzlies',
    MIA: 'Miami Heat',
    MIL: 'Milwaukee Bucks',
    MIN: 'Minnesota Timberwolves',
    NO: 'New Orleans Pelicans',
    NY: 'New York Knicks',
    OKC: 'Oklahoma City Thunder',
    ORL: 'Orlando Magic',
    PHI: 'Philadelphia 76ers',
    PHX: 'Phoenix Suns',
    POR: 'Portland Trail Blazers',
    SAC: 'Sacramento Kings',
    SA: 'San Antonio Spurs',
    TOR: 'Toronto Raptors',
    UTAH: 'Utah Jazz',
    WSH: 'Washington Wizards',
  },
};

// A team the table doesn't know still shows, as its code or whatever else is known of it.
export const teamName = (league: League, abbrev: string, unknown = abbrev): string =>
  (Object.hasOwn(TEAM_NAMES[league], abbrev) ? TEAM_NAMES[league][abbrev] : undefined) ?? unknown;

// The full name on two lines, "Columbus" over "Blue Jackets"; whole when it doesn't end in the nickname.
export const nameLines = ({
  fullName,
  name,
}: {
  fullName: string;
  name: string;
}): [string | null, string] =>
  fullName.endsWith(` ${name}`) ? [fullName.slice(0, -name.length - 1), name] : [null, fullName];

// A player's current team, which comes with its nickname.
export const currentTeam = (p: {
  league: League;
  team: { abbrev: string; name: string } | null;
}): string | null => p.team && teamName(p.league, p.team.abbrev, p.team.name);

type Teams = { league: League; away: { abbrev: string }; home: { abbrev: string } };

// The game with both sides named, for labels a screen reader says ("Pittsburgh Penguins 7–2 at Colorado Avalanche"):
// the text helpers that write codes on screen then write names.
export const withTeamNames = <G extends Teams>(game: G): G => ({
  ...game,
  away: { ...game.away, abbrev: teamName(game.league, game.away.abbrev) },
  home: { ...game.home, abbrev: teamName(game.league, game.home.abbrev) },
});
