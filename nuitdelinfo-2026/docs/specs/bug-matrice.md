# Spec: Bug dans la matrice · les souvenirs de 2046 ont des failles

Owner: Nour (`apps/web`) · Content: the non-dev team (template below) ·
Branch: `feat/bug-matrice`, from `main` **after PR #4 (Getlink) is merged**
(it needs the LanguageProvider, the Traversée and the footer) · Status:
**locked (v2, 2026-12-04)**, build not started · Challenge: CESI
Saint-Nazaire (200 €) · Code freeze 04:00

## The official challenge (checked on the official page)

Source: https://www.nuitdelinfo.com/defis/01a1d3ab-7a58-72c4-8e3b-b460b18865f6
(public, read 2026-12-04).

**Mission**: « Intégrez volontairement dans votre application une ou
plusieurs incohérences discrètes mais identifiables. » They must:

- be woven into the project's universe, story or interface;
- take one of these forms: contradictions in displayed information, visual
  or narrative inconsistencies, or mysterious elements suggesting a
  malfunction of reality;
- spark curiosity and invite investigation, not trap the user.

**Scoring**:

| Criterion | Weight | What it means |
| --------- | ------ | ------------- |
| Pertinence des incohérences | 30 % | They fit the project and enrich the experience |
| Qualité d'intégration | 30 % | Not immediately obvious; discreet enough to need observation |
| Originalité | 20 % | Creative, surprising, thought through in the scenario or design |
| Jouabilité de l'enquête | 20 % | The clues really let users find them; engaging and accessible |

**Deliverables ("Livrables attendus")**:

1. The working project: the web application built during the night.
2. An explanatory document, **as a PDF or a dedicated README section**,
   containing:
   - a short presentation of the project;
   - the number of inconsistencies;
   - for each one: a detailed description, where or in what context it
     appears, and its intent (or narrative mechanism).

The page says the document is read **only after the evaluation**, to keep the
effect of discovery. So we submit a **PDF**, only through the Bug dans la
matrice submission form. The README has **no line** about it.

## Goal

The story already says that our memories of 2046 are fading. Now they also
**glitch**: the obscure AI that sent us to 2046 left faults in what we
brought back.

Three anomalies, plus a fourth as a bonus, hide in the museum. A discreet
« Carnet d'enquête » gives one clue per anomaly. When the visitor reports an
anomaly from the page where it appears, the carnet explains it and reveals
one fragment of a message from 2046. With every anomaly found, the message
reads « Le futur n'est pas encore écrit. »: the museum's invitation to build
the future.

### Boundaries

- **Web-only, presentation layer.** The glitches live in
  `apps/web/src/matrice/` and in a few lines of the pages that show them.
  - **No curl**: curl compares data, and the data is unchanged.
  - No file of Hedil's is touched (`apps/api/**`, including `data.ts` and
    `curl/`).
  - The explanatory document says so.
- **Never in the data.** `mockExhibits.ts`, `apps/api/src/data.ts` and the
  shared `Exhibit` type are untouched, and the `anomaly` field stays `null`.
- **Never a data-quality error.** That is Data Detective. No glitch touches
  `regard-webb`, its enquête page or the Espace room.
- **Never broken UI.** Every glitch is a normal-looking element (a date, a
  card, a log line) whose content is impossible.
- **Never something that makes a real fact false.** The glitches only touch
  fiction: dates outside the museum's frame, a fictional witness, a room
  that does not exist, a message from the future.

## The anomalies

Each anomaly has a fixed **order**, used for the final message, never the
order of discovery.

| Order | Id | Form | Page | Built |
| ----- | -- | ---- | ---- | ----- |
| 1 | `archives-2047` | contradiction in displayed information | `/salle/numerique` | required |
| 2 | `temoin-2019` | narrative inconsistency | `/expo/interface-invisible` | **bonus, built last** |
| 3 | `salle-oubli` | visual inconsistency | `/` and `/salles` (the map) | required |
| 4 | `signal-307` | a malfunction of reality, in the Traversée | `/traversee` | required |

Wrong reports are always gentle and have no penalty.

