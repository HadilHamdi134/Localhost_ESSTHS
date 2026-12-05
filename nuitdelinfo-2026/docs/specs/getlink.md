# Spec: La Traversée · Défi Getlink Eurotunnel « Mission sous la Manche »

Owner: Nour (implementation) · Houssem (deploys, runs the offline tests and
the gates) · Branch: `feat/getlink`, created from `main` **after**
`feat/museum-ui` is merged · Status: **locked (v2, 2026-12-03)**, build not
started

Two gates (see "Gates"): **Gate A at 01:00** on the deployed URL decides
whether Getlink continues; **Gate B** decides whether `feat/getlink` is
merged. There is no fake offline mode: if Gate A fails, Getlink is dropped.

## Goal

A family is crossing the Channel in the Shuttle: 35 minutes, a tunnel, a
border control, a shaky connection. "La Traversée" turns the museum into the
companion of that crossing. The museum keeps working without network, reacts
to each crossing event with a clear message, switches language at the British
control, and offers a family quiz built from the museum's exhibits.

It lives **inside** the museum, never as a separate app. Story link: the
tunnel is a passage through time, like the AI prompt that sent us to 2046.
Under the sea, our memories of the future flicker; the museum must hold them
even when the network is gone.

## Scope tonight (pre-cut)

Removed from scope now: the icon generator and PNG/maskable icons (one simple
SVG icon at most), the real 35-minute mode (only the 3-minute crossing), the
progress bar on every page (only on `/traversee`), the passing-light effect,
and the quiz types "chain" and "status". The web keeps its bundled museum data
(no switch to `/api` tonight).

## Acceptance criteria (mapped to the jury criteria)

**Quality of the offline / degraded mode**

- [ ] On the deployed https URL, the page shows « Préparation du mode hors
      ligne » and then « Prêt pour le hors-ligne » once the service worker is
      active and the critical files are cached.
- [ ] After that, with the network really cut (DevTools "Offline", and a phone
      in airplane mode): every museum route opens and reloads (`/`, `/salles`,
      every room, **every** exhibit, `/ephemere`), `/traversee` and the quiz
      work, and the banner says « Hors ligne : le musée reste ouvert ».
- [ ] With a slow connection (DevTools "Slow 3G"), the banner says
      « Connexion lente » after 2 consecutive slow probes.
- [ ] Features that need the server fail gracefully: the Vérificateur
      analysis shows a clear retry message, never spins forever; the
      registre says it needs the network.
- [ ] A new deploy shows « Une nouvelle version du musée est disponible »
      with « Recharger »; nothing reloads by itself.

**Clarity of messages · speed of comprehension**

- [ ] A network banner on every page with the exact messages below,
      announced with `aria-live`.
- [ ] Each crossing event shows a message that says what happened and what
      changed, in the current language, within 1 second, and appears in the
      event log.

**Originality and playfulness · integration with the main subject**

- [ ] "Lancer la traversée" runs the 6 events in order (remous, tunnel, pause
      en famille, contrôle britannique, retour côté français, sortie) in
      3 minutes, with a progress bar and an event log on `/traversee`.
- [ ] Ambiences: the crossing starts in a light "jour / mer" ambience; the
      tunnel switches to a clearly dark ambience with a « 🌑 Mode tunnel »
      indicator; the exit restores the museum's normal ambience.
- [ ] Remous shakes the screen; pause opens a dialog to the family quiz;
      contrôle britannique switches the whole UI to English; retour switches
      back to French.
- [ ] Texts tie each event to the museum's story (memories, time travel).

**Value of the family activity**

- [ ] A bilingual quiz (10 questions when there are at least 5 eligible
      exhibits) generated from the museum's exhibits, fully offline, with
      feedback after each answer, a final badge and the best score kept in
      `localStorage` (failure-safe).

**Demo**

- [ ] A "Démo" panel triggers each event by hand and simulates "lent" and
      "hors ligne" (labelled "simulation"), so the jury sees everything in
      3 minutes.

**Always**

- [ ] Museum routes, the Vérificateur pages (`/verifier`, `/methode`,
      `/registre`) and the SPA fallback still work; curl is unaffected.
