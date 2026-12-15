export interface Player {
  playerId: number;
  fullName: string;
  position: string;
  proTeam: string;
  slot: string;
  starter: boolean;
  injuryStatus: string | null;
  headshotUrl: string;
  isTeamLogo: boolean;
  projectedPoints: number;
  points: number;
  opponent: string | null;
  opponentIsHome: boolean | null;
  gameTimeUtc: string | null;
  opponentPositionRank: number | null;
  // Whether this week's game has ended (ESPN's scoreboard says so, or stats are official). False
  // with no game this week.
  gameFinal: boolean;
  // A compact summary of this week's stats ("5 REC, 84 YD, 1 TD"), null with none yet.
  statLine: string | null;
  // The game's state from ESPN's NFL scoreboard, and its quarter and clock ("Q3 4:12") while in
  // progress. Both null when the scoreboard isn't available (always, outside the matchup view).
  gameState: 'pre' | 'in' | 'post' | null;
  gameDetail: string | null;
  // The pro team with the ball while the game is in progress, and whether it's inside the 20. Null
  // and false whenever ESPN's scoreboard doesn't say (between plays, or outside the matchup view).
  possessionTeam: string | null;
  redZone: boolean;
}

export interface Team {
  teamId: number;
  name: string;
  abbrev: string;
  leagueName: string;
  wins: number;
  losses: number;
  ties: number;
  standingRank: number;
  leagueSize: number;
  players: Player[];
}

// streak is compact, e.g. "W3"; seed is 0 when ESPN hasn't ranked teams yet. divisionId is 0 in a
// league without divisions. waiverRank is the team's waiver priority (1 claims first) and
// budgetSpent its FAAB spent this season, both null when ESPN doesn't send them.
export interface Standing {
  teamId: number;
  seed: number;
  name: string;
  abbrev: string;
  logoUrl: string | null;
  owners: string[];
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  streak: string | null;
  divisionId: number;
  waiverRank: number | null;
  budgetSpent: number | null;
}

export interface MatchupSide {
  teamId: number;
  points: number;
  projectedPoints: number | null;
}

export interface Matchup {
  home: MatchupSide;
  away: MatchupSide;
}

// One regular-season matchup, played or not. awayTeamId and awayPoints are null for a bye.
export interface ScheduledMatchup {
  matchupPeriod: number;
  homeTeamId: number;
  awayTeamId: number | null;
  homePoints: number;
  awayPoints: number | null;
  winner: 'HOME' | 'AWAY' | 'TIE' | 'UNDECIDED';
}

// schedule is every regular-season matchup; a period before currentMatchupPeriod is complete.
// scoringPeriodsByMatchupPeriod lists the NFL weeks in each matchup period, keyed by period as a
// string, playoffs included (a playoff round can span two weeks).
// regularSeasonMatchupPeriods and playoffTeamCount are 0 when ESPN doesn't send them.
// lineupSlots are the starting slots (bench, IR and IDP left out). rosterSize is how many players a
// roster holds outside IR (0 when unknown); acquisition is null when ESPN doesn't send it. irSlots is
// how many IR slots a roster has (0 when unknown); tradeDeadline is when trades close (ISO), null
// when ESPN doesn't send one.
export interface League {
  leagueName: string;
  currentMatchupPeriod: number;
  standings: Standing[];
  matchups: Matchup[];
  scoringPeriodsByMatchupPeriod: Record<string, number[]>;
  regularSeasonMatchupPeriods: number;
  playoffTeamCount: number;
  playoffSeedingRule: string | null;
  schedule: ScheduledMatchup[];
  lineupSlots: LineupSlot[];
  rosterSize: number;
  acquisition: Acquisition | null;
  irSlots: number;
  tradeDeadline: string | null;
}

// How the league adds players: usesBudget in a FAAB league, where budget is each team's season
// budget. ESPN sends a budget even when it's unused.
export interface Acquisition {
  usesBudget: boolean;
  budget: number;
}

// points are totals for the whole matchup period; each player's points are for scoringPeriod only.
export interface MatchupTeam {
  team: Team;
  logoUrl: string | null;
  points: number;
  projectedPoints: number | null;
}

// The current week from POST /api/espn/matchups: every team plus who plays whom. A team missing
// from matchups has no matchup this period; awayTeamId is null for a bye. scoringPeriodsInMatchup
// is more than 1 in multi-week playoff rounds. nflGames is the NFL week's slate in kickoff order and
// teamsOnBye the pro teams without a game, both empty when ESPN's NFL scoreboard couldn't be read.
export interface WeekMatchups {
  leagueName: string;
  matchupPeriod: number;
  scoringPeriod: number;
  scoringPeriodsInMatchup: number;
  teams: MatchupTeam[];
  matchups: { homeTeamId: number; awayTeamId: number | null }[];
  nflGames: NflGame[];
  teamsOnBye: string[];
}

