# Spec: Single source for the museum content (v2)

Owner: Hedil · Status: locked (plan only, not started)

## Decision for tonight: Plan B

The prerequisites (`feat/curl` and `feat/data-detective` merged into `main`)
will not be in place by the 02:45 cut-off. **Tonight we apply Plan B**: keep
the two copies and make every difference between them fail CI.

The full migration to `packages/shared` is **postponed until after the Nuit de
l'Info**. Its design is kept below, with the reviewers' corrections, so it can
be picked up later without re-planning.

## Background

The rooms, exhibits, labels and tour order exist twice:

| Copy | Files | Used by |
| ---- | ----- | ------- |
| Server | `apps/api/src/data.ts` | the API, curl, Data Detective |
| Web | `apps/web/src/data/mockExhibits.ts` and `museum.ts`; the labels in `apps/web/src/i18n/fr.ts` | the site, bundled for offline use |

Checked on `feat/data-detective` (313927d), the two copies are identical:

- rooms, all 9 exhibits, the tour order, the room summaries and the ephemeral
  list;
- `STATUS_LABELS`, `ORIGIN_LABELS` and `ROOM_BLURBS` equal `fr.status`,
  `fr.origins` and `fr.roomBlurb`.

**The NASA source on `regard-webb` is confirmed in both copies.**

- Server copy: added in fc41034.
- Web copy: added in Hedil's wiring commit 5e0b138, « chore(web): wire
  enquête ».
- Both have the same values: label « James Webb Space Telescope (NASA) », url
  `https://science.nasa.gov/mission/webb/`, `date: CONSULTED` (2026-12-03),
  kind « agence spatiale ».

It is **not on `main` yet**; it arrives with the `feat/data-detective` merge.

## Plan B (tonight)

Owner: Hedil. Branch: `fix/data-parity`, started from `main` **after**
`feat/curl` and `feat/data-detective` are merged. Budget: **15 min**.
Tests only: no runtime code changes, no change to either copy's content.

### 1. Parity test

**File**: `apps/web/src/data/parity.test.ts`. It is picked up by the root
Vitest run (`apps/**/*.test.ts`).

Why it lives on the web side: the web tsconfig uses `moduleResolution:
Bundler`. That accepts both the web's extensionless imports and the API's
`.js` imports. `apps/api/src/data.ts` has only `import type` imports, so
importing it from the web test pulls in no Node code.

It compares the web copy with the server copy:

| Compared | Web | Server |
| -------- | --- | ------ |
| Rooms (id, name, firstExhibit, order) | `getRooms()` | `getRooms()` |
| Exhibits, in order: id, year, room, previous, next, title (fr, en), text (fr, en), status, origin, sources (label, url, date, kind) | `mockExhibits` | `getExhibits()` |
| Status labels | `fr.status` | `STATUS_LABELS` |
| Origin labels | `fr.origins` | `ORIGIN_LABELS` |
| Room blurbs | `fr.roomBlurb` | `ROOM_BLURBS` |
| Tour order (ids) | `getTour().map(e => e.id)` | `getTour().map(e => e.id)` |

**Failure messages name the field**:

- Compare field by field, not one big `toEqual`, and put the path in the
  assertion message, e.g. `exhibit regard-webb · sources[1].url differs (web
  vs server)`.
- Missing or extra ids are listed by name, e.g. `exhibit only in web:
  nouvelle-oeuvre`.

### 2. Chain checks (run on both copies)

Write one helper, `checkChains(rooms, exhibits)`, and call it once per copy.

- Every exhibit's `room` is an existing room.
- `previous` and `next` point to existing ids **in the same room**.
- Links are symmetric: `A.next === B` ⇔ `B.previous === A`.
- For each room, the chain starts at `firstExhibit`, whose `previous` is
  `null`. Following `next` from there:
  - never loops (no cycle);
  - visits **every** exhibit of that room.
- Every exhibit appears **exactly once** in the tour.

Checked on the current data, every rule holds. Numérique: le-nuage › attention
› le-prompt › interface-invisible › memoire-partagee. The other four rooms have
one exhibit each. No link crosses rooms.

### 3. Pinned ids

These ids must exist in both copies:

| Id | Kind | Pinned for |
| -- | ---- | ---------- |
| `numerique` | room | Bug dans la matrice (`archives-2047`) |
| `interface-invisible` | exhibit | Bug dans la matrice (`temoin-2019`) |
| `le-prompt` | exhibit | Bug dans la matrice (witness date) |
| `regard-webb` | exhibit | Data Detective |

A failure says why the id matters, e.g. `interface-invisible is pinned by Bug
dans la matrice`.

### 4. Non-dev content

- The non-dev team sends new or corrected content to **Hedil**.
- Hedil pastes it into **both** copies: `mockExhibits.ts` and `data.ts` (and
  `fr.ts` plus `en.ts` for labels).
- The parity test keeps them equal; a missed copy fails CI with the field
  name.
- `regard-webb` sources are not edited without Hedil (the Data Detective
  scenarios pin them).
- **Content stops at the 04:00 freeze**, like code.

### Plan B: acceptance criteria

- [ ] On `fix/data-parity`, `npm run lint`, `typecheck`, `test` and `build`
      pass.
- [ ] The NASA source is present in both copies (confirmed above, checked by
      the parity test).
- [ ] Changing one field in one copy only, for example a source URL, fails
      with a message naming the exhibit and the field. Try it locally, then
      revert.
- [ ] Breaking a link (a wrong `next`) fails a chain check on that copy.
- [ ] `docs/STATUS.md`: one line saying the copies are guarded by
      `parity.test.ts`, and that content goes to Hedil until 04:00.

### Plan B: task

- [ ] 1. Hedil, `fix/data-parity`:
  - write `parity.test.ts` (parity, chains on both copies, pinned ids);
  - prove that it fails, then revert the change used to prove it;
  - update `STATUS.md`, open the PR, and merge it once CI is green.

  (est. 15 min)

## Full migration (after the Nuit de l'Info)

The goal is unchanged:

- move the rooms, exhibits, labels and the tour algorithm into
  `packages/shared` as runtime code;
- the API and the web import that one copy, and the web keeps it bundled for
  offline use;
- delete the duplicates, so parity holds by construction;
- once it is done, the Plan B parity test is deleted.

The reviewers' corrections are marked **(v2)**.

### What blocks it (checked on `main`)

| Place | Today | Problem |
| ----- | ----- | ------- |
| `packages/shared/package.json` | `exports: { ".": { "types": "./src/index.ts" } }`, no build script | no JS entry for Node at runtime |
| `packages/shared/tsconfig.json` | `moduleResolution: Bundler`, `noEmit` | emits nothing |
| `packages/shared/src/index.ts` header, `AGENTS.md` | "types only, use `import type`" | the rule must change |
| `apps/api/package.json` | `@app/shared` in `devDependencies` | not linked by `npm ci --omit=dev` |
| `Dockerfile` runtime stage | copies only `apps/api/dist` and `apps/web/dist` | `packages/shared/dist` missing: `ERR_MODULE_NOT_FOUND` at start |
| root `build` | web, then api | shared must be built first |
| API `dev` and `demo:cache` (tsx), Vite, Vitest | resolve through `exports` | need the TS source |
| CI | never starts the built server or the image | a broken runtime stage passes CI |

Shared already uses `.js` relative imports, which are valid NodeNext output.

### Mechanism

1. **`exports`, in this order (v2)**:
   ```json
   ".": { "types": "./src/index.ts", "source": "./src/index.ts", "default": "./dist/index.js" }
   ```
   - `types` comes first, so TypeScript sees the same program as today.
   - Node and tsx with `--conditions=source` read the source.
   - Plain Node at runtime takes `default`.
2. **The package declares `"type": "module"` (v2)**. Today's
   `packages/shared/package.json` already has it; keep it, so Node loads
   `dist/*.js` as ESM.
3. **Shared build**:
   - `packages/shared/tsconfig.build.json`: extends the base;
     `module`/`moduleResolution: NodeNext`; `rootDir: src`; `outDir: dist`;
     `noEmit: false`; **`declaration: true` (v2)**; excludes `**/*.test.ts`.
   - Script: `"build": "tsc -p tsconfig.build.json"`.
   - The root `build` runs shared, then web, then api.
