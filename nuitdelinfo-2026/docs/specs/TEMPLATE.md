# Spec: <feature name>

Owner: <name> · Branch: `feature/<name>` · Status: draft | in progress | done

## Goal

One or two sentences: what problem this solves and for whom.

## Acceptance criteria

- [ ] Observable, testable statement 1
- [ ] Observable, testable statement 2
- [ ] Tests cover the new logic; `npm run lint`, `typecheck`, `test`, `build` pass

## Tasks (30-60 min each)

- [ ] 1. <task> (est. 30 min)
- [ ] 2. <task> (est. 45 min)
- [ ] 3. <task> (est. 60 min)

## API contracts

Update `packages/shared` types first.

```
METHOD /api/<path>
Request:  <shared type or none>
Response: <shared type>  (status codes: 200, 4xx)
```

## Integration point

Where this plugs into the main app (file and function, e.g. a route registered
in `apps/api/src/app.ts`, a component mounted in `apps/web/src/App.tsx`), and
which data it adds to the single data source.