### 1. `archives-2047` · « Une date de trop »

**Where**: `/salle/numerique`, under the timeline, a small muted line in the
style of an archive stamp (`room__stamp`), shown only in this room.

**What is shown**:

| FR | EN |
| -- | -- |
| « Archives de la salle scellées le 4 décembre 2047. » | "Room archives sealed on 4 December 2047." |

**Clue**:

| FR | EN |
| -- | -- |
| « Une salle semble avoir été fermée trop tard. » | "One room seems to have been closed too late." |

**Explanation**:

| FR | EN |
| -- | -- |
| « Le musée s'arrête en 2046, et nous sommes revenus en 2026. Pourtant, les archives de la salle Numérique ont été scellées en 2047 : quelqu'un a continué d'écrire nos souvenirs après notre départ. » | "The museum stops in 2046, and we came back in 2026. Yet the Digital room's archives were sealed in 2047: someone kept writing our memories after we left." |

**Intent**: the museum's frame (2006–2046, the « 2026, aujourd'hui » marker)
is the most visible rule of the site. A date one year beyond it rewards
visitors who read the timeline carefully. 4 December is tonight's date.

### 2. `temoin-2019` · « Un témoin trop tôt » (bonus)

**When**: built **last**, only after `feat/data-detective` is merged into
`main` (it edits `ExhibitPage.tsx`, which Data Detective also edits). Merge
`main` into `feat/bug-matrice` first.

**Where**: `/expo/interface-invisible`, in the « Témoignage » panel.

**What is shown**: both witness panels get a « recorded on » line, so the
pattern looks normal:

| Exhibit | FR | EN |
| ------- | -- | -- |
| `le-prompt` | « Témoignage recueilli le 3 décembre 2026. » | "Testimony recorded on 3 December 2026." |
| `interface-invisible` (the glitch) | « Témoignage recueilli le 12 mars 2019. » | "Testimony recorded on 12 March 2019." |

The dates live in `matrice/glitches.ts`, keyed by exhibit id.

**Clue**:

| FR | EN |
| -- | -- |
| « Une voix du futur a parlé… avant d'exister. » | "A voice from the future spoke… before it existed." |

**Explanation** (names the 3 dates):

| FR | EN |
| -- | -- |
| « Ce témoignage a été recueilli en 2019. Mais l'œuvre qu'il raconte date de 2034, et la réparatrice a été croisée en 2046. Les époques se mélangent : une voix de l'avenir s'est glissée dans le passé. » | "This testimony was recorded in 2019. But the exhibit it describes dates from 2034, and the repairer was met in 2046. The eras are mixing: a voice from the future slipped into the past." |

**Intent**: the witness line « croisée en 2046 » sits on the same panel, so
the contradiction is there for whoever compares the dates. The witness is
fictional, on a « Projeté » exhibit.

### 3. `salle-oubli` · « La sixième salle »

**Where**: the museum map (`RoomList`), on both `/` and `/salles`. After the
5 real rooms, a sixth card.

**Required sentence above the map, on both pages**: « Cinq salles, cinq fils
du temps. » / "Five rooms, five threads of time." It must be rendered
**directly above** the map:

- **Home**: already true (`home.mapIntro` starts with it).
- **`/salles`**: today it only has `rooms.intro`. Add a line
  `rooms.mapCount` with that sentence, rendered between `rooms.intro` and
  `RoomList`.
- `RoomsPage.tsx` still imports `fr` directly. Switch it to `useT()` in the
  same task, so the sentence and the card follow the language.

**What is shown**:

| Field | FR | EN |
| ----- | -- | -- |
| Title (no link) | « Oubli » | "Oblivion" |
| Blurb | « Là où vont les souvenirs qui s'effacent. » | "Where fading memories go." |
| Meta | « Période inconnue · Salle fermée » | "Unknown period · Room closed" |

The card is styled like the others but faded (like future memories), with a
dashed border. Its title is a heading without a link, and it says « Salle
fermée » in words, so it never looks like a broken link.

**Clue**:

| FR | EN |
| -- | -- |
| « Le plan et les mots semblent raconter deux histoires différentes. » | "The map and the words seem to tell two different stories." |

**Explanation**:

| FR | EN |
| -- | -- |
| « Le musée annonce cinq salles, mais le plan en montre six. La sixième, « Oubli », accueille les souvenirs du futur qui s'effacent. Elle n'est pas encore construite : tant que vous vous souvenez, elle reste fermée. » | "The museum announces five rooms, but the map shows six. The sixth, "Oblivion", holds the memories of the future that fade away. It is not built yet: as long as you remember, it stays closed." |

**Intent**: it turns the site's core idea, « une mémoire qui s'efface », into
a place. You only notice it if you compare the map with the sentence above
it.

### 4. `signal-307` · « Un message de l'après »

**Where**: `/traversee`, in the « Journal de bord ». As soon as the `tunnel`
event is in the log, one extra line appears right after it.

- The tunnel fires at 41 s, from the timeline or the demo panel.
- So the line shows up while the displayed elapsed time is still well
  under « 3:00 ».

**What is shown**: the time « 3:07 », then:

| FR | EN |
| -- | -- |
| « 📡 Message reçu : « Gardez les lumières allumées. » » | "📡 Message received: "Keep the lights on."" |

**Clue**:

| FR | EN |
| -- | -- |
| « Pendant la traversée, une ligne du journal arrive trop tôt. » | "During the crossing, one log line arrives too early." |

**Explanation**:

| FR | EN |
| -- | -- |
| « La traversée dure 3:00. Ce message est daté 3:07, et il arrive pendant la traversée, bien avant la fin. Dans le tunnel, le passage dans le temps s'entrouvre : un message de l'après est arrivé en avance. » | "The crossing lasts 3:00. This message is dated 3:07, and it arrives during the crossing, long before the end. In the tunnel, the passage through time opens a little: a message from later arrived early." |

**Active only in the 3-minute crossing**: the matching context carries the
crossing `speed` (`'demo'` today, the only mode). If a real 35-minute mode
ever exists, the glitch line and its match are active only when `speed ===
'demo'`, because « 3:07 » only makes sense against « 3:00 ».

**Intent**: it links Getlink's tunnel (« un passage dans le temps ») to the
glitch story. A family that reads the log during the crossing can spot it,
and the jury sees it in the 3-minute demo.

## The final message (by order, never by discovery)

Each enabled anomaly gives one fragment. Fragments are always assembled in
**anomaly order**, and missing ones show « … ». There are two mappings,
defined as data in `matrice/glitches.ts`; the active one depends on whether
`temoin-2019` is enabled (`ENABLED_GLITCHES`):

**With 4 anomalies** (counter « / 4 »):

| Order | Id | FR | EN |
| ----- | -- | -- | -- |
| 1 | `archives-2047` | « Le futur » | "The future" |
| 2 | `temoin-2019` | « n'est pas » | "is not" |
| 3 | `salle-oubli` | « encore » | "yet" |
| 4 | `signal-307` | « écrit. » | "written." |

**With 3 anomalies** (`temoin-2019` not built; counter « / 3 »):

| Order | Id | FR | EN |
| ----- | -- | -- | -- |
| 1 | `archives-2047` | « Le futur n'est pas » | "The future is not" |
| 3 | `salle-oubli` | « encore » | "yet" |
| 4 | `signal-307` | « écrit. » | "written." |

Both give « Le futur n'est pas encore écrit. » / "The future is not yet
written." When all enabled anomalies are found, the carnet adds « À vous de
l'écrire. » / "It is yours to write."

## Compatibility with the other challenges