// One NFL game from ESPN's scoreboard. detail is the quarter and clock ("Q3 4:12", "Half") and
// statusText ESPN's own line ("Final/OT", "10/12 - 8:15 PM EDT"). possessionTeam, redZone,
// downDistance ("3rd & 7 at ARI 21") and lastPlay are only set while the game is in progress.
export interface NflGame {
  eventId: string;
  kickoffUtc: string | null;
  state: 'pre' | 'in' | 'post';
  detail: string | null;
  statusText: string;
  away: NflGameTeam;
  home: NflGameTeam;
  possessionTeam: string | null;
  redZone: boolean;
  downDistance: string | null;
  lastPlay: string | null;
  broadcast: string | null;
}

// abbrev matches Player.proTeam. score is null before kickoff; linescores (points per quarter, then
// overtime) are only filled in on the game summary.
export interface NflGameTeam {
  proTeamId: number;
  abbrev: string;
  name: string;
  score: number | null;
  record: string | null;
  linescores: string[];
}

export interface NflGameRequest extends LeagueTeamsRequest {
  scoringPeriod: number;
  eventId: string;
}

// One game's summary from POST /api/espn/nfl-game. teamStats and boxScore are empty before kickoff.
// fantasyPlayers are both teams' players under the league's scoring, best first; null when the
// league's player pool couldn't be read.
export interface NflGameDetail {
  game: NflGame;
  lastPlay: NflPlay | null;
  currentDrive: { teamAbbrev: string | null; description: string | null } | null;
  scoringPlays: NflPlay[];
  teamStats: { label: string; away: string; home: string }[];
  boxScore: NflBoxScoreTeam[];
  fantasyPlayers: NflFantasyPlayer[] | null;
}

// awayScore and homeScore are the score after the play, sent for scoring plays.
export interface NflPlay {
  text: string;
  type: string | null;
  period: number | null;
  clock: string | null;
  teamAbbrev: string | null;
  scoring: boolean;
  awayScore: number | null;
  homeScore: number | null;
  downDistance: string | null;
}

// Each row's stats and the totals line up with labels. playerId is the fantasy player id.
export interface NflBoxScoreTeam {
  teamAbbrev: string;
  categories: {
    name: 'passing' | 'rushing' | 'receiving' | 'kicking';
    labels: string[];
    rows: { playerId: number | null; name: string; stats: string[] }[];
    totals: string[];
  }[];
}

// Identity matches Player. points are this week's under the league's scoring, projectedPoints ESPN's.
export interface NflFantasyPlayer {
  playerId: number;
  fullName: string;
  position: string;
  proTeam: string;
  injuryStatus: string | null;
  headshotUrl: string;
  isTeamLogo: boolean;
  points: number;
  projectedPoints: number | null;
  statLine: string | null;
}

// One team's matchup, assembled client-side from WeekMatchups. opponent is null when the team
// has no matchup this period (a bye, or out of the playoffs).
export interface MatchupDetail {
  leagueName: string;
  matchupPeriod: number;
  scoringPeriod: number;
  team: MatchupTeam;
  opponent: MatchupTeam | null;
}

// One draft pick, with the player's week 1 projection (0 when ESPN has none).
export interface DraftPick {
  teamId: number;
  playerId: number;
  position: string;
  week1Projection: number;
}

// A starting lineup slot (bench and IR left out), e.g. FLEX x1 taking RB, WR or TE.
export interface LineupSlot {
  slot: string;
  count: number;
  eligiblePositions: string[];
}

// The league's draft, for the draft-day power ranking. picks is empty before the draft.
export interface Draft {
  picks: DraftPick[];
  lineupSlots: LineupSlot[];
}

export interface TeamSummary {
  teamId: number;
  name: string;
  abbrev: string;
}

export interface LeagueTeamsRequest {
  leagueId: number;
  season: number;
  espnS2?: string;
  swid?: string;
}

export interface ImportTeamRequest extends LeagueTeamsRequest {
  teamId: number;
}

export interface PlayerDetailRequest extends LeagueTeamsRequest {
  playerId: number;
}

export interface PlayerHistoryRequest extends LeagueTeamsRequest {
  scoringPeriod: number;
  playerIds: number[];
}

// One week a player played while projected above 0. opponentPositionRank is the opponent's current
// rank against the player's position (ESPN doesn't expose the rank as it stood that week).
export interface HistoryWeek {
  week: number;
  actual: number;
  projected: number;
  opponentPositionRank: number | null;
}

