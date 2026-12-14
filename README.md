# FantasyX
Custom fantasy football dashboard; import your team, get insights, news, and more.

## Status

Import a team from ESPN (public or private league) and browse its roster, player game logs, the league standings and this week's head-to-head matchups. The matchup view shows each side's live win probability, the first insights feature, and a ticker of the week's NFL games; each game opens a page with its last play, top fantasy players under the league's scoring, team stats and box score. A settings switch changes every projection in the app between ESPN's and FantasyX's own (ESPN's adjusted by each player's track record against it this season), with a backtest of both. The league page has power rankings and playoff odds, and the Players page ranks every rostered and available player by rest-of-season value over replacement. Optional per-device credential persistence (see below); no accounts.

## Demo

No ESPN league to hand? **Try the demo** at the top of the import page opens week 13 of a real league, with every team, manager and uploaded logo swapped for made-up ones. NFL players, stats and projections are real. Every tab works, and the demo needs no backend, no ESPN and no credentials. It runs entirely from fixtures bundled under `frontend/public/demo/`, so it also works in the offseason.

There are two scenarios, and you can switch between them at any time from the banner under the header:

- **Mid-week:** Saturday, before Sunday's games, for start/sit, waivers and trades. The clock stays at that moment, so the week never looks half-played.
- **Game day:** a recording of that Sunday, from first kickoff to the last game. It replays one 10-minute frame per real minute, so scores, win probability and the NFL game pages move on their own. **Skip ahead** jumps 30 minutes, and **Restart** goes back to the morning.

The banner also has a team picker, so you can be any team in the league. The demo survives a reload, at the same scenario, team and point in the replay.

The demo is for trying the app, so you can't import a real team from inside it. **Exit demo**, in the banner, takes you back to the import page.

### Demo links

Add `?demo` to any page's URL to open it in the demo:

| Link | Opens |
| --- | --- |
| `/?demo` | Mid-week, as Pick Six Pack (team 4), the default |
| `/?demo=gameday` | Game day, from Sunday morning |
| `/matchup?demo=gameday&team=3` | Game day's matchup page, as Blitz Brigade (team 3) |

`team` is one of the demo league's team ids: 1, 3–6 and 8–16. Any `demo` value other than `gameday` opens mid-week.

### Hosting the demo

`npm run build:demo` (from `frontend/`) builds a demo-only frontend for hosting with no backend. Every visit opens the demo, mid-week unless a demo link says otherwise. The import page and **Exit demo** are gone, so there's no way to try a real league. A visitor's first visit opens a short welcome pop-up on what the site is and how to drive the demo; the **?** button in the demo banner opens it again. The build is in `frontend/dist/frontend/browser`. `npm run start:demo` serves the same build locally.

`vercel.json` at the repo root deploys this build to Vercel. To set it up, import the GitHub repository as a new Vercel project and leave **Root Directory** at the repository root. The file sets the install and build commands, the output folder, and the rewrite that serves `index.html` for every route, so deep links and demo links work. Every push to `main` then redeploys.

## Structure

- `backend/` — ASP.NET Core Web API (.NET 8, C#) that proxies and maps ESPN's fantasy API.
- `frontend/` — Angular SPA (PrimeNG + Tailwind CSS) with an import form and roster display.

## Running locally

**Backend** (from `backend/`):

```bash
dotnet run
```

Runs on `http://localhost:8080` (`https://localhost:8443` also available).

**Frontend** (from `frontend/`):

```bash
npm install
npm start
```

Runs on `http://localhost:4200` and expects the backend at `http://localhost:8080` (see `src/environments/environment.ts`).

Unit tests (Vitest, plain TypeScript utils only) run with `npm test`.

### Private ESPN leagues

Public leagues only need a league ID and season. Private leagues additionally require the `espn_s2` and `SWID` cookies from an authenticated ESPN browser session (Devtools → Application/Storage → Cookies → `fantasy.espn.com`).

By default these are only sent per-request and never stored. Checking **"Remember these details on this device"** saves them server-side (Postgres, hosted on Supabase), encrypted at rest via ASP.NET Core's Data Protection API, keyed by an opaque device ID stored in the browser's `localStorage` — there are no user accounts or passwords. "Forget saved details" deletes that row. Because there's no login, the device ID itself is effectively a bearer credential for that saved data; this is an accepted tradeoff for a single-user personal app, not something to expose to other people.

**Local setup**: requires a Postgres connection string set via .NET's Secret Manager (never commit it to `appsettings.json`):

```bash
cd backend
dotnet user-secrets set "ConnectionStrings:FantasyX" "<your Supabase session-pooler connection string>"
dotnet ef database update
```

### Weekly player ranking snapshots

A GitHub Actions workflow (`.github/workflows/capture-player-rankings.yml`) saves the league's player rankings every Wednesday in season, for a later backtest. It starts the backend, then runs `npm run capture:rankings` from `frontend/`, which can also be run by hand against a local backend:

```bash
cd backend
dotnet user-secrets set "Snapshots:CaptureKey" "<a long random string>"
```

Then, from `frontend/`, with the backend running, set `LEAGUE_ID`, `CAPTURE_KEY` (the same string), and `ESPN_S2` / `SWID` for a private league, and run `npm run capture:rankings`. Without a capture key configured, the backend's snapshot endpoint answers 404. The workflow reads the same values from repository secrets: `FANTASYX_DB_CONNECTION`, `FANTASYX_LEAGUE_ID`, `ESPN_S2`, `ESPN_SWID` and `SNAPSHOT_CAPTURE_KEY`.

### Recapturing the demo

The demo's fixtures are taken from a real league by two scripts, run by hand from `frontend/` with the backend running locally. Both read `LEAGUE_ID`, and `ESPN_S2` / `SWID` for a private league. `API_URL` defaults to `http://localhost:8080` and `SEASON` to the current NFL season.

1. **Capture** the backend's answers for the league into `frontend/demo-raw/`. This folder is gitignored, because it still has the league's real names.

   ```bash
   npm run capture:demo -- midweek   # any time after waivers clear, before Sunday's first kickoff
   npm run capture:demo -- gameday   # Sunday morning; runs until the day's games are over
   ```

   Game day waits for the first kickoff, then takes a frame every 10 minutes (`FRAME_MINUTES`). It skips frames where nothing changed and stops once the day's games are final, or after `MAX_HOURS` (default 15). If you stop it, run it again to resume where it left off.

2. **Scrub** the capture into the committed fixtures under `frontend/public/demo/`:

   ```bash
   npm run scrub:demo
   ```

   It swaps every team name, abbreviation, manager and uploaded logo for the made-up ones in `scripts/demo-names.ts`, and replaces each captured scenario's fixtures entirely. If any trace of the real league is left (names, the league id, cookie-shaped strings or uploaded-logo links), it writes nothing. Pass `ESPN_S2` and `SWID` to have it look for those values too. Set `DEMO_TEAM_ID` to choose the team visitors start as; otherwise it keeps the current default.

Review the scrubbed output before committing it. The full design is in `docs/PLAN.md`, "Demo mode".
