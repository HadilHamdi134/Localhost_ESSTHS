# features/

Each hackathon challenge becomes a **module in this folder** and plugs into the
main app. One folder per challenge, for example `features/<challenge-name>/`.

A module should:

- keep its own code, tests and a short `README.md` (what it does, how it plugs in);
- add its data to the single data source in `apps/api` (no duplicated content,
  so the web app and the plain-text view stay in sync);
- use and extend the shared types in `packages/shared` before changing any API
  contract;
- be wired into the main app at one clearly named integration point, written in
  its spec (`docs/specs/`), such as a route registered through `createApp` in
  `apps/api/src/app.ts` or a component mounted in `apps/web/src/App.tsx`.

This folder is intentionally empty at the start.
