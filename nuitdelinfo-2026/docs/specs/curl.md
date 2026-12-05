# Spec: curl-moi ça · le musée dans un terminal

Owner: Houssem · Branch: `feat/curl`, created from `main` **after** the
Vérificateur MVP and the in-memory registre are merged · Status: locked (v2,
2026-12-03), build not started

## Hard dependency: the registre (Level 3, 6 pts)

Level 3 depends on these Vérificateur items. They are **never cut**:

- `MemoryClaimStore`
- `POST /verifier` (curl) storing a pending claim
- `GET /registre` as text
- `GET /api/registre`
- a minimal browser `/registre` page

Postgres stays optional. The demo runs on a single instance, so the in-memory
store is enough.

## Goal

The jury never opens a browser. `curl -sL --max-time 10 https://{site}` must
give a real visit of "Le Musée des Mémoires du Futur": the story, the rooms,
the timelines with fading memories of the future, each exhibit, the guided
tour, and one action that changes state (Le Vérificateur) whose effect shows up
in the terminal and in the browser. Same application, same URL, same data as
the web site: only the rendering changes.

`{site}` in this file means the production base URL (`PUBLIC_URL`). It is never
written as `<site>` in the product, because angle brackets look like an HTML
tag.

## Acceptance criteria (mapped to the challenge levels)

**Level 1 · Accueil (eliminatory)**

- [ ] `curl -sL --max-time 10 https://{site}` returns `text/plain;
      charset=utf-8` with the app name, its purpose in exactly 3 lines, the
      national-subject line, and at most 5 commands (the full list is on
      `/aide`), copy-pasteable with the real URL.
- [ ] No HTML tag in the body (regex test), no line over 80 columns
      (`string-width`), except the allowed exceptions below.
- [ ] A browser at the same URL still gets the React app.

**Level 2 · Parcours (6 pts)**

- [ ] At least 3 screens reachable by path, each with real content:
      `/salles`, `/salle/:room`, `/expo/:id`, plus `/visite` and `/aide`.
- [ ] Every screen ends with a "Commandes" footer of next steps; every
      command, run **exactly as printed**, works (tested).
- [ ] `/expo/:id` shows "← D'où ça vient" and "Où ça mène →" as commands, so
      the whole chain and the whole tour can be followed in the terminal.
- [ ] Unknown paths, rooms and exhibits give a text 404 (status 404) with
      the commands.

**Level 3 · Interaction (6 pts)**

- [ ] `curl -s -d "texte=Le premier iPhone sort en 2007." https://{site}/verifier`
      runs Le Vérificateur and stores a pending claim (rules only, no AI).
- [ ] That claim then appears on `curl -s https://{site}/registre` **and**
      on `https://{site}/registre` in a browser (tested through
      `/api/registre`).

**Level 4 · Panache (6 pts)**

- [ ] One consistent ANSI palette, box-drawing frames and tables, a large
      Unicode terminal-art museum facade (a Roman temple, matching the web's
      Roman-futurist direction), a small terminal-art "plan du musée", a
      progress bar on exhibits.
- [ ] Future exhibits are rendered faint, with a non-colour cue too (○ marker,
      ┆ connector, "≈ souvenir du futur"), because those memories are fading.
- [ ] Status badges are coloured **and** carry their text: `[ Documenté ]`,
      `[ Projeté ]`, `[ Fiction ]`, `[ Non vérifié ]`.
- [ ] `?nocolor=1` on any path removes every ANSI code.
- [ ] No animation (the jury first reads a recording where only colours
      render).

**Link with the national subject (2 pts)**

- [ ] The home screen and `/aide` show `NATIONAL_SUBJECT_LINE` (see
      "Sources of truth").

**Always**

- [ ] Every response well under 10 s (no AI on any text route; target
      < 300 ms server time).
- [ ] UTF-8, NFC, no emoji, no wide characters, no tabs.
- [ ] Every renderer is a pure function (data in, string out), unit-tested.
- [ ] Tests are data-driven (no hard-coded ids or counts).
- [ ] `npm run lint`, `typecheck`, `test`, `build` pass; checked on the
      deployed URL with the real curl (Windows Terminal with `curl.exe`, and
      one Linux terminal).

## Width rules