| Other feature | Why it is safe |
| ------------- | -------------- |
| curl-moi ça | No curl glitch, no data change, no file of Hedil's touched. curl's same-content tests compare data, which is unchanged. |
| Le Vérificateur | Its rules read the API data, which is untouched. No glitch on `/verifier`, `/methode` or `/registre`. |
| Data Detective | `regard-webb`, its enquête and the Espace room carry no glitch. `temoin-2019` waits until `feat/data-detective` is merged, so both never edit `ExhibitPage.tsx` at the same time. |
| Getlink quiz | Generated from `mockExhibits.ts` and `getRooms()`, which still give 9 exhibits and 5 rooms. The sixth room exists only in `RoomList`'s rendering. |
| Getlink event engine | `signal-307` is not an `EventId`. `TraverseePage` renders it after the `tunnel` entry, so the engine, its tests and the demo panel are unchanged. Gate B testers are told the extra line is the glitch. |
| Getlink offline | Everything is in the bundle and `localStorage`; `/carnet` is covered by the service worker's navigation fallback. |

## The carnet d'enquête

### Report flow

**Footer, on every page**:

- a button « 🔍 Signaler une anomalie » (the emoji is `aria-hidden`);
- next to it, a link « Carnet d'enquête · {n} / {total} » to `/carnet`
  (`total` is 3 or 4).

This is the only entry point: discreet, but always there.

**The button opens a `<dialog>`**: « Qu'avez-vous remarqué sur cette page ? ».

- Options: one radio button per **unfound, enabled** clue (its clue text),
  plus « Rien de précis pour l'instant ».
- Button: « Signaler ».
- Focus works like the Traversée pause dialog: focus moves inside, `Escape`
  closes, focus returns to the button.

**Outcomes**:

| Situation | The dialog shows |
| --------- | ---------------- |
| The clue matches a glitch active on the current page | « Anomalie trouvée ! », the explanation and the fragment. The id is saved and the counter updates (`aria-live="polite"`). |
| No match | « Rien d'anormal ici… pour l'instant. Regardez encore. » Nothing is saved, no penalty. |
| All enabled anomalies already found | Only « Vous avez trouvé toutes les anomalies. » and a link to the carnet. **No radio list, no « Signaler » button.** |

### `/carnet` page

- Title « Carnet d'enquête ».
- Intro: « Les souvenirs rapportés de 2046 ont des failles. Des anomalies se
  cachent dans le musée. Trouvez-les, puis signalez-les depuis la page où
  elles apparaissent. »
- « {n} / {total} anomalies trouvées ».
- The message so far, in anomaly order, with « … » for the missing parts.
- One item per enabled anomaly, in order:
  - **unfound**: « Anomalie n°{k} · À trouver » and the clue;
  - **found**: « ✓ Trouvée · {name} », where it is, the explanation and the
    fragment.
- « Effacer mon carnet », with a confirmation dialog.

### Matching rule (pure)

`findGlitch(clueId, context)`, where `context = { pathname, traverseeFired:
EventId[], speed: 'demo' }`. It returns the glitch only if all of these are
true:

- the glitch is enabled;
- its `pages(pathname)` is true;
- its `isActive(context)` is true.

| Glitch | Pages | Active |
| ------ | ----- | ------ |
| `archives-2047` | `/salle/numerique` | always |
| `temoin-2019` | `/expo/interface-invisible` | always (when enabled) |
| `salle-oubli` | `/` and `/salles` | always |
| `signal-307` | `/traversee` | `tunnel` has fired **and** `speed === 'demo'` |

### Storage (ids only)

- Key `matrice.found` in `localStorage`: a JSON array of glitch **ids only**,
  never texts, so a language switch shows the found explanations and
  fragments in the new language. Read and written in try/catch.
- If storage throws, an in-memory set takes over.
- Ids that are unknown or not enabled are ignored; ids are deduplicated.

## Files (Nour)

- **New**:
  - `apps/web/src/matrice/glitches.ts`: definitions, `ENABLED_GLITCHES`,
    both fragment mappings, the witness dates.
  - `apps/web/src/matrice/storage.ts`.
  - `apps/web/src/matrice/CarnetDialog.tsx`, `CarnetPage.tsx`,
    `matrice.css`.