- [ ] `prefers-reduced-motion` respected, full keyboard access, AA contrast
      in all 3 ambiences, `lang` attributes correct.
- [ ] `npm run lint`, `typecheck`, `test`, `build` pass.

## Offline strategy

### Tooling

`vite-plugin-pwa` (v2.0.0; its peer range includes Vite 7, we use 7.3) with
Workbox, configured in `apps/web/vite.config.ts`. It generates `sw.js` and
`manifest.webmanifest` into `apps/web/dist`, which Express already serves as
static files, so `/sw.js` is served from the root and its scope covers the
whole site. Nothing changes in `apps/api`. Registration uses
`virtual:pwa-register/react` (`useRegisterSW`), which gives `offlineReady`,
`needRefresh` and `updateServiceWorker`.

### Museum data tonight

The web keeps the **bundled** data (`mockExhibits.ts` read through
`museum.ts`). It is part of the JS bundle, so it is precached and every
exhibit is available offline, visited or not. **Do not switch the web to
`/api` tonight.**

Future rule (after the event): when the web reads the API, it fetches the
**full** lists at boot (`GET /api/exhibits`, `/api/rooms`, `/api/tour`), keeps
them in memory, and falls back to the bundled data if a fetch fails. It never
fetches one exhibit at a time, so offline never depends on what was visited.

### Precache (checked against a real build of `feat/museum-ui`)

A build of `feat/museum-ui` (`70788a1`) produces: 1 `index.html`, 1 JS
(286 kB), 1 CSS (27 kB), 2 SVG in `images/`, and fonts as 29 `.woff2`
(≈ 400 kB) **plus** 29 `.woff` (≈ 530 kB). No jpg, png, webp or ico today.

- `globPatterns: ['**/*.{js,css,html,svg,woff2,ico,png,jpg,jpeg,webp,webmanifest}']`
  (the image types are there for content Nour may add; they cost nothing
  when absent).
- **Do not precache `.woff`**: modern browsers use the `.woff2` files; the
  `.woff` ones would add 530 kB for nothing.
- Add one SVG icon (`public/icon.svg`, the museum mark) used as the favicon
  and the manifest icon, so no `/favicon.ico` 404 appears in the console.
- After the build, read the precache list in `dist/sw.js` and check that
  every file referenced by `index.html` and the CSS is in it.

### Runtime cache and network-only

| Requests | Strategy |
| -------- | -------- |
| `GET /api/exhibits*`, `GET /api/rooms`, `GET /api/tour` | `StaleWhileRevalidate`, cache name `musee-api-v1`, expiration max 100 entries / 7 days (used once the web reads the API) |
| `/api/registre`, `/api/verifier*`, `/api/enquete*`, `/api/logs`, `/health` | **Network only, never cached** |
| Every `POST` and `DELETE` | Network only (Workbox never caches them) |
| Navigations | `navigateFallback: '/index.html'`, `navigateFallbackDenylist: [/^\/api\//, /^\/health$/]` |

A cached registre would break the curl → browser interaction (the browser
would show an old list) and keep personal excerpts on visitors' devices.

### Curl is never affected

A service worker only runs inside a browser that has registered it. `curl`
never registers or runs one, so the terminal routes always reach Express and
get their plain text. Browsers get HTML for those paths from the precache or
the network, as today.

### Updates

- `registerType: 'prompt'`, no unconditional `skipWaiting`;
  `cleanupOutdatedCaches: true`.
- When a new version is waiting (`needRefresh`), a toast says « Une nouvelle
  version du musée est disponible » / "A new version of the museum is
  available" with « Recharger » / "Reload", which calls
  `updateServiceWorker(true)`.
- A fresh visit (no worker yet) always gets the current build. Precache
  entries are revisioned by hash, so HTML and assets come from the same
  build.
- Never deploy during the jury demo.

### Offline readiness

A small indicator in the banner area:

| State | FR | EN |
| ----- | -- | -- |
| registering / caching | « Préparation du mode hors ligne… » | "Preparing offline mode…" |
| `offlineReady` (worker active, precache complete) | « Prêt pour le hors-ligne » | "Ready for offline" |
| not supported (no service worker) | « Mode hors ligne indisponible sur ce navigateur » | "Offline mode is not available in this browser" |

It tells the jury when they can cut the network.