4. **The shared package stays pure (v2)**: data, constants, pure functions and
   types only. No `node:*` import, no `fs`, no `process`, no DOM. Add a lint
   rule, or a test that greps `packages/shared/src` (tests excluded) for
   `from 'node:`.
5. **Dev and test read the source**:
   - Vite (`apps/web/vite.config.ts`) and the root `vitest.config.ts` get
     `resolve.alias['@app/shared']` pointing at
     `packages/shared/src/index.ts`.
   - API scripts: `"dev": "tsx watch --conditions=source src/index.ts"` and
     `"demo:cache": "node --env-file-if-exists=../../.env --conditions=source --import tsx scripts/demo-cache.ts"`.
   - **(v2) Check these exact commands first** on a clean clone with no
     `packages/shared/dist`.
   - If tsx does not pass `--conditions` through, use a `predev` script that
     runs the shared build.
6. **Move `@app/shared` to the API's `dependencies`**, and commit the
   lockfile. The web keeps it as a dev dependency, because Vite bundles it.
7. **Dockerfile runtime stage**: add
   `COPY --from=build /app/packages/shared/dist packages/shared/dist`.
8. **CI (v2)**, after `npm run build`:
   - **Built API**: start `node apps/api/dist/index.js` on a spare port.
     `GET /health` answers 200. `GET /api/exhibits` contains `regard-webb`
     with the `science.nasa.gov` source.
   - **Docker**: `docker build -t musee .`, then `docker run -d -p 3999:3000
     musee`. Inside the container, check:
     - `/health` answers;
     - `/api/exhibits` returns `regard-webb` with its NASA source;
     - one museum route answers: `GET /api/tour`, plus `curl /salle/numerique`
       in text.
   - Stop the container at the end.

### Target files

- **New**, in `packages/shared/src/museum/`:
  - `content.ts`: `ROOMS` and `EXHIBITS`. **The only file non-devs edit.**
  - `labels.ts`: FR `STATUS_LABELS`, `ORIGIN_LABELS`, `ROOM_BLURBS`.
  - `museum.ts`:
    - constants: `TODAY_YEAR`, `TIMELINE_START`, `TIMELINE_END`;
    - functions: `isFutureMemory`, `getRooms`, `getRoom`, `getExhibits`,
      `getExhibit`, `getRoomExhibits`, `getTour(): Exhibit[]`,
      `getRoomSummaries`, `getEphemeral`.
  - `index.ts`.
  - `content.test.ts`.
  - `museum.test.ts`.
- **Also new**: `packages/shared/tsconfig.build.json`.
- **Changed**:
  - `packages/shared/src/index.ts`: export the museum module, and update its
    header comment.
  - `apps/api/src/data.ts`:
    - keeps `getContent()`;
    - re-exports the labels and getters from shared;
    - maps the shared tour to `TourEntry`.

    Every `../data.js` import (app, curl, enquete, museum-routes) is
    unchanged.
  - `apps/web/src/data/museum.ts`: same exported names, built on shared. Its
    importers do not change.
  - `apps/web/src/i18n/fr.ts`:
    - `status`, `origins` and `roomBlurb` point to the shared labels;
    - **(v2)**: `en.ts` is typed as `typeof fr`, so `fr`'s shape must not
      change: same keys, plain `Record<…, string>` values, not readonly
      literal types. Run `npm run typecheck -w apps/web` to prove `en.ts`
      still compiles.
  - `apps/web/src/traversee/quiz.test.ts`: import from `../data/museum`.
  - Mechanism files: the root `package.json`, `apps/api/package.json`, the
    lockfile, `Dockerfile`, `ci.yml`, `vite.config.ts` and
    `vitest.config.ts`.
  - `AGENTS.md`: shared is no longer types-only.
  - `docs/STATUS.md`.
- **New doc**: `docs/CONTENU.md`, the non-devs' guide.
- **Deleted**:
  - `apps/web/src/data/mockExhibits.ts`;
  - the data arrays and labels in `apps/api/src/data.ts`;
  - the Plan B `apps/web/src/data/parity.test.ts`.

### Validation test, `content.test.ts` (v2)

- Ids are unique and kebab-case. There are exactly 5 rooms, with the `RoomId`
  values.