// One of a player's upcoming NFL games. opponentPositionRank is the opponent's current rank against
// the player's position, 1 (toughest) to 32 (easiest), or null when unknown.
export interface ScheduleWeek {
  week: number;
  opponent: string;
  isHome: boolean;
  opponentPositionRank: number | null;
}

// A player's weeks before the requested scoring period (empty with none), ESPN's projection for
// that period and each later NFL week it's projected above 0 (none for a bye or a player ruled out),
// and their team's games from that period on (none on a bye).
export interface PlayerHistory {
  playerId: number;
  weeks: HistoryWeek[];
  upcoming: { week: number; projected: number }[];
  schedule: ScheduleWeek[];
}

export interface AvailablePlayersRequest extends LeagueTeamsRequest {
  scoringPeriod: number;
  positions: string[];
  perPosition: number;
}

// A free agent or waiver player from POST /api/espn/available-players. weeks and upcoming follow
// PlayerHistory's rules. percentOwned is across all of ESPN, not this league. points is what they've
// scored in the requested scoring period so far.
export interface AvailablePlayer {
  playerId: number;
  fullName: string;
  position: string;
  proTeam: string;
  injuryStatus: string | null;
  headshotUrl: string;
  isTeamLogo: boolean;
  status: 'FREEAGENT' | 'WAIVERS';
  percentOwned: number;
  points: number;
  weeks: HistoryWeek[];
  upcoming: { week: number; projected: number }[];
  schedule: ScheduleWeek[];
}

// One ranked player in a saved snapshot. fantasyTeamId is null unless status is 'ROSTERED';
// weeklyProjections maps each week of the snapshot's window to points.
export interface PlayerRankingSnapshotEntry {
  playerId: number;
  position: string;
  fantasyTeamId: number | null;
  status: 'ROSTERED' | 'FREEAGENT' | 'WAIVERS';
  rank: number;
  positionRank: number;
  restOfSeasonPoints: number;
  value: number;
  weeklyProjections: Record<number, number>;
}

// A league's player rankings for one scoring period and projection source, as the capture workflow
// saves them (POST /api/player-ranking-snapshots). replacementLevels maps position to points.
export interface PlayerRankingSnapshotRequest {
  leagueId: number;
  season: number;
  scoringPeriod: number;
  projectionSource: 'ESPN' | 'FANTASYX';
  firstWeek: number;
  lastWeek: number;
  replacementLevels: Record<string, number>;
  entries: PlayerRankingSnapshotEntry[];
}

export type PlayerGameStatus = 'Played' | 'DidNotPlay' | 'Bye' | 'Upcoming';

export interface PlayerSeasonSummary {
  totalPoints: number;
  averagePoints: number;
  gamesPlayed: number;
  positionRank: number | null;
  seasonProjection: number;
  restOfSeasonProjection: number;
}

// One scoring stat's contribution to a game's points. statValue is the raw stat (or the actual
// points/yards allowed for a D/ST bracket); pointsEach is set only for stats that scale per unit.
export interface ScoringLine {
  label: string;
  statValue: number | null;
  pointsEach: number | null;
  points: number;
}

// statLine lines up index-for-index with PlayerDetail.statColumns. statLine and scoringBreakdown
// are null unless status is 'Played' (and ESPN sent per-stat points for the game).
export interface PlayerGame {
  week: number;
  status: PlayerGameStatus;
  opponent: string | null;
  isHome: boolean | null;
  gameTimeUtc: string | null;
  opponentPositionRank: number | null;
  projectedPoints: number | null;
  points: number | null;
  statLine: string[] | null;
  scoringBreakdown: ScoringLine[] | null;
  // Only in the demo's game-day replay, for this week's game: the matchup's compact stat summary
  // ("5 REC, 84 YD"), null with none, standing in for statLine and scoringBreakdown, which a replay
  // step doesn't have. Never sent by the backend.
  statSummary?: string | null;
}

export interface PlayerDetail {
  playerId: number;
  fullName: string;
  position: string;
  proTeam: string;
  injuryStatus: string | null;
  headshotUrl: string;
  isTeamLogo: boolean;
  currentWeek: number;
  summary: PlayerSeasonSummary;
  statColumns: string[];
  games: PlayerGame[];
}

export interface SavedCredentials {
  espnS2: string;
  swid: string;
  lastLeagueId: number | null;
  lastSeason: number | null;
  lastTeamId: number | null;
}

export interface SaveCredentialsRequest {
  espnS2: string;
  swid: string;
  lastLeagueId?: number;
  lastSeason?: number;
  lastTeamId?: number;
}