### Manifest

`name: "Le Musée des Mémoires du Futur"`, `short_name: "Mémoires du Futur"`,
`lang: "fr"`, `start_url: "/"`, `display: "standalone"`,
`background_color: "#10100f"`, `theme_color: "#10100f"`, one icon
`/icon.svg` (`sizes: "any"`, `type: "image/svg+xml"`). Installability is not a
goal.

### How to test for real

`vite preview` has no API, so test with the real server:

1. `npm run build && npm start`, open `http://localhost:3000` in Chrome (a
   service worker is allowed on localhost without https).
2. Wait for « Prêt pour le hors-ligne ». DevTools → Application → Service
   workers: `sw.js` "activated and running"; Cache storage: the precache.
3. DevTools → Network → "Offline". Open and reload `/`, `/salles`, every room,
   several exhibits never visited before, `/ephemere`, `/traversee`, the
   quiz. Console: no failed asset.
4. "Slow 3G": banner « Connexion lente » after 2 probes.
5. Back online, deploy a change, reload: the « nouvelle version » toast.
6. Repeat on the deployed https URL, then on a phone in airplane mode.
7. Between runs: Application → Service workers → Unregister, and Clear site
   data.

## Network banner

`useNetworkStatus()` returns `'online' | 'slow' | 'offline'` and a `simulated`
flag.

- Probe: `GET /health` with `cache: 'no-store'` and an **8 s** timeout.
  - answer in ≤ 1.2 s → online; answer in > 1.2 s → slow; failure or
    timeout → offline.
- **Hysteresis**: the state changes only after **2 consecutive identical**
  results. When a result differs from the current state, the next probe runs
  after 3 s to confirm.
- Probes run on load, every 15 s, on `online` / `offline` events, and on
  `visibilitychange` (when the page becomes visible).
- `navigator.onLine === false` triggers a probe at once (it is a hint, not
  the truth).
- The demo panel can force `slow` or `offline`; the banner then adds
  « (simulation) ».

The banner is a slim bar under the header on every page (inside `Layout`),
with an icon **and** text, `role="status"` / `aria-live="polite"`. When
online it collapses to a small pill and expands when the state changes.

| State | FR | EN |
| ----- | -- | -- |
| online | « Connecté · Le serveur est accessible » | "Online · The server is reachable" |
| slow | « Connexion lente » | "Slow connection" |
| offline | « Hors ligne : le musée reste ouvert » | "Offline: the museum stays open" |
| simulated | adds « (simulation) » | adds "(simulation)" |

### Server features offline