- **Changed**:
  - `Layout.tsx`: the footer controls.
  - `App.tsx`: the `/carnet` route.
  - `RoomPage.tsx`: the stamp, Numérique only.
  - `RoomList.tsx`: the sixth card.
  - `RoomsPage.tsx`: the `useT()` switch and the `rooms.mapCount` line.
  - `TraverseePage.tsx`: the log line.
  - `fr.ts` / `en.ts`: the `matrice` section and `rooms.mapCount`.
  - `ExhibitPage.tsx`: the « recorded on » lines, **bonus only**, after the
    Data Detective merge.

## Accessibility

- Every glitch is plain text, readable by screen readers and never colour
  only. The sixth room says « Salle fermée » in words.
- The sixth room's title is a heading without a link and is not focusable,
  so keyboard users never land on a dead link.
- The report flow works with the keyboard only. Found and unfound states use
  text (« ✓ Trouvée », « À trouver »).
- AA contrast for the faded card and the stamp, in the `musee`, `jour` and
  `tunnel` ambiences.
- No flicker and no animation on glitch elements (pre-cut), so
  `prefers-reduced-motion` has nothing to disable.

## Offline and i18n

- **Offline**: no network at all. Glitches, clues, explanations and progress
  are in the bundle and `localStorage`.
- **i18n**:
  - every string is in the `matrice` section of `fr.ts` / `en.ts`, and the
    parity test covers it;
  - the language switch (header toggle or the British control) re-renders
    the glitches, the carnet and the dialog, and found items show in the new
    language (ids only in storage).

## Content template (for the non-dev team)

To review the texts above, or to propose a replacement glitch, fill one block
per anomaly:

```
Id (kebab-case):
Page and exact place:
What is shown, FR (max 90 characters):
What is shown, EN:
Clue, FR (max 90 characters, must point to the anomaly, never give it away):
Clue, EN:
Explanation, FR (max 300 characters, must make the fiction clear):
Explanation, EN:
Fragment of the final message, FR / EN (keep the sentence coherent):
Form (contradiction / visual / narrative / reality malfunction):
Intent (1 sentence):
Check: no real fact made false? no data changed? not on regard-webb? web only?
```

## Tests (Vitest, pure logic, `apps/web/src/matrice/*.test.ts`)

1. **Definitions**:
   - 4 definitions with unique ids and orders 1–4;
   - every string exists in `fr` and `en` (the parity test covers the
     `matrice` section).
2. **Targets exist** (if the real content replaces the mock, this fails and
   the glitch is moved, never silently lost):
   - **Rooms and routes**: `getRooms()` has `numerique`; `routes.ts` has
     the room path, `/`, `/salles` and `/traversee`.
   - **Exhibits**: `le-prompt` and `interface-invisible` exist and both
     have a witness.
   - **Explanation stays true**: `interface-invisible.year === 2034` and
     its witness name contains « 2046 ».
   - **Sentence above the map**: `home.mapIntro` and `rooms.mapCount` start
     with « Cinq salles ».
3. **Matching**:
   - each glitch is found on its page(s) and not on another page;
   - `salle-oubli` works on both `/` and `/salles`;
   - `signal-307` needs `tunnel` fired and `speed === 'demo'` (and fails
     with any other speed);
   - « Rien de précis » never matches;
   - a disabled glitch never matches.
4. **Final message**:
   - with 4 enabled and 3 enabled, all found → « Le futur n'est pas encore
     écrit. » in FR and "The future is not yet written." in EN;
   - the fragments follow anomaly order whatever the discovery order (find
     4, then 1, then 3);
   - missing fragments show « … »;
   - the counter total is 3 or 4 to match.
5. **Storage**:
   - only ids are stored;
   - after a language switch, found explanations and fragments render in the
     new language;
   - unknown or disabled ids are ignored and duplicates are removed;
   - a throwing `localStorage` falls back to memory;
   - reset empties the carnet.
6. **All-found dialog**: with every enabled anomaly found, the dialog model
   has no radio options and no submit action, only the « toutes les
   anomalies » message and the link.
7. **Non-regression**:
   - `getRooms()` still returns 5 rooms and the exhibit list is unchanged
     (ids, years, rooms);
   - the existing quiz and engine tests pass untouched.

## Explanatory document

