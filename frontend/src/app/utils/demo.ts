import { DemoFrame, DemoManifest, DemoScenario } from '../models/demo.model';
import { AvailablePlayer, PlayerDetail, PlayerGame, PlayerHistory, WeekMatchups } from '../models/team.model';
import { REFRESH_INTERVAL_MS } from './live-refresh';
import { gamePhase } from './player-format';

// The demo league's plumbing: which fixture answers each backend call, and the game-day replay's
// steps. See docs/PLAN.md, "Demo mode".

// The demo league's id in every request. ESPN league ids start at 1, so a request for league 0 can
// only be the demo's, and only those are answered from the fixtures.
export const DEMO_LEAGUE_ID = 0;

// How each scenario is named and pitched, on the landing card and the demo banner.
export const DEMO_SCENARIO_INFO: Record<DemoScenario, { label: string; description: string }> = {
  midweek: {
    label: 'Mid-week',
    description: 'Before Sunday’s games: set a lineup, work the waiver wire and weigh up trades.',
  },
  gameday: {
    label: 'Game day',
    description: 'A real Sunday replayed, a step a minute: live scores, win probability and game updates.',
  },
};

// How long each step of the game-day replay lasts, in real time. The same as the matchup view's
// live refresh, so each refresh lands on the next step.
export const DEMO_STEP_MS = REFRESH_INTERVAL_MS;

// A fixture file under the app's base path, and how to cut the answer from it when it holds more
// than was asked for. With `with`, the answer also draws on a second fixture, passed to select
// beside the first.
export interface DemoRoute {
  path: string;
  with?: string;
  select?: (json: unknown, other?: unknown) => unknown;
}

// Where the game-day replay is: null on the first step (the Sunday-morning capture), else the
// index of the frame shown. Mid-week is always null.
export type DemoFrameIndex = number | null;

const ID = /^\d+$/;

// The fixture that answers a demo request to /api/espn/<endpoint>, or null for one the demo doesn't
// have (an unknown endpoint, or an id that isn't one). On game day, the current frame's matchups
// are the week, and each team, and each rostered player's game this week, is as it is in them.
export function demoRoute(
  endpoint: string,
  body: Record<string, unknown>,
  scenario: DemoScenario,
  frame: DemoFrameIndex,
  frames: readonly DemoFrame[],
): DemoRoute | null {
  const base = `demo/${scenario}`;
  const matchups = frame === null ? `${base}/matchups.json` : `${base}/frames/${frames[frame].frame}/matchups.json`;
  const id = (key: string) => {
    const value = String(body[key] ?? '');
    return ID.test(value) ? value : null;
  };

  switch (endpoint) {
    case 'leagues/teams':
      return { path: `${base}/teams.json` };
    case 'league':
      return { path: `${base}/league.json` };
    case 'draft':
      return { path: `${base}/draft.json` };
    case 'matchups':
      return { path: matchups };
    case 'team': {
      const teamId = id('teamId');
      if (teamId === null) return null;
      if (frame === null) return { path: `${base}/team/${teamId}.json` };
      return {
        path: matchups,
        select: (week) => (week as WeekMatchups).teams.find((t) => t.team.teamId === Number(teamId))?.team ?? null,
      };
    }
    case 'player': {
      const playerId = id('playerId');
      if (playerId === null) return null;
      const path = `${base}/player/${playerId}.json`;
      if (frame === null) return { path };
      const asOf = new Date(frames[frame].capturedAt);
      return { path, with: matchups, select: (detail, week) => withReplayGame(detail as PlayerDetail, week as WeekMatchups, asOf) };
    }
    case 'player-history': {
      const wanted = new Set((body['playerIds'] as number[] | undefined) ?? []);
      return {
        path: `${base}/history.json`,
        select: (all) => (all as PlayerHistory[]).filter((h) => wanted.has(h.playerId)),
      };
    }
    case 'available-players': {
      const positions = (body['positions'] as string[] | undefined) ?? [];
      const perPosition = Number(body['perPosition'] ?? 0);
      return { path: `${base}/available.json`, select: (all) => selectAvailable(all as AvailablePlayer[], positions, perPosition) };
    }
    case 'nfl-game': {
      const eventId = id('eventId');
      if (eventId === null) return null;
      const from = frame === null ? undefined : frames.slice(0, frame + 1).reverse().find((f) => f.games.includes(eventId));
      return { path: from ? `${base}/frames/${from.frame}/nfl-game/${eventId}.json` : `${base}/nfl-game/${eventId}.json` };
    }
    default:
      return null;
  }
}