- **Chain checks of Plan B**:
  - each exhibit belongs to an existing room;
  - `previous` and `next` stay in the same room and are symmetric;
  - each room's chain starts at `firstExhibit`, has no cycle, and reaches
    every exhibit of that room;
  - each exhibit appears exactly once in the tour.
- `year` is an integer from 2006 to 2046.
- `title.fr`, `title.en`, `text.fr` and `text.en` are non-empty. **No rule
  that English must differ from French (v2)**: titles can be proper nouns.
- **Real calendar dates (v2)**: each source `date` matches `YYYY-MM-DD`
  **and** is a real day. `2026-02-30` fails: parse it, then compare the parts
  back.
- `documented` exhibits have at least one source, and every source `url`
  starts with `http://` or `https://`.
- **Safe image paths (v2)**, when `image` is not `null`:
  - `src` starts with `/images/` and contains no `..` and no backslash;
  - it resolves inside `apps/web/public/images/`;
  - its extension is `.svg`, `.png`, `.jpg`, `.jpeg` or `.webp`;
  - the file exists;
  - `alt` is non-empty.
- **Pinned ids**: `numerique`, `interface-invisible`, `le-prompt`,
  `regard-webb`.

### Effects on the other features

- **Getlink service worker**:
  - The content stays in the JS bundle, which is precached as before. No
    change to `sw.ts`.
  - A content edit changes the bundle hash, which triggers the existing
    "update" prompt.
  - Run Gate A again after deploy.
- **Curl**: its files import `../data.js`, and the names and values are
  unchanged, so its tests pass with no edit.
- **Data Detective**: `regard-webb` sources are the same everywhere. The
  scenario tests pin them, so an unagreed edit fails CI.
- **Vérificateur task 8** (museum matching):
  - it reads `getExhibits()`, never a third copy;
  - one test runs the demo examples against the real content and pins their
    verdicts.
- **Bug dans la matrice** (merged in PR #11):
  - `salle-oubli` is a rendering-only sixth card and is never added to
    `ROOMS`;
  - its target ids are pinned above.

### Migration

Each commit must leave lint, typecheck, test, build and the CI Docker check
green.

1. **Plumbing, no data moved.**
   - Mechanism points 1–8.
   - Move only `TODAY_YEAR`, `TIMELINE_*` and `isFutureMemory`, which proves
     the runtime path end to end.
2. **Content in shared.**
   - Add `content.ts`, `labels.ts`, `museum.ts` and their tests.
   - Add a temporary parity test, shared vs server, that sits next to Plan B's
     test.
3. **API switch.**
   - `data.ts` becomes the thin re-export.
   - The data tests move to shared.
   - Curl, enquete and museum-routes tests pass **unchanged**.
4. **Web switch.**
   - `museum.ts` becomes the wrapper.
   - `fr.ts` uses the shared labels, and `en.ts` still compiles.
   - Update `quiz.test.ts`.
   - Delete `mockExhibits.ts` and both parity tests.
   - This task waits for Nour's Bug dans la matrice PR. That PR is merged
     (#11), so the condition is met; agree the timing with Nour anyway.
5. **Docs**: `AGENTS.md`, `docs/CONTENU.md`, `docs/STATUS.md`. Then deploy and
   run Gate A again.

### Full migration: estimate

**90–150 min (v2)**, not 45. The time goes to:

- the Docker run check in CI;
- the tsx and Vite resolution checks on a clean clone;
- the `typeof fr` constraint;
- the stronger validation test.

### Risks

1. **A production crash that unit tests cannot see** (runtime stage, or a
   dependency still listed as dev). Covered by the CI `docker run` check.
2. **Dev or test resolving to a missing `dist`.** Covered by the aliases, the
   checked tsx command, and the clean-clone check.
3. **Node-only code in shared would break the web bundle.** Covered by the
   purity rule (point 4).
4. **Content edits move the demo**: tour order, a Vérificateur verdict, a
   Data Detective count. Covered by the pinned tests.

### Open questions (for after the event)

1. Should non-devs open PRs themselves in the GitHub web editor, or keep
   sending content to Hedil?
2. Should the CI Docker job run on every push, or only on PRs to `main`? It
   adds about 2 min.