- **Draft now, in parallel**: the non-dev team drafts
  `docs/rendus/bug-matrice.md` (French) from this spec. It contains:
  - a short presentation of the museum (3 sentences);
  - the number of inconsistencies (3 or 4);
  - for each one: the description, where it appears and its intent;
  - the carnet;
  - « Les anomalies sont uniquement dans l'interface web : les données du
    musée, la version curl et les autres défis ne sont pas modifiés. »
- **Last task**: Nour's agent finalizes it (3 or 4 anomalies, matching what
  was built) and exports `docs/rendus/bug-matrice.pdf`.
- **Submitted only through the Bug dans la matrice submission form.** No
  README line; the explanations never appear in the README or in any other
  challenge's text.

## Tasks (Nour, in this order)

1. **Definitions, matching and storage** (25 min): `glitches.ts` (4
   definitions, `ENABLED_GLITCHES` without `temoin-2019`, both mappings),
   `storage.ts`, the `matrice` strings in `fr.ts` / `en.ts`, tests 1–5.
   *Done when* the tests pass.
2. **The 3 required glitches** (25 min): the stamp on `/salle/numerique`; the
   sixth card, plus `rooms.mapCount` and `useT()` on `/salles`; the log line
   on `/traversee`; test 7. *Done when* each one shows on its page in both
   languages.
3. **Report dialog and footer** (25 min): the button, the counter « / 3 »,
   the dialog with its 3 outcomes, test 6. *Done when* an anomaly can be
   found with the keyboard only, and a wrong report gives the gentle message.
4. **`/carnet` page** (15 min): progress, message, clues and explanations,
   reset. *Done when* progress survives a reload, works offline and switches
   language.
5. **Accessibility, checks and PR** (10 min): AA in the 3 ambiences, dialog
   focus; lint, typecheck, test, build; open the PR (Houssem merges). *Done
   when* the PR is open and green.
6. **Bonus `temoin-2019`, then the PDF** (15 + 10 min):
   - only after `feat/data-detective` is on `main`: merge `main`, add the
     « recorded on » lines, enable `temoin-2019` (counter « / 4 »), and run
     the tests again;
   - in every case, finalize `docs/rendus/bug-matrice.md` to match what was
     built and export the PDF.

   *Done when* the PDF describes exactly the anomalies in the app.

**Estimate**: the required tasks 1–5 take **1 h 40**. The bonus takes
15 min, and the PDF 10 min (the non-devs draft it in parallel). Starting
right after PR #4 is merged, the required tasks fit before 03:30.

## Cut list (cut in this order; every cut keeps a complete message)

1. **`temoin-2019`** (the bonus): stays disabled. The 3-anomaly mapping
   still gives the full sentence, and the counter shows « / 3 ».
2. **The `/carnet` page**: the dialog shows the progress, the message, the
   clues and the found explanations instead, and the footer link opens the
   dialog.
3. **The salle-oubli card on the home page**: show it only on `/salles`
   (`rooms.mapCount` stays above it). The anomaly and its fragment stay.
4. **The « Effacer mon carnet » button.**

Pre-cut (never built): the flicker effect.

Never cut:

- the 3 required anomalies and the complete message;
- the clues and the explanations;
- the report from the page;
- `localStorage` progress (ids only), FR/EN, keyboard access;
- the PDF;
- the no-data-change guarantee and the target test.

## Risks

- **Spoilers**: no README line, and nothing in other submission texts. The
  PDF goes only through the Bug dans la matrice form and is read after
  evaluation.
- **Mistaken for real bugs**: each glitch is impossible on its face (2047; a
  sixth room that says « fermée » under « Cinq salles »; 3:07 out of 3:00;
  a 2046 witness recorded in 2019). The carnet invites the search.
- **Real content replacing the mock**: the target test fails, and the glitch
  is moved on purpose.
- **Conflicts**: `temoin-2019` waits for the Data Detective merge. For the
  rest, merge `main` before opening the PR, and keep both sides in
  `App.tsx`.
- **Gate B**: testers must know the 3:07 log line is expected.
- **Time**: 1 h 40 required. The cut list keeps a complete message at every
  step.