- Width is measured with the `string-width` package (a runtime dependency of
  `apps/api`, used by the ANSI kit too). It ignores ANSI codes, counts East
  Asian wide characters as 2, and counts ambiguous characters (box drawing,
  ●○■□) as 1.
- Every line is ≤ 80 columns, with exactly two exceptions, both printed alone
  on their line and never cut, so they still work when copied:
  1. a bare source URL longer than 76 characters;
  2. **any complete `curl` command alone on its line** (the trimmed line
     starts with `curl ` and contains `http://` or `https://`), GET or POST.
     It is never cut or wrapped by us, so it still works when copied, and
     the terminal wraps it on screen. The **interaction command** always
     passes 80 (a host of only 29 characters already overflows); with a
     longer host the GET commands do too: the footer line for
     `interface-invisible` is 10 + host + 25 characters.
- Everything that is not such a command (titles, labels, text, tables, `#`
  labels) stays ≤ 80 columns on every host.

### Host length

1. **First check the real deployed URL** (task 1). It is not written anywhere
   in the repo yet (the README still says `YOUR-URL`).
2. **Commands may exceed 80 columns** (exception 2): there is no limit on
   the length of the base URL. The deployed host is 52 characters, and its
   longest GET commands are 87 columns.
3. Do **not** shorten exhibit ids in `data.ts`: the glitches and Data
   Detective pin them.
4. `/visite` prints its commands without the `│  ` indent when the host is
   over 42 characters (the indented form needs 13 + host + 25).

## Negotiation

One helper, `wantsText(req)`. **Every route below calls it first.**

1. `?format=texte` → text (handy to check a screen in a browser).
2. User-Agent starts with `curl/`, `Wget/`, `HTTPie/` or `xh/` → text, even
   if `Accept` contains `text/html`.
3. `req.accepts(['text/plain', 'text/html']) === 'text/html'` → HTML.
4. Otherwise → text.

Text responses: `Content-Type: text/plain; charset=utf-8`,
`Vary: Accept, User-Agent`, `Cache-Control: no-store` on `/registre`.

Colour: on by default; off with `?nocolor=1`. (`NO_COLOR` is an environment
variable on the client side, which curl never sends to the server; `/aide`
says so.)

### Base URL for printed commands

- **Production** (`NODE_ENV=production`): `PUBLIC_URL` is required and
  validated at startup (an `https://` URL, no path, no trailing slash). If it
  is missing or invalid, the server refuses to start with a clear error.
  Commands are never built from the `Host` header in production. Add it to
  `.env.example` and to the Northflank service **before** merging `feat/curl`.
- **Dev and tests**: fallback `${req.protocol}://${req.get('host')}`.

### Route table

`registerCurlRoutes(app, deps)` is called through the `routes` hook of
`createApp`, before the SPA fallback (task 0a of the Vérificateur spec).

