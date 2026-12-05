# Status board

Update this file before and after every piece of work (see "Team collaboration"
in `AGENTS.md`). Status: todo | in progress | blocked | done.

| Feature | Owner | Branch | Status | Next step | Notes |
| ------- | ----- | ------ | ------ | --------- | ----- |
| Skeleton (API + web + deploy) | Houssem | main | done | Wait for the challenge subject | Deployed on Northflank |
| Museum UI | Nour | feat/museum-ui | in progress | Verify SPA fallback, wire Vérificateur pages, open PR to main | Spec: `docs/specs/museum-ui.md`. Roman-futurist UI uses mock data (5 rooms, 9-step tour). Does not touch `apps/api`. |
| La Traversée (Getlink) | Nour | feat/getlink | ready for PR | Houssem merges PR #4, then runs Gates A and B on the deployed URL | Phases 3–4 complete; English `en.ts` done (non-dev review pending); main merged (registre) and Vérificateur pages translated, French server content kept with lang="fr". Quiz, demo controls, offline behavior, dialog focus, reduced motion and day/tunnel contrast verified locally. |
| Le Vérificateur (Info ou intox) | Houssem | `feat/verificateur-ext` | in progress | Task 10 (demo cache), the cache being generated with the real key; 7–8 now owned by someone else | MVP merged to `main` (PR #2). Main merged into the extension branch: `strings.ts` deleted, registre strings moved into `fr.verificateur.registre`. Task 11 done and wired: in-memory registre, `/api/registre`, `/registre` text + `RegistrePage.tsx`, `registrePath`, App route, link from `/verifier`, admin DELETE. Offline + encoding: the web always tries its 10 s fetch and shows the network notice with « Réessayer » (same text resent); `POST /verifier` reads body bytes and falls back to windows-1252 when they are not UTF-8 (as Git Bash sends it). Task 9 done: Groq via `fetch` (JSON mode; `llama-3.3-70b-versatile` retired 2026-08-16, so `openai/gpt-oss-120b`), `AI_API_KEY`/`AI_MODEL`/`AI_BASE_URL`, zod, 6 s, guard on vrai/faux/probab/%, `IA indisponible` fallback logged to `/api/logs`, separate "Assistance IA" panel — the verdict is proved identical with AI ok, failing and off — 186 tests, lint/typecheck/test/build green; never pushed |
| Bug dans la matrice | Nour | feat/bug-matrice | in progress | PR open; bonus waits for feat/data-detective on main; then the PDF | Spec: `docs/specs/bug-matrice.md`. Web only (`apps/web/src/matrice/`), no data or curl change. Steps 1–5 built (3 required glitches, report dialog, /carnet). |
| curl-moi ça + museum data | Hedil | `feat/data-detective` (contains `feat/curl`) | ready for PR | Houssem merges the PR « curl-moi ça + Data Detective »; set `PUBLIC_URL` on Northflank BEFORE the deploy; then `node scripts/curl-check.mjs <url>` and commit `docs/curl-transcript.txt` | Levels 1–4 done, Level 3 end to end (POST `/verifier` → `/registre` → `/api/registre` → browser `/registre`); `curl-check` passes 11/11 on a local build |
| Data Detective (enquête sur `regard-webb`) | Hedil | `feat/data-detective` | ready for PR | Same PR as curl-moi ça; then the deployed check: 3 scenarios + one decision that survives a reload | Tasks 1–6 + admin reset done; web link translated (fr/en), the enquête page itself is French only; spec `docs/specs/data-detective.md` (locked v2) |
| Museum data (single source, Plan B) | Hedil | `fix/data-parity` | ready for PR | Houssem's agent opens the PR and merges | Museum data: two copies guarded by `apps/web/src/data/parity.test.ts`; content goes to Hedil until 04:00 |

## curl-moi ça: dependency check (task 1)

- [ ] Deployed URL known and at most 45 characters (`https://` included). Asked of Houssem; not written in the repo yet.
- [x] `data.ts` holds rooms, exhibits, labels and room blurbs (copied from `feat/museum-ui`).
- [x] `getTour()`, `GET /api/tour`, `getRoomSummaries()` exist, with tests.
- [x] `MemoryClaimStore`, curl `POST /verifier` storing a claim, text `/registre`, `GET /api/registre`, browser `/registre` page: on `main` (Vérificateur task 11), checked end to end on `feat/data-detective`.
- [x] `POST /verifier` (verdict only), `GET /methode` exist on `main`.

## Shared contract changes

Log every change to shared files (`packages/shared`, API routes index, data
module, `AGENTS.md`, CI config), newest first.

| Date | Who | Change |
| ---- | --- | ------ |
| 2026-12-04 | Hedil | New optional env var `ADMIN_TOKEN` (in `.env.example`): enables `DELETE /api/enquete/decisions` (header `Authorization: Bearer <token>`, 204 and the journal emptied; 401 wrong token; 404 when unset; 10 attempts a minute per IP). Not needed for the demo |
| 2026-12-04 | Hedil | `apps/api/src/curl/**`: new text screen `GET /expo/:id/enquete` (`renderEnquete`, only for exhibits with an enquête, else the usual text 404); `/expo/regard-webb` and `/aide` gain the command `curl -s {site}/expo/regard-webb/enquete`. `registerEnqueteRoutes` shares its store through `app.locals.enqueteStore` |
| 2026-12-04 | Hedil | `apps/api/src/curl/**`: `/aide` gains a « DATA DETECTIVE » section (`renderAide` takes an optional 4th argument) with the address `/expo/regard-webb/enquete`. No existing command changed |
| 2026-12-04 | Hedil | `apps/api/src/index.ts`: one line, `registerEnqueteRoutes(app)`. New routes (live): `GET /api/enquete/:id`, `GET /api/enquete/:id/decisions`, `POST /api/enquete/:id/decision` (10 per minute per IP; decisions kept in memory, 500 at most) |
| 2026-12-04 | Hedil | `apps/api/src/data.ts`: second source on `regard-webb` (NASA, `https://science.nasa.gov/mission/webb/`, kind « agence spatiale »). Nour adds the same entry to `apps/web/src/data/mockExhibits.ts` (wiring commit) |
| 2026-12-04 | Hedil | `packages/shared/src/enquete.ts` (re-exported from `index.ts`): `EvidenceLevel`, `ScenarioId`, `DecisionChoice`, `EvidenceRow`, `EvidenceResult`, `EnqueteScenario`, `Enquete`, `EnqueteDecision`; no existing type changed. Routes to come: `GET /api/enquete/:id`, `GET /api/enquete/:id/decisions`, `POST /api/enquete/:id/decision` |
| 2026-12-03 | Hedil | `apps/api/src/data.ts`: museum rooms, exhibits, `STATUS_LABELS`, `ORIGIN_LABELS`, `ROOM_BLURBS` (copied from `feat/museum-ui`) and `getRooms/getExhibits/getExhibit/getTour/getRoomSummaries/getEphemeral`; `apps/api/src/index.ts` registers `registerMuseumRoutes` |
| 2026-12-03 | Hedil | `packages/shared`: added `TourEntry` (`id`, `room`, `year`) and `RoomSummary` (`Room` + `count`, `firstYear`, `lastYear`); no existing type changed. New routes: `GET /api/rooms`, `/api/exhibits`, `/api/exhibits/:id`, `/api/tour` |
| 2026-12-03 | Houssem | `AppOptions.routes` now also receives the `LogStore`, so an AI failure reaches `GET /api/logs`; existing `(app) => ...` callbacks are unchanged |
| 2026-12-03 | Houssem | Extension endpoints `GET /api/registre`, `DELETE /api/registre`, `GET /registre` (text) and web `RegistrePage.tsx`; no shared type changed (`RegistreEntry` reused as-is), `ClaimStore` stays inside `apps/api` |
| 2026-12-03 | Houssem | `MethodInfo.thresholds` typed as `Thresholds` (was `unknown` in the spec snippet) |
| 2026-12-03 | Houssem | `packages/shared/src/verificateur.ts` (re-exported from `index.ts`): `Mode`, `Level`, `AnalysisStatus`, `RuleCategory`, `RuleHit`, `Verdict`, `RuleDefinition`, `Thresholds`, `MethodInfo`, `AiClaim`, `AiAssistance`, `Analysis`, `RegistreEntry`, `DemoExample` |
| 2026-12-03 | Houssem | Cherry-picked Nour's museum types from `feat/museum-ui` (`a75a345` → `e386190`): `RoomId`, `Status`, `Origin`, `Exhibit`, `Room` |
| 2026-12-03 | Houssem | API: SPA fallback in `createApp` for non-`/api` GET pages requested with `Accept: text/html` |
| 2026-12-03 | Nour | `apps/web` now depends on `react-router-dom` and `@fontsource/*` (lockfile updated) |
| 2026-12-03 | Nour | Museum types added: `RoomId`, `Status`, `Origin`, `Exhibit`, `Room` (existing types unchanged) |
| 2026-12-02 | Houssem | Initial contracts: `Content`, `LogEntry` |