// A player's detail as of a game-day replay step. The player files are captured once, on Sunday
// morning, so this week's game is filled in from the step's matchups, the way the backend reads
// ESPN's: played, with the points and the stat summary, once the player has any; not played once
// the game is over without them; otherwise as captured. A replay step has no per-stat columns or
// scoring breakdown, so statSummary stands in for both. Players on no roster aren't in the matchups
// and stay as captured.
export function withReplayGame(detail: PlayerDetail, week: WeekMatchups, asOf: Date): PlayerDetail {
  const player = week.teams.flatMap((t) => t.team.players).find((p) => p.playerId === detail.playerId);
  const captured = detail.games.find((g) => g.week === week.scoringPeriod);
  if (!player || captured?.status !== 'Upcoming') return detail;

  const phase = gamePhase(player, asOf);
  const played = player.points !== 0 || player.statLine !== null;
  if (!(phase === 'live' && played) && phase !== 'final') return detail;

  const game: PlayerGame = {
    ...captured,
    status: played ? 'Played' : 'DidNotPlay',
    points: played ? player.points : 0,
    statLine: null,
    scoringBreakdown: null,
    statSummary: player.statLine,
  };
  const totalPoints = detail.summary.totalPoints + game.points!;
  const gamesPlayed = detail.summary.gamesPlayed + (played ? 1 : 0);
  return {
    ...detail,
    summary: { ...detail.summary, totalPoints, gamesPlayed, averagePoints: gamesPlayed ? totalPoints / gamesPlayed : 0 },
    games: detail.games.map((g) => (g === captured ? game : g)),
  };
}

// The available players at each position asked for, up to perPosition each, in the order captured.
export function selectAvailable(all: readonly AvailablePlayer[], positions: readonly string[], perPosition: number): AvailablePlayer[] {
  return positions.flatMap((position) => all.filter((p) => p.position === position).slice(0, perPosition));
}

// The game-day replay's steps, as clock times: the Sunday-morning capture, then each frame.
export function stepTimes(manifest: DemoManifest, frames: readonly DemoFrame[]): number[] {
  return [Date.parse(manifest.capturedAt), ...frames.map((f) => Date.parse(f.capturedAt))];
}

// The step shown `now`, for a replay started at startedAt (both real time). It stays on the last
// step once the replay is over.
export function replayStep(stepCount: number, startedAt: number, now: number): number {
  return Math.min(Math.max(0, Math.floor((now - startedAt) / DEMO_STEP_MS)), stepCount - 1);
}

// The frame a step shows: none on the first step, which is the Sunday-morning capture.
export function stepFrame(step: number): DemoFrameIndex {
  return step === 0 ? null : step - 1;
}

// Real milliseconds until the replay's next step, or null on the last one.
export function msUntilNextStep(stepCount: number, startedAt: number, now: number): number | null {
  const step = replayStep(stepCount, startedAt, now);
  return step >= stepCount - 1 ? null : startedAt + (step + 1) * DEMO_STEP_MS - now;
}

// How far short of a skip's target a step can be and still count as reaching it. Frames are taken
// a second or two after each mark (1:30:01), so a 30-minute skip from 1:00:01 should land on 1:30:00,
// not the frame after it.
const SKIP_LEEWAY_MS = 60 * 1000;

// The replay start that moves it on by `minutes` of game time: to the first step about that far
// past the current one's time (SKIP_LEEWAY_MS short is close enough), or the last step. It never
// moves back.
export function skipAheadStart(times: readonly number[], startedAt: number, now: number, minutes: number): number {
  const step = replayStep(times.length, startedAt, now);
  const target = times[step] + minutes * 60 * 1000 - SKIP_LEEWAY_MS;
  const index = times.findIndex((t, i) => i > step && t >= target);
  const next = index === -1 ? times.length - 1 : index;
  return now - next * DEMO_STEP_MS;
}