| Path | Method | Text (curl) | Browser |
| ---- | ------ | ----------- | ------- |
| `/` | GET | Home screen | React app (unchanged) |
| `/salles` | GET | Rooms table | React (Nour's route) |
| `/salle/:room` | GET | Room timeline; unknown room → text 404 | React |
| `/expo/:id` | GET | Exhibit; unknown id → text 404 | React |
| `/visite` | GET | Guided tour list | see below |
| `/aide` | GET | All commands and tips | see below |
| `/ephemere` | GET | "Les hasards heureux" (optional extension) | React |
| `/verifier` | GET | Usage + demo commands (Vérificateur spec) | React |
| `/verifier` | POST | Verdict text (Vérificateur spec) | n/a |
| `/registre` | GET | Pending claims list (Vérificateur spec) | React (minimal page) |
| `/methode` | GET | Method summary (Vérificateur spec) | React |
| any other GET | GET | Text 404, status 404 | SPA fallback → React 404 page |
| `/api/*`, `/health` | any | unchanged | unchanged |

**Browser on `/visite` and `/aide`:** check `feat/museum-ui` (or `main` once
it is merged) when building. If Nour's app has a page for that path, pass to
the SPA fallback so the browser gets the React app. Only if it has none,
answer 302: `/visite` → `/expo/{first step of getTour()}`, `/aide` → `/`.
Checked on 2026-12-03 (`70788a1`): her routes are `/`, `/salles`,
`/salle/:room`, `/expo/:id`, `/ephemere`, `/visite/fin` and a catch-all, so
both redirects would be needed today.

The `/verifier`, `/registre` and `/methode` routes are defined in
`docs/specs/verificateur.md`. This spec does not duplicate them.

## Sources of truth

- **Museum content** (rooms, exhibits, dates, sources, origins, status and
  origin labels, room blurbs) lives **only** in `apps/api/src/data.ts`.
- **The tour** is implemented once, on the server: `getTour()` in `data.ts`,
  exposed as `GET /api/tour` (ordered exhibit ids with room and year). Nour's
  web app switches to it later; that is her task, with the removal of her
  duplicate `getTour()`. Until then, a parity test (in her `apps/web` tests,
  owned by Nour) checks that her tour order equals the server's.
- **Terminal-only wording** lives in `apps/api/src/curl/strings.ts`: screen
  titles, the 3-line story, footers, tips, and:

  ```ts
  export const NATIONAL_SUBJECT_LINE =
    "Sujet 2026 : le musée des réussites de l'Humanité (2006–2046). Un musée ouvert à toutes et tous : même sans navigateur, depuis un simple terminal.";
  ```

  It is wrapped at 76 columns when printed.

## Palette (ANSI 16 colours only, safest for the recording)

| Role | Code | Used for |
| ---- | ---- | -------- |
| Gold (or chaud) | bold yellow `1;33` | Temple, screen titles, the "2026, aujourd'hui" line |
| Frame | blue `34` | Box borders, table lines, `══` rules, footer rule |
| Muted | bright black `90` | Command labels (`#` lines), legends, blurbs |
| Command | bold `1` | Every `curl …` line, and only those |
| Future (fading) | faint + bright black `2;90` | Exhibits after 2026 (marker, title, text) |
| Documenté | green `32` | `[ Documenté ]` |
| Projeté | cyan `36` | `[ Projeté ]` |
| Fiction | magenta `35` | `[ Fiction ]` |
| Non vérifié | yellow `33` | `[ Non vérifié ]` |
| Levels (Vérificateur) | red `31` faible, yellow `33` moyen, green `32` élevé | Always with the word |

Faint (`2`) is paired with `90`, so a renderer that ignores faint still shows
grey. No information is carried by colour alone.

## Screens (80-column mock-ups)

Measured with a 40-character example host,
`https://p01--musee--9xkq2m4h7v.code.run`: every line is ≤ 80 columns except
the interaction command (exception 2). The mock-ups contain no wide or
combining character, so `string-width` gives the same widths. Exhibit ids,
titles and counts below come from the current mock data and will change with
the real content.

### `/` Accueil (at most 5 commands)

```text
                    ___________________________________
                   /                                   \
                  /   LE MUSÉE DES MÉMOIRES DU FUTUR    \
                 /_______________________________________\
                  ║  ┃┃  ║  ┃┃  ║  ┃┃  ║  ┃┃  ║  ┃┃  ║
                  ║  ┃┃  ║  ┃┃  ║  ┃┃  ║  ┃┃  ║  ┃┃  ║
                  ║  ┃┃  ║  ┃┃  ║  ┃┃  ║  ┃┃  ║  ┃┃  ║
                ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀
                      Archives de l’humanité · 2006 — 2046

  En tapant quelques mots dans le prompt d'une IA obscure, nous avons été
  envoyés en 2046. Nous en sommes revenus avec des souvenirs du futur.
  Ce musée les partage pour inspirer celles et ceux qui bâtiront ce futur.

  Sujet 2026 : le musée des réussites de l'Humanité (2006–2046). Un musée
  ouvert à toutes et tous : même sans navigateur, depuis un simple terminal.

              Vos souvenirs du futur s'effacent. Le temps presse.

  PLAN DU MUSÉE
  ┌───────────┬───────────┬───────────┬───────────┬───────────┐
  │ Numérique │   Santé   │  Climat   │  Espace   │  Société  │
  └─────┬─────┴─────┬─────┴─────┬─────┴─────┬─────┴─────┬─────┘
        └───────────┴─────── Entrée ────────┴───────────┘

── Commandes ──────────────────────────────────────────────────────────────────
  # Le plan du musée : les 5 salles
  curl -s https://p01--musee--9xkq2m4h7v.code.run/salles
  # La visite guidée, étape par étape
  curl -s https://p01--musee--9xkq2m4h7v.code.run/visite
  # Vérifier un souvenir (il apparaît ensuite au registre)
  curl -s -d "texte=Le premier iPhone sort en 2007." https://p01--musee--9xkq2m4h7v.code.run/verifier
  # Le registre des souvenirs en attente
  curl -s https://p01--musee--9xkq2m4h7v.code.run/registre
  # Toutes les commandes et astuces
  curl -s https://p01--musee--9xkq2m4h7v.code.run/aide
```

Colours: temple and title gold; "Archives…" muted; the 3 story lines and the
subject line default; "Vos souvenirs…" gold; plan frame blue, room names
default; footer rule blue; `#` labels muted; `curl` lines bold (nothing else
is bold on this screen).

The interaction line is exception 2: printed whole, the terminal wraps it on
screen, and it still pastes as one command. The example text has no `+` or
`&`, so `-d` sends it intact.

### `/salles` Plan du musée

```text
  PLAN DU MUSÉE · 5 salles, 5 fils du temps
  ═════════════════════════════════════════

  ┌─────┬───────────────┬───────────────┬────────────┐
  │ N°  │ Salle         │ Période       │ Œuvres     │
  ├─────┼───────────────┼───────────────┼────────────┤
  │ 1   │ Numérique     │ 2006 → 2046   │ 5 œuvres   │
  │ 2   │ Santé         │ 2020          │ 1 œuvre    │
  │ 3   │ Climat        │ 2015          │ 1 œuvre    │
  │ 4   │ Espace        │ 2021          │ 1 œuvre    │
  │ 5   │ Société       │ 2038          │ 1 œuvre    │
  └─────┴───────────────┴───────────────┴────────────┘

  Chaque salle est un fil du temps : une œuvre vient d'une autre et mène
  à la suivante, de 2006 jusqu'à 2046.

── Commandes ──────────────────────────────────────────────────────────────────
  # Entrer dans une salle (numerique, sante, climat, espace, societe)
  curl -s https://p01--musee--9xkq2m4h7v.code.run/salle/numerique
  # Commencer la visite guidée
  curl -s https://p01--musee--9xkq2m4h7v.code.run/visite
```

Colours: title gold, `══` and table lines blue, header row bold, intro muted.
Rows, periods and counts come from `getRooms()` and `getRoomSummaries()`.

### `/salle/:room` Fil du temps

```text
  SALLE NUMÉRIQUE · 2006 → 2046 · 5 œuvres
  ════════════════════════════════════════
  Du nuage aux machines qui parlent, jusqu'à une mémoire que l'on partage.

  ●────────────────●────────────┃───────────○─────────────────○
  2006           2016           2026           2036        2046

  2006  ●  Le nuage s’ouvre à tous                          [ Documenté ]
        │
  2017  ●  Apprendre à prêter attention                     [ Documenté ]
        │
  ━━━━━━━━━━━━━━━━━━━━━━ 2026, aujourd'hui ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  2026  ●  Le prompt qui nous a envoyés ailleurs          [ Non vérifié ]
        ┆
  2034  ○  L’interface qui disparaît                          [ Projeté ]
        ┆
  2046  ○  La mémoire partagée                                [ Fiction ]

  ● l'histoire, nette   ○ souvenir du futur, qui s'efface (texte estompé)

── Commandes ──────────────────────────────────────────────────────────────────
  # Suivre le fil depuis le début
  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/le-nuage
  # Salle suivante : Santé
  curl -s https://p01--musee--9xkq2m4h7v.code.run/salle/sante
  # Retour au plan du musée
  curl -s https://p01--musee--9xkq2m4h7v.code.run/salles
```

Layout rules:

- Scale bar (Level 4): 61 cells for 2006–2046, column = round((year − 2006) ×
  1.5). `●` past exhibit, `○` future exhibit, `┃` 2026. Year labels every 10
  years.
- The "2026, aujourd'hui" line goes before the first exhibit with year ≥ 2026,
  as on the web. An exhibit dated 2026 is not faded (faded only after 2026, as
  on the web).
- Titles are cut with `…` so the badge stays right-aligned at column 76.

Colours: title and the "2026" line gold; scale bar blue, except `┃` gold;
past rows default; rows after 2026 faint grey (marker, year, title); badges
always in their status colour; legend muted.

### `/expo/:id` Œuvre

```text
  Étape 4 / 9 de la visite   [■■■■■■■■■■■■■■■■□□□□□□□□□□□□□□□□□□□□]

  ╭─ Œuvre ────────────────────────────────────────────────────────────────────╮
  │ Salle Numérique · 2034                                                     │
  │ L’INTERFACE QUI DISPARAÎT                                                  │
  │                                                                            │
  │ [ Projeté ]  Origine : concours Lépine                                     │
  │ ≈ Un souvenir du futur : il s'estompe.                                     │
  │                                                                            │
  │ En 2034, on ne regarde presque plus d’écrans. La technologie se glisse     │
  │ dans le décor : une parole, un geste, un regard suffisent. Nous avons vu   │
  │ un atelier de quartier où l’on réparait ces objets au lieu de les jeter.   │
  ╰────────────────────────────────────────────────────────────────────────────╯

  TÉMOIGNAGE · Une réparatrice croisée en 2046
  « Mon grand-père jetait ses écrans. Moi, je les écoute, et je leur redonne
    une voix. C'est ça, mon métier. »

  SOURCES
  Aucune source : ce souvenir du futur n'est pas encore documenté.

── Commandes ──────────────────────────────────────────────────────────────────
  ← D'où ça vient : Le prompt qui nous a envoyés ailleurs (2026)
  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/le-prompt
  Où ça mène → : La mémoire partagée (2046)
  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/memoire-partagee
  # Toute la salle
  curl -s https://p01--musee--9xkq2m4h7v.code.run/salle/numerique
```

Rules:

- Box: 78 columns wide, text wrapped at 74.
- Sources (past exhibits): one per item, `• {label}`, then the URL on its own
  line, then `consultée le {date}` muted. A URL over 76 characters is printed
  unwrapped (exception 1).
- Witness: only if present; the transcript is quoted and wrapped.
- Navigation follows the web: `previous`/`next` inside the chain; at the end of
  a chain, "Salle suivante →" points to the next tour step; at the very end,
  "Terminer la visite →" points to `/visite`.
- Progress bar (Level 4): 36 cells, filled = round(36 × step / total), from
  `getTour()`.

Colours: progress `■` gold, `□` muted; box frame blue; title gold for past
exhibits, faint grey after 2026 (with the "≈" line); badge in status colour;
"TÉMOIGNAGE" and "SOURCES" gold; nav labels muted, `curl` lines bold.

### `/visite` Visite guidée

```text
  VISITE GUIDÉE · 9 étapes, 5 salles
  ══════════════════════════════════

  ┌ Salle Numérique
  │  1. 2006  Le nuage s’ouvre à tous
  │  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/le-nuage
  │  2. 2017  Apprendre à prêter attention
  │  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/attention
  │  3. 2026  Le prompt qui nous a envoyés ailleurs
  │  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/le-prompt
  │  4. 2034  L’interface qui disparaît
  │  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/interface-invisible
  │  5. 2046  La mémoire partagée
  │  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/memoire-partagee
  ┌ Salle Santé
  │  6. 2020  Les vaccins à ARN messager
  │  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/arn-messager
  ┌ Salle Climat
  │  7. 2015  L’accord de Paris
  │  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/accord-de-paris
  ┌ Salle Espace
  │  8. 2021  Un nouvel œil dans le ciel
  │  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/regard-webb
  ┌ Salle Société
  │  9. 2038  Le jardin des voisins
  │  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/jardin-des-voisins
  └ Fin de la visite

── Commandes ──────────────────────────────────────────────────────────────────
  # Commencer à la première étape
  curl -s https://p01--musee--9xkq2m4h7v.code.run/expo/le-nuage
```

The order comes from `getTour()`. When the host is over 42 characters, the
`curl` lines drop the `│  ` prefix (see "Host length"). Colours: room headers
gold, steps after 2026 faint grey, frame blue, `curl` lines bold.

### `/aide` Commandes et astuces

- Every screen command, each with one muted label line.
- The national-subject line.
- The guided tour in 2 commands (`/visite`, then the first step).
- The interaction scenario: `curl -s --data-urlencode "texte=…" …/verifier`
  for long texts (handles `&` and `+`), then `curl -s …/registre`, then "ouvrez
  `{site}/registre` dans un navigateur : le même souvenir y est".
- `-d mode=futur` to force a mode.
- `?nocolor=1`, and why `NO_COLOR` cannot work over HTTP.
- Windows: use `curl.exe` (not the PowerShell `curl` alias). "Sous Windows,
  si les accents s'affichent mal : chcp 65001, ou utilisez Windows Terminal."

### 404

```text
  404 · CETTE SALLE EST VIDE
  ══════════════════════════
  Ce souvenir s'est effacé, ou n'a jamais existé. Revenez sur vos pas.

── Commandes ──────────────────────────────────────────────────────────────────
  # L'accueil
  curl -s https://p01--musee--9xkq2m4h7v.code.run/
  # Toutes les commandes
  curl -s https://p01--musee--9xkq2m4h7v.code.run/aide
```

Status 404 for unknown paths, rooms and exhibits. For an unknown room, the
footer lists the room commands (from `getRooms()`).

### `/ephemere` (optional extension)

Same frame as `/visite`: title "EXPOSITION ÉPHÉMÈRE · LES HASARDS HEUREUX", a
gold-framed notice "Exposition temporaire : elle s'efface avec nos souvenirs.",
then each exhibit with origin `hasard-heureux` as `{year}  {title}  [ badge ]`
with its `curl` line.

## Renderers (pure functions, `apps/api/src/curl/`)

`ctx = { base: string; color: boolean; width: 80 }`. Every renderer returns a
string ending with `\n`. Renderers marked **(P)** depend only on the kit and
the data types, so another developer (Nour) can write them in parallel on
`feat/curl` once the kit is merged into it.

`ansi.ts`, the kit:

- `paint(ctx, style, text)`: wraps in ANSI codes, or returns `text` when
  `ctx.color` is false.
- `stripAnsi(s)`, `visibleWidth(s)` (`string-width`).
- `padVisible(s, n)`, `truncateVisible(s, n)` (adds `…`).
- `wrapVisible(text, width)`: ANSI-safe wrap, measured with `string-width`.
- `rule(ctx, title?)`, `box(ctx, lines, { title, width, frame })`,
  `table(ctx, columns, rows)`, `progress(ctx, step, total, cells)`.
- `footer(ctx, commands: { label: string; path: string; flags?: string }[])`.

`screens.ts`:

- `renderHome(ctx, rooms)` (temple + plan + 5 commands)
- `renderAide(ctx, rooms, tour)`
- `renderNotFound(ctx, kind: 'page' | 'room' | 'exhibit', rooms)`
- `renderSalles(ctx, roomSummaries)` **(P)**
- `renderSalle(ctx, room, exhibits, nextRoom)` **(P)**
- `renderExpo(ctx, exhibit, room, step, previous, next)` **(P)**
- `renderVisite(ctx, tour, rooms)` **(P)**
- `renderEphemere(ctx, exhibits)` **(P)**, optional
- `renderTemple(ctx)`, `renderTimelineBar(ctx, exhibits)`,
  `renderProgress(ctx, step, total)` **(P)**

Vérificateur screens (optional restyle, spec: `verificateur.md`):
`renderVerdictText`, `renderVerifierUsage`, `renderRegistre`,
`renderMethodeText`.

`routes.ts`: `wantsText(req)`, `baseUrl(req)`, `colorFrom(req)`,
`registerCurlRoutes(app, deps)`. `config.ts`: `readPublicUrl(env)` (startup
validation).

## Tests (data-driven)

No hard-coded exhibit ids, step counts or room counts: every test loops over
`getRooms()`, `getExhibits()` and `getTour()`, so the real content can replace
the mock without touching the tests. Every screen is tested **with and without
colour**, with the 40-character example host, a 45-character host and the real
52-character deployed host (`https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run`).

1. **80 columns**: every line has `string-width ≤ 80`, except the two allowed
   exceptions (a bare URL line, or a complete `curl …` command alone on its
   line); with the 52-character host, every line that is not a command stays
   ≤ 80.
   Covers every room, every exhibit, every tour step, the 404 screens,
   `/aide`, `/registre` with 3 entries, `/methode`, the Vérificateur demo
   verdicts.
2. **Characters**: NFC, no tab, no emoji or wide character (`string-width`
   equals the ANSI-stripped code point count), no trailing spaces.
3. **No HTML tag**: no match for `/<\/?[a-z!][^>]*>/i` on any text body.
4. **Negotiation**: curl User-Agent → text even with `Accept: text/html`; a
   browser `Accept` → `index.html`; `?format=texte` → text; headers
   `text/plain; charset=utf-8` and `Vary`. Browser `/visite` and `/aide`:
   React app if a web route exists, otherwise the 302s.
5. **Footer commands run exactly as printed**: collect every `curl` line from
   every screen, parse it like a shell would (quotes, `-s`, `-d`,
   `--data-urlencode`, URL), replace the base URL with the test server's, and
   send that exact request (method, body, curl User-Agent). Each answers 200
   as text. POST examples are at least 20 characters and contain no `+` or
   `&`.
6. **Same content as the API**: for each exhibit, `/expo/:id` (ANSI stripped,
   lines joined, spaces collapsed) contains the title, year, status label,
   origin label, full text, every source URL and the witness transcript from
   `getExhibit(id)`; `/salles` rows match `/api/rooms`; `/visite` order
   matches `/api/tour`.
7. **404**: unknown path, room and exhibit → status 404, text, commands
   present.
8. **Interaction**: `POST /verifier` (curl UA, the printed example) → `GET
   /registre` (text) shows the excerpt → `GET /api/registre` (what the browser
   page reads) contains it.
9. **Colours**: `?nocolor=1` → no `\x1b`; exhibits after 2026 carry the
   faint code and `○`; each badge carries its text.
10. **Timing**: each route answers in under 300 ms in the test server.
11. **Level 1**: `/` contains the app name, the 3 story lines,
    `NATIONAL_SUBJECT_LINE` (wrapped) and at most 5 commands.
12. **PUBLIC_URL**: `readPublicUrl` accepts a valid https origin, rejects a
    missing value, a path or a trailing slash in production; the dev fallback
    uses the Host header.

**Manual checks** on the deployed URL (task 7): Windows Terminal with
`curl.exe`, and one Linux terminal; every jury command under 2 s
(`curl -w "%{time_total}"`); accents and box drawing render correctly.

## Jury README section (to submit with the "rendu")

To add to `README.md` once the production URL is known (`{site}` replaced
everywhere):

````markdown
## curl-moi ça : visiter le musée dans un terminal

Sous Windows, utilisez `curl.exe`. Sous Windows, si les accents s'affichent
mal : chcp 65001, ou utilisez Windows Terminal. Ajoutez `?nocolor=1` pour un
texte sans couleurs.

```sh
# Accueil : l'histoire, le plan, les commandes
curl -sL --max-time 10 https://{site}

# Parcours
curl -s https://{site}/salles                  # le plan du musée
curl -s https://{site}/salle/numerique         # un fil du temps 2006 → 2046
curl -s https://{site}/expo/le-nuage           # une œuvre, puis suivez « Où ça mène → »
curl -s https://{site}/visite                  # la visite guidée complète

# Interaction : vérifier un souvenir, puis le retrouver au registre
curl -s --data-urlencode "texte=Selon une étude publiée en 2023 par l'Université de Lyon, 40 % des étudiants utilisent une IA pour réviser." https://{site}/verifier
curl -s https://{site}/registre                # il est là…
# … et aussi sur https://{site}/registre dans un navigateur

# Comment ça marche
curl -s https://{site}/methode
curl -s https://{site}/aide
```
````

## Tasks (on `feat/curl`, after the Vérificateur MVP and registre are merged)

| # | Task | Level | Est. | Parallel (Nour)? |
| - | ---- | ----- | ---- | ---------------- |
| 1 | Dependency check | prerequisite | 15 min | no |
| 2 | Negotiation, base URL, root, 404 | 1 | 30 min | no |
| 3 | `/salles`, `/salle/:room`, `/expo/:id`, `/visite`, `/aide` | 2 | 40 min | renderers yes |
| 4 | Interaction check | 3 | 15 min | no |
| 5 | ANSI theme, temple, timeline bar, progress bar | 4 | 25 min | yes |
| 6 | Data-driven test sweep | all | 15 min | no |
| 7 | Deployed check, transcript, README | all | 20 min | no |

Total ≈ 2 h 40 alone; about 2 h 10 if Nour takes the **(P)** renderers of
tasks 3 and 5.

1. **Dependency check** (15 min): read the real deployed URL and measure it
   (commands may exceed 80 columns; do not shorten ids); confirm on
   `main`: `data.ts` holds rooms, exhibits and labels; `getTour()` +
   `GET /api/tour` + `getRoomSummaries()` exist (add them if not, with tests);
   `MemoryClaimStore`, curl `POST /verifier` storing a claim, text
   `/registre`, `/api/registre`, browser `/registre` page all work. *Done
   when* a short checklist in `docs/STATUS.md` is all ticked; any missing item
   is built first (Vérificateur tasks 7 and 11 are about 45 min together).
2. **Level 1** (30 min): `string-width` dependency, minimal kit (`paint`,
   `visibleWidth`, `wrapVisible`, `footer`), `wantsText`, `baseUrl`,
   `readPublicUrl` with startup validation, `registerCurlRoutes` skeleton,
   `renderHome` (temple in plain text first), `renderNotFound`, `GET /`
   switched (update `app.test.ts`; `AGENTS.md` structure line in a separate
   small commit). *Done when* tests 3, 4, 7, 11 and 12 pass and `/` is
   within 80 columns except the interaction line.
3. **Level 2** (40 min): `renderSalles`, `renderSalle` (vertical list, 2026
   line, faint rows), `renderExpo` (box, sources, witness, navigation),
   `renderVisite`, `renderAide`, and their routes; check Nour's routes for the
   `/visite` and `/aide` browser behaviour. *Done when* tests 1, 5 and 6 pass
   for every room, exhibit and tour step, and the whole tour can be followed
   with footer commands alone.
4. **Level 3** (15 min): the printed interaction command end to end: curl
   POST → text `/registre` → `/api/registre` → browser `/registre`. *Done
   when* test 8 passes and it works by hand in a browser.
5. **Level 4** (25 min): full palette, coloured temple, `renderTimelineBar`,
   `renderProgress`, table polish, `?nocolor=1`. *Done when* test 9 passes and
   tests 1–2 still pass with colour on.
6. **Test sweep** (15 min): run every test with both hosts and colour on/off,
   remove any remaining hard-coded id or count, timing (test 10). *Done when*
   the whole suite is green and data-driven.
7. **Deployed check** (20 min): set `PUBLIC_URL` on Northflank, deploy, run
   the jury list from another network (phone hotspot) with `curl.exe` in
   Windows Terminal and in one Linux terminal, save the output to
   `docs/curl-transcript.txt`, add the README section, update
   `docs/STATUS.md`. *Done when* every jury command works on the deployed URL
   in under 2 s and renders correctly in both terminals.

Optional extensions (only if everything above is done): `/ephemere` as text
(10 min, **(P)**); restyling the Vérificateur text screens with the kit
(10 min).

## Cut list (cut in this order)

1. Restyling the Vérificateur screens (they keep their plain 80-column
   output).
2. `/ephemere` as text (`/aide` points to the web page).
3. The small terminal-art "plan du musée" on the home screen.
4. The horizontal scale bar on `/salle/:room` (the vertical list stays).
5. The progress bar on `/expo/:id` (the "Étape n / N" text stays).

Never cut: the registre dependency, level 1 (`/` with the temple),
`/salles`, `/salle/:room`, `/expo/:id` with its navigation commands,
`/visite`, the interaction, the palette and status badges, the 80-column,
no-HTML and footer-command tests, `PUBLIC_URL` validation, the README section.

## Risks

- **Commands cannot always fit in 80 columns** (exception 2): the
  interaction command never does, and with the 52-character deployed host
  neither do the longest GET commands. They are printed whole and paste
  correctly, but the terminal wraps them on screen; the jury's tie-break is
  readability at 80 columns, so everything else stays within 80.
- **`PUBLIC_URL` missing in production stops the server.** Set it on
  Northflank before merging `feat/curl`, and check the deploy logs.
- **Ambiguous-width characters** (box drawing, ●○■□) are narrow in Western
  terminals but can be wide in some East Asian setups. Accepted; no emoji.
- **Windows code page**: accents can break in old consoles; `/aide` and the
  README give `chcp 65001` and Windows Terminal.
- **Recorded output**: faint may not render, hence the grey colour and the
  ○ / ┆ / ≈ cues.
- **Tour logic in two places** until Nour switches to `GET /api/tour`; the
  parity test catches drift.