- **Vérificateur POST** (Houssem's page, `apps/web/src/verificateur/`): a real
  `fetch` is always attempted (never refused because `navigator.onLine` is
  false), with a 10 s timeout. On failure: « La vérification a besoin du
  réseau. Réessayez quand la connexion revient. » + « Réessayer », and the
  loading state is cleared. This is a small change in Houssem's file, done by
  Houssem (Phase 1).
- **Registre page**: on failure, « Le registre a besoin du réseau. » (no cached
  copy).

## Ambiences

`data-ambiance` on `<html>`: `musee` (default), `jour` (crossing before the
tunnel), `tunnel`.

| Ambience | When | Look |
| -------- | ---- | ---- |
| `musee` | Default; after sortie; after stop/reset | Today's museum (dark marble, gold) |
| `jour` | From « Lancer la traversée » until the tunnel event | Light "daylight / sea": background `#f4efe6`, surface `#ffffff`, text `#1d1b18`, muted `#4d463d`, links/accent sea blue `#0b5c78`, borders `#c9bba3`; status badges darkened (documented `#1e6b3a`, projected `#0b5c78`, fictional `#6d3a8a`, unverified `#8a4a12`); fading future exhibits keep their opacity effect |
| `tunnel` | From the tunnel event until sortie | Clearly dark: background `#050505`, surfaces `#121110`, borders `#3a3226`, text `#efe8d8`, gold `#e8c486`; halos and glows hidden; a fixed radial **vignette** overlay (`pointer-events: none`, layered behind the content column so it never darkens body text); a 3 px amber "tunnel lamp" strip at the top of the viewport; a « 🌑 Mode tunnel » / "🌑 Tunnel mode" indicator next to the banner |

Every pair of text and background colours above is checked to WCAG AA
(4.5:1 for body text) with a contrast checker before Gate B. The colours are a
starting point; Nour may adjust them as long as they stay AA.

## Event engine

### State

```
TraverseeState = {
  status: 'idle' | 'running' | 'finished';
  startedAt: number | null;      // Date.now() at start (wall clock)
  fired: { id: EventId; at: number }[];   // ids + timestamps only
  ambience: 'musee' | 'jour' | 'tunnel';
  lang: 'fr' | 'en';             // pushed to the LanguageProvider
  shakingUntil: number | null;
  pauseOpen: boolean;
}
```

A pure reducer `traverseeReducer(state, action)` with `start(now)`,
`tick(now)`, `trigger(eventId, now)` (demo panel), `closePause()`, `stop()`,
`reset()`.

- `tick` fires, in order, every event whose time has passed and is not yet in
  `fired`, so a reload or a sleeping tab catches up. The provider dispatches
  `tick` every second and on `visibilitychange`.
- `stop()` and `reset()` restore French, the `musee` ambience and remove every
  effect (shake, pause dialog, tunnel indicator).
- The log renders `fired` in the **current** language from the message
  tables below (no stored text).
- Resume after reload (optional): the state is saved to `sessionStorage` in a
  try/catch, with an in-memory fallback when storage fails.

### Timeline (3-minute crossing)

| Event | At | Effect | Until |
| ----- | -- | ------ | ----- |
| départ | 0 s | Ambience `jour`, log | — |
| 🌊 remous | 21 s | Screen shakes (0.6 s × 3) | 2 s |
| 🌑 tunnel | 41 s | Ambience `tunnel` + indicator | sortie |
| 🎲 pause en famille | 72 s | Dialog with a button to the quiz | closed by the user |
| 🇬🇧 contrôle britannique | 113 s | UI in English | retour |
| 🇫🇷 retour côté français | 154 s | UI back in French | — |
| sortie | 180 s | Ambience `musee`, summary, status `finished` | — |

These are the 35 real minutes scaled to 180 s (4, 8, 14, 22, 30 and 35 min).

### Messages (toast + log)

| Event | FR | EN |
| ----- | -- | -- |
| départ | « La traversée commence : 35 minutes sous la Manche… et vingt ans de souvenirs. » | "The crossing begins: 35 minutes under the Channel… and twenty years of memories." |
| remous | « 🌊 Remous ! Accrochez-vous : les souvenirs tanguent. » | "🌊 Rough water! Hold on: the memories are rocking." |
| tunnel | « 🌑 Entrée dans le tunnel. Les lumières baissent. Si le réseau disparaît, le musée continue. » | "🌑 Into the tunnel. The lights go down. If the network goes, the museum keeps going." |
| pause | « 🎲 Pause en famille ! Combien de souvenirs du futur avez-vous retenus ? » + « Jouer au quiz » | "🎲 Family break! How many memories of the future do you remember?" + "Play the quiz" |
| contrôle britannique | « 🇬🇧 British border control. Le musée passe en anglais. » | "🇬🇧 British border control. The museum now speaks English." |
| retour | « 🇫🇷 Retour côté français. Le musée reparle français. » | "🇫🇷 Back on the French side. The museum speaks French again." |
| sortie | « Sortie du tunnel. Vous revenez en 2026 : à vous de construire la suite. » | "Out of the tunnel. You are back in 2026: the rest is yours to build." |

The emoji are decoration: every message also names the event in words.

### Effects

- **Shake**: CSS animation on `<main>` (translate ±6 px, 0.6 s, 3 times).
  Under `prefers-reduced-motion: reduce`: no movement; a 2 px outline pulses
  twice and the message still says « Remous ».
- **Language**: the reducer's `lang` is pushed to the `LanguageProvider`.
- **Pause**: a `<dialog>` with the message and one link-button to
  `/traversee/quiz`. The quiz is never duplicated inside the dialog.

The provider lives in `Layout`, so effects apply on every museum page and
survive navigation.

## Pages and routes (apps/web)

| Route | Content |
| ----- | ------- |
| `/traversee` | Intro, « Lancer la traversée » (3 min), progress bar, event log, link to the quiz, demo panel (collapsed) |
| `/traversee/quiz` | The family quiz |

Plus « La Traversée » in the main navigation and a short banner on the home
page. Browsers reach these routes through the SPA fallback (already on
`main`). `curl` gets the curl text 404 for these paths, which is fine: La
Traversée is a browser experience.

## i18n (English scope)

- **Everything in the interface switches**: navigation, headings, buttons,
  messages, the banner, the readiness indicator, the crossing, the quiz, and
  the Vérificateur page chrome (labels, buttons, headings).
- **Stays in its original language**, marked with a `lang` attribute
  (`lang="fr"` or `lang="en"`): text pasted by users, quotations, witness
  transcripts, source titles, and the Vérificateur's analysed text and rule
  reasons (the rules read French).
- Exhibits: `exhibit.title[lang]`, `exhibit.text[lang]`.
- `apps/web/src/i18n/en.ts` with exactly the same keys as `fr.ts`
  (`type Messages = typeof fr; export const en: Messages = …`); `formatDate`
  uses `en-GB`.
- `LanguageProvider` (required) + `useT()` + `useLang()`; it sets
  `<html lang>`. Every component that imports `fr` directly switches to
  `useT()`. Default French; the choice can be kept in `localStorage`
  (try/catch).
- The Vérificateur chrome: Houssem first moves `apps/web/src/verificateur/
  strings.ts` into `fr.ts` (already planned after the museum merge); Nour then
  adds the English keys.
- The FR / EN toggle in the header is **optional** (cuttable); the events
  switch the language anyway.
- English strings are drafted by Nour's agent and **reviewed by the non-dev
  teammates** (wording, tone, family-friendliness).

## Family quiz

- **Generator**: `generateQuiz(exhibits, rooms, lang, seed): Question[]`, a
  pure function. Three question types tonight:
  1. **Year**: « En quelle année situe-t-on « {titre} » ? » → the right year +
     3 distinct other years taken from other exhibits (if there are not
     enough, ±4 / ±8 years, never a duplicate).
  2. **Room**: « Dans quelle salle se trouve « {titre} » ? » → the right room
     + 3 other rooms (fewer choices if the museum has fewer rooms).
  3. **Past or future**: « « {titre} » : déjà arrivé ou souvenir du futur ? »
     → « Jusqu'à 2026 : déjà arrivé » / « Après 2026 : souvenir du futur ».
- **Eligible exhibit**: has a title in the current language, a year and a room.
- **Size rule**: with at least 5 eligible exhibits, exactly 10 questions,
  each exhibit used at most twice. With fewer, a shorter quiz of 2 × (number
  of eligible exhibits) questions. With none, the quiz page says the museum
  is empty.
- Build every candidate question, shuffle with a seeded generator, then pick
  under the size rule. Choices are shuffled; exactly one is correct.
- **Play**: one question at a time, big buttons, immediate feedback « Bravo ! »
  / « Presque : c'était {réponse}. », one sentence from the exhibit text, then
  « Question suivante ». No timer. The quiz follows the current language;
  if the language switches mid-quiz, the current question re-renders in the
  new language. Leaving the quiz does not reset the crossing.
- **Badge** (scaled to the quiz length):
  - under 50 %: « Apprenti·e du temps » / "Time apprentice"
  - 50–79 %: « Gardien·ne des souvenirs » / "Keeper of memories"
  - 80 % and more: « Mémoire du futur » / "Memory of the future"
- Best score in `localStorage` key `traversee.bestScore` (try/catch; private
  mode shows no best score). « Rejouer » uses a new seed.
- Fully offline (bundled data).
- Question wording is drafted by Nour's agent and **reviewed by the non-dev
  teammates**.

## Demo panel

On `/traversee`, a `<details>` « Panneau démo (jury) » with:

- one button per event (remous, tunnel, pause, contrôle britannique, retour,
  sortie), each calls `trigger(eventId)`;
- « Simuler : connexion lente », « Simuler : hors ligne », « Réseau réel »
  (simulation only changes the banner and adds "(simulation)"; the panel says
  « Pour tester le vrai mode hors ligne : mode avion ou DevTools → Offline »);
- « Réinitialiser la traversée ».

## Accessibility

- `prefers-reduced-motion`: no shake (outline pulse instead), no animated
  vignette.
- Keyboard: every control is a real button or link; the pause dialog moves
  focus inside, returns it on close, and closes with `Escape`.
- Toasts and banner: `role="status"`, polite; they never steal focus.
- AA contrast in `musee`, `jour` and `tunnel`; nothing flashes more than
  3 times per second.
- `<html lang>` follows the language; untranslated content has its own `lang`.

## Tests (Vitest, pure logic, `apps/web/src/traversee/*.test.ts`)

1. **Schedule**: 6 events in order, sortie at 180 s.
2. **Reducer**: `tick` fires events in order exactly once; a long gap (reload,
   sleeping tab) catches up; `trigger` fires one event; `stop` and `reset`
   restore French, `musee` and no effects; the log keeps ids + timestamps
   only.
3. **Network classifier and hysteresis**: 1,200 ms online, 1,201 ms slow,
   failure or 8 s timeout offline; one differing result does not change the
   state, two do; simulation overrides.
4. **Quiz**: with the current data, 10 questions, each exhibit at most twice;
   with 3 eligible exhibits, 6 questions; with 0, none; each question has
   unique choices and exactly one correct answer; deterministic for a seed;
   renders in both languages.
5. **i18n parity**: `en` has every key of `fr` and nothing else (runtime deep
   key check on top of the type).
6. **Storage**: best score and the optional session resume survive a
   throwing `localStorage` / `sessionStorage`.

## Manual test script (for the non-dev teammates)

Use Chrome on a laptop, on the deployed URL Houssem gives you. Tick each line.

1. Open the site. Wait for « Prêt pour le hors-ligne ».
2. Open « La Traversée », press « Lancer la traversée ». The page turns
   light (« jour »). The log shows « La traversée commence ».
3. At about 20 s: the screen shakes and « Remous » appears.
4. At about 40 s: the page turns dark, « 🌑 Mode tunnel » appears, there is an
   amber line at the top. All text is still easy to read.
5. Now cut the network (DevTools → Network → Offline, or airplane mode on a
   phone). The banner says « Hors ligne : le musée reste ouvert » within
   about 20 s.
6. Still offline: open « Plan du musée », a room, an exhibit you have never
   opened, then come back to « La Traversée ». Everything opens.
7. At about 70 s: the « Pause en famille » dialog appears. Press « Jouer au
   quiz ». Answer the questions. Check the wording: is every question clear
   for a child of 10? Note anything odd.
8. At about 110 s: the whole interface is in English, including the quiz.
   Check the English: note any mistake or anything still in French that
   should not be.
9. At about 150 s: back in French.
10. At 3 minutes: « Sortie du tunnel », the museum's usual look returns.
11. Turn the network back on. The banner says « Connecté » within about 30 s.
12. Open the « Panneau démo », try every button once.
13. With the keyboard only (Tab, Enter, Escape), start a crossing and answer
    one quiz question.

Report each problem with the step number and a screenshot.

## Gates

**Gate A · 01:00 · on the deployed URL** (Houssem runs it). All must pass:

- the service worker is installed and active; « Prêt pour le hors-ligne »
  shows;
- offline, the app shell and every existing museum route open and reload;
- museum data available offline (an exhibit never visited opens);
- the banner and offline detection work (real network cut);
- the Vérificateur fails gracefully offline (retry message, no spinner);
- no missing asset in the console.

If Gate A fails, Getlink is dropped and `feat/getlink` is not merged.

**Gate B · before merging `feat/getlink`** (Houssem runs it, with the manual
script):

- `/traversee` and the quiz work offline;
- all 6 events work, from the timeline and from the demo panel;
- the language switches and comes back;
- a 3-minute crossing completes with the network cut halfway.

## Roles

- **Nour** implements, with a small commit after each working feature.
- **Houssem** deploys previews, runs the real offline tests and Gates A and B,
  and makes the Vérificateur page changes (offline POST handling, moving its
  strings into `fr.ts`).
- **Non-dev teammates** review the English strings and the quiz wording, and
  run the manual test script.
- Nour does **not** own curl (Hedil does) and does not switch the web to the
  API tonight.

## Tasks (ordered by phase)

**Phase 1 · offline foundation (Gate A)**

1. **PWA foundation** (Nour, 45 min): `vite-plugin-pwa`, Workbox config
   (precache patterns, runtime cache, network-only rules, navigation
   fallback), manifest + `icon.svg`, `prompt` updates with the « nouvelle
   version » toast, readiness indicator. *Done when* the "How to test for
   real" steps 1–3 pass on localhost and the precache list in `dist/sw.js`
   covers every asset.
2. **Network banner** (Nour, 30 min): `useNetworkStatus` with hysteresis and
   `visibilitychange`, banner in `Layout`. *Done when* test 3 passes and the
   3 states show for real (Offline, Slow 3G).
3. **Vérificateur offline handling** (Houssem, 15 min, his file). *Done when*
   an offline submit shows the retry message and clears the loading state.
4. **Gate A** (Houssem, 15 min) on the deployed URL at 01:00.

**Phase 2 · crossing and language**

5. **LanguageProvider and English** (Nour, 70 min): `en.ts`, provider,
   `useT` in every component, exhibit content by language, `lang` attributes,
   Vérificateur chrome (after Houssem's strings move). Non-devs review the
   English. *Done when* test 5 passes and every page reads correctly in
   English.
6. **Event engine and `/traversee`** (Nour, 50 min): reducer, provider in
   `Layout`, `jour` and `tunnel` ambiences with the vignette, lamp strip and
   indicator, shake, pause dialog, toasts, progress bar and log. *Done when*
   tests 1–2 pass and a 3-minute run shows all 6 events.

**Phase 3 · quiz**

7. **Family quiz** (Nour, 30 min): `generateQuiz` (3 types), quiz page,
   badge, best score. Non-devs review the wording. *Done when* tests 4 and 6
   pass and a full game works offline.

**Phase 4 · demo, accessibility, Gate B**

8. **Demo panel, accessibility, Gate B** (Nour 30 min + Houssem 20 min):
   demo panel, reduced motion, dialog focus, AA checks in the 3 ambiences,
   then Gate B with the manual script on the deployed URL. *Done when* Gate B
   passes; Nour opens the PR, Houssem merges.

**Estimate**: Nour ≈ 4 h 15 (45 + 30 + 70 + 50 + 30 + 30); Houssem ≈ 50 min.
This is about twice the 2 h budget. To pass Gate A at 01:00, Phase 1 must
start by about 23:30. Phase 2 and later fit only with the cut list below, or
with more time after 01:00.

## Cut list (cut in this order, after the pre-cut above)

1. The FR / EN toggle in the header (events still switch the language).
2. The `sessionStorage` resume after a reload.
3. English for the Vérificateur page chrome (it stays French with its `lang`).
4. The `jour` ambience: the crossing starts in the `musee` ambience; the
   tunnel stays clearly dark with the vignette, lamp strip and indicator.
5. The toasts: events show only in the log and the tunnel indicator, with an
   `aria-live` region.
6. Quiz type "room" (keep year and past/future).

With all of these cut, Nour's estimate is about 3 h 20.

Never cut: Gate A items, the network banner with hysteresis, the
LanguageProvider with the English museum interface, the 6 events with their
effects and messages, the offline quiz, the demo panel, reduced motion.

## Risks

- **Time**: about 4 h of Nour's work against a 2 h budget. If Phase 1 slips
  past 01:00, Getlink is dropped.
- **i18n touches many of Nour's files** (every component that imports `fr`);
  it is the largest task.
- **Stale service worker during the demo**: never deploy during the demo; use
  a fresh browser profile for the jury run; the « Recharger » toast handles
  normal updates.
- **Future API switch**: if the web ever fetches exhibits one by one, offline
  breaks for unvisited pages; the "future rule" above prevents it.
- **Vignette over text**: it must stay behind the content column, or body
  text loses contrast.
- **Hedil's prototype "Compagnon Shuttle"** (`app.js`, `sw.js`, `style.css`)
  is not on Houssem's machine. When Nour gets it, port only the event engine
  (timings, messages), the network-probe logic and the demo panel ideas; do
  not port her hand-written `sw.js` (Workbox replaces it), nor the tickets,
  checklist and notes features.
