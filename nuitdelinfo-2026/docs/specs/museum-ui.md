# Spec: Museum UI

Owner: Nour · Branch: `feat/museum-ui` · Status: in progress

## Goal

Build the front end of « Le Musée des Mémoires du Futur » (see
`docs/CONCEPT.md`): visitors follow "fils du temps" (chains of linked
exhibits from 2006 to 2046) through rooms, exhibit pages and a guided tour,
on phone and desktop, keyboard included. Data is a temporary mock behind a
helper layer so the real API can replace it later.

## Acceptance criteria

- [ ] A visitor can go Accueil → Plan → Salle (timeline) → Œuvre → « Où ça
      mène → » along the whole chain and complete the guided tour, on desktop
      and phone, keyboard only too.
- [ ] Every URL (`/`, `/salles`, `/salle/:room`, `/expo/:id`, `/ephemere`)
      works after a refresh (BrowserRouter, no hash URLs). If it does not in
      production, it is logged as a blocker in `docs/STATUS.md` (server is
      owned by Houssem; `apps/api` is not touched).
- [ ] Accueil: 3-sentence story, « Commencer la visite » button, the line
      « Vos souvenirs du futur s'effacent. Le temps presse. », the museum map
      and an « Exposition éphémère » banner.
- [ ] Plan (`/salles`): 5 rooms (Santé, Climat, Espace, Numérique, Société),
      each card shows name, period and exhibit count.
- [ ] Salle: horizontal timeline 2006 → 2046 with a vertical « 2026,
      aujourd'hui » marker; exhibits after 2026 are faded (opacity + soft
      blur on the image, disabled under `prefers-reduced-motion` / never
      hiding content); vertical on phones.
- [ ] Œuvre: title, year, text, image with alt (or styled placeholder),
      status badge (text + color), « Origine » tag, sources (label, link,
      date), audio + transcript when a witness exists (transcript only if
      audio is null), « ← D'où ça vient » / « Où ça mène → », and « Étape n /
      N de la visite ».
- [ ] Visite guidée: starts at the first exhibit of the first room, follows
      `next` through every room, shows a progress bar, offers « Salle
      suivante » at the end of a room.
- [ ] Exposition éphémère (`/ephemere`): « Les hasards heureux » lists every
      exhibit with origin `hasard-heureux`, clearly marked temporary.
- [ ] 404 page for unknown rooms and exhibits.
- [ ] Status badges: Documenté / Projeté / Fiction / Non vérifié; origin tags:
      savant un peu fou / concours Lépine / collectif passionné / équipe
      engagée / hasard heureux.
- [ ] Data honesty: documented exhibits cite real URLs (else `unverified`);
      future exhibits are `projected` or `fictional` with no fake URLs; no
      invented audio; no hotlinked images.
- [ ] Accessibility: semantic landmarks, ordered headings, visible focus,
      WCAG AA contrast, alt text, `prefers-reduced-motion` respected.
- [ ] All UI text lives in `apps/web/src/i18n/fr.ts`.
- [ ] UI reads data only through `getRooms()`, `getRoom(id)`,
      `getExhibit(id)` and `getTour()` in `apps/web/src/data/museum.ts`.
- [ ] Tests cover chain consistency (next/previous mirror), tour order covers
      every room, ephemeral filter; `npm run lint`, `typecheck`, `test`,
      `build` pass.

## Tasks (30-60 min each)

- [ ] 1. Docs + shared types (30 min)
- [ ] 2. Data layer (`mockExhibits.ts`, `museum.ts`) + tests (45 min)
- [ ] 3. Router, layout, i18n, global styles (45 min)
- [ ] 4. Home, map, room timeline pages (60 min)
- [ ] 5. Exhibit page, guided tour, ephemeral, 404 (60 min)
- [ ] 6. Accessibility and responsive pass (30 min)

## API contracts

None for now (mock data in `apps/web/src/data`). Types `RoomId`, `Status`,
`Origin`, `Exhibit`, `Room` are added to `packages/shared`. A future
`GET /api/rooms` and `GET /api/exhibits/:id` will replace the mock behind
`museum.ts`.

## Integration point

`apps/web/src/main.tsx` mounts a `BrowserRouter`; `apps/web/src/App.tsx`
defines the routes. Data enters only through `apps/web/src/data/museum.ts`.
Production deep links depend on the SPA fallback on `main` (owned by
Houssem).
