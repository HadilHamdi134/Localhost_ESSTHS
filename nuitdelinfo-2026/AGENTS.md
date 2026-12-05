# AGENTS.md

Starter skeleton for the Nuit de l'Info 2026 hackathon. Generic on purpose: no
auth, no database, no product features until the subject is known.

## Stack

Node.js >= 22 + TypeScript (strict), npm workspaces, Express 5 API, React 19 +
Vite frontend, Vitest (coverage with v8), ESLint 9 (flat config).

## Structure

- `apps/api`: Express server. In production it also serves the built frontend:
  ONE Node service, ONE URL.
  - `src/data.ts`: the single source of truth for content.
  - `src/render-text.ts`: plain-text renderer (80 columns), reads the same data.
  - `src/curl/`: the terminal version of the site (`curl-moi ça`): ANSI kit,
    text screens, negotiation (`wantsText`), `PUBLIC_URL` check.
  - `src/logger.ts`: request logger, in-memory error store, central error handler.
  - `src/app.ts`: `createApp()`: content negotiation on `/`, `/api/content`,
    `/api/logs`.
- `apps/web`: React + Vite app (fetches `/api/content`).
- `packages/shared`: shared types (`@app/shared`), types only, use `import type`.
- `features/`: one module per hackathon challenge, plugged into the main app.
- `docs/specs/`: one spec per feature, from `TEMPLATE.md`.

## Commands (from the repo root)

- `npm install`: install everything.
- `npm run dev`: API on :3000 and Vite on :5173 (proxies `/api`).
- `npm run build`: build web, then API.
- `npm start`: run the built server (serves web + API on `PORT`, default 3000).
- `npm test`: Vitest with coverage report (`coverage/`).
- `npm run lint` / `npm run typecheck`.

## Behaviour to preserve

- `GET /`: `Accept: text/html` gets the React app; anything else (curl) gets
  `text/plain; charset=utf-8`, wrapped at 80 columns, rendered from the same data.
- Errors go through the central handler and appear at `GET /api/logs`.

## Conventions

- Before any UI, copy, naming or feature decision, read `docs/CONCEPT.md` and
  stay consistent with it. If a spec or request conflicts with the concept,
  stop and ask the human instead of choosing.
- While `docs/CONCEPT.md` still contains `<placeholder>` text, treat the
  concept as unset. Do not make UI, copy or naming decisions on your own; only
  do work the human explicitly specifies.
- Small commits; keep `main` green (lint, typecheck, test, build must pass).
- One branch per feature (`feat/<name>`), merged via PR.
- Update the shared types in `packages/shared` BEFORE changing API contracts.
- Write tests for new logic. Do not duplicate content: add it to the data module.
- No secrets in git: use `.env` (ignored) and keep `.env.example` current.

## Git policy

The agent owns git and GitHub for this repo (GitHub user H-oussem, repo
`nuitdelinfo-2026`): commit, push, branch, open PRs and merge without asking,
then report briefly.

- Commit small and often (every meaningful working step), with clear messages.
- Work on a branch per feature (`feat/<name>`). Push branches freely.
- Merge to `main` only when lint, typecheck, tests and build all pass locally.
  Then push, watch CI, and fix it immediately if it goes red. Never leave
  `main` red.
- Prefer a PR merged with rebase or squash. Always pull/rebase before pushing,
  because teammates also push.
- Never force-push, never rewrite pushed history, never delete `main`, never
  commit secrets or `.env`.
- If a merge conflict touches code you did not write, stop and ask the user
  instead of guessing.

## Team collaboration

Two developers (Houssem and his teammate), each with their own AI agent
(Claude Code and GitHub Copilot). Both agents read this file.

1. **One owner per feature.** Each feature has a spec in
   `docs/specs/<name>.md` and a branch `feat/<name>`. The owner is named in
   `docs/STATUS.md`. Only the owner (and their agent) edits that feature's
   files without asking.
2. **Helping on someone else's feature:** work on a sub-branch
   (`feat/<name>-<helper>`) off the owner's branch, or take clearly separate
   files agreed in `docs/STATUS.md`. Never edit the same file as another person
   at the same time. Pull and rebase before every push.
3. **Shared files** (`packages/shared` types, API routes index, data module,
   `AGENTS.md`, CI config) are changed in small, separate commits and PRs,
   merged quickly, and announced in `docs/STATUS.md`. Change the shared
   contract first, then the code that uses it.
4. **Before starting work:** read `AGENTS.md`, the feature's spec and
   `docs/STATUS.md`. **After finishing:** update `docs/STATUS.md` (owner,
   branch, status, next step, blockers).
5. **Definition of done:** every spec has acceptance criteria. A feature is
   done only when tests pass, it works on the deployed URL, and `STATUS.md`
   says done.
6. **Keep `main` deployable at all times.** The Git policy above applies.
7. **When unsure** whether a change collides with another feature, stop and
   ask the human.
