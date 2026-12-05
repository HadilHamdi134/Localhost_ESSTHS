# Spec: Data Detective · « Peut-on faire confiance à ce résultat ? »

Owner: Hedil (she owns `apps/api/src/data.ts`, the museum routes and
`apps/api/src/curl/`) · Branch: `feat/data-detective`, from `feat/curl` (see
"Branch plan") · Status: **locked (v2, 2026-12-04)**, build not started ·
Challenge: BGH Experts & Conseils (300 €) · Target: must-have tasks done by
**02:30**, code freeze 04:00

## Goal

The museum shows a status on every exhibit. For **one** exhibit, the visitor
opens « Pourquoi ce statut ? » and sees:

- the source data;
- the rule that turns it into a result;
- three data anomalies replayed on a copy, each with the result before and
  after correction;
- a decision with its reason, kept in a « Journal des décisions ».

**The chosen result**: the « Indice de preuve » of the exhibit `regard-webb`
(« Un nouvel œil dans le ciel », salle Espace, 2021):
**2 sites distincts → Documenté**.

« Documenté » here means **"meets the museum's declared rule"**, not "proven
true". The page says so.

### What this is not

- Not **Bug dans la matrice** (narrative mysteries in the museum).
- Not **Le Vérificateur** (texts pasted by visitors, scored by rules).

Data Detective is a **data-quality audit of one existing exhibit**:

- its own page (« Enquête ») and its own words (« Indice de preuve »,
  « anomalie », « décision »);
- no AI;
- it **reuses** the Vérificateur's pure helpers `domainOf` and
  `countIndependentSources`, so the museum has one definition of "same site".

## Data change (prerequisite)

Today every documented exhibit has **one** source. Add one real, checked
source to `regard-webb`:

```ts
{
  label: 'James Webb Space Telescope (NASA)',
  url: 'https://science.nasa.gov/mission/webb/',
  date: CONSULTED,            // '2026-12-03', the consultation date
  kind: 'agence spatiale',
},
```

Checked on 2026-12-03: the page answers 200 and gives the December 2021
launch (25 December 2021, also on the French Wikipédia page).

- **Hedil** adds it to `apps/api/src/data.ts`.
- **Nour** adds the same entry to `apps/web/src/data/mockExhibits.ts`. The
  museum data still exists in two copies, and the exhibit page must show the
  same sources as the enquête.

In the shared `Exhibit` type, `sources[].date` is the consultation date. The
enquête maps it to `checkedAt`; the `Exhibit` type does not change.

## Acceptance criteria (mapped to the jury criteria)

**Integration into the national project**

- [ ] `/expo/regard-webb` shows a « Pourquoi ce statut ? » link under its
      sources, opening `/expo/regard-webb/enquete`.
- [ ] The enquête uses the museum's look and the same "same site" rule as
      the Vérificateur.
- [ ] The jury README, the demo script and `/aide` (curl) say « Essayez : Un
      nouvel œil dans le ciel → Pourquoi ce statut ? ».

**Clarity of the proof**

- [ ] The result in one line: « Indice de preuve : 2 sites distincts →
      Documenté ».
- [ ] The rule in 4 plain French sentences.
- [ ] A source table with label (link), site, « Consultée le », event and
      year, and each row's contribution (« compte » or why not).
- [ ] A « Limites » block:
  - « Deux sites différents ne garantissent pas deux enquêtes
    indépendantes : nous comptons des sites, pas des origines. »
  - « Documenté signifie : respecte la règle déclarée du musée, pas
    « prouvé vrai ». »
  - « Seule cette œuvre a été auditée pour l'instant. » (while `ENQUETE_IDS`
    has one id)

**Correctness of the effect shown**

- [ ] 3 scenarios (Doublon, Manquante, Incohérente) replay an anomaly on a
      **copy** of the data. Each shows:
  - the changed row;
  - the initial result and the result after correction, with the exact
    numbers below;
  - the rule that made the difference.
- [ ] The real data never changes: after every scenario and decision,
      `GET /api/exhibits/regard-webb` is unchanged (tested).

**The user's decision and its traceability**

- [ ] For the selected scenario, the visitor picks one of two choices, with a
      required reason of 10–200 characters (after cleaning):
  - « Accepter la correction proposée (les données du musée ne changent pas) »
  - « Laisser l'anomalie à vérifier »
- [ ] « Journal des décisions », newest first: time, scenario, choice,
      reason, and the result before → after. It is still there after a page
      reload and says « Décisions conservées jusqu'au prochain
      redéploiement. »
- [ ] Safety:
  - « N'écrivez pas d'informations personnelles. » next to the textarea;
  - at most 10 decisions per minute per IP;
  - control characters and ANSI sequences are removed;
  - e-mails and phone numbers are masked.

**Always**

- [ ] Keyboard and screen-reader friendly, AA contrast, changes marked with
      text (not colour only), works on a phone, external links have
      `rel="noopener noreferrer"`.
- [ ] `npm run lint`, `typecheck`, `test`, `build` pass.

## The rule (« Indice de preuve »)

Shown on the page exactly like this:

1. Une source compte si son adresse est valide et si sa date de consultation
   est enregistrée.
2. Plusieurs pages d'un même site comptent pour un seul site
   (fr.wikipedia.org et en.wikipedia.org → wikipedia.org).
3. Si les sources retenues donnent des années différentes pour le même
   événement, le résultat est « À vérifier ».
4. Sinon : 2 sites distincts ou plus → « Documenté » ; 1 → « À confirmer » ;
   0 → « Non vérifié ».

Precise definition (pure function `evidenceIndex`):

- **Input rows**: `{ label, url, checkedAt: string | null, event: string,
  year: number }`.
  - Built from `exhibit.sources` with `checkedAt = source.date`.
  - `event` and `year` come from the enquête definition: for
    `regard-webb`, `event: 'lancement'` and `year: 2021` on every row.
  - Only a scenario changes a row.
- **Step 1**: a row is valid if all of these hold:
  - its URL parses with protocol `http:` or `https:`, and `domainOf` is not
    null;
  - `checkedAt` is a real calendar date `YYYY-MM-DD` (it round-trips through
    `Date.UTC`, so `2026-02-30` is invalid).

  Otherwise the row's note is « adresse invalide » or « date de consultation
  manquante » (also used when the date is invalid).
- **Step 2**: valid rows go through `countIndependentSources`. A row whose
  domain was already seen gets the note « même site que la source n°{k} » and
  is not counted.
- **Step 3**: for each event, the years of the counted rows. If one event has
  more than one year, the level is `to-check`.
- **Step 4**: otherwise the level comes from `countedDomains`: 2 or more →
  `documented`, 1 → `to-confirm`, 0 → `unverified`.

**Comptage naïf** (the "initial result" of each scenario): every cited row
counts, with no check of address, date, site or year, and the step-4
thresholds are applied to `citedRows`. On the real data both counts give 2.

**Result fields**:

- `citedRows`: rows cited;
- `validRows`: rows that pass step 1;
- `countedDomains`: distinct sites after step 2.

**Sentences**:

- naive: « {citedRows} sources citées → {label} »;
- rule: « {countedDomains} sites distincts → {label} »;
- step 3: « lancement : 2021 ≠ 2022 → À vérifier ».

**Level labels** (`EvidenceLevel`):

| Level | Label |
| ----- | ----- |
| `documented` | « Documenté » |
| `to-confirm` | « À confirmer » |
| `to-check` | « À vérifier » |
| `unverified` | « Non vérifié » |

### Domains

`domainOf` keeps 3 labels for `gouv.fr`, `co.uk`, `ac.uk`, `com.tn`,
`gov.tn`.

Checked on `main`:

| URLs | Result |
| ---- | ------ |
| `data.gouv.fr`, `insee.gouv.fr` | 2 sites |
| `fr.wikipedia.org`, `en.wikipedia.org` | 1 site (`wikipedia.org`) |
| `www.bbc.co.uk`, `news.bbc.co.uk` | 1 site (`bbc.co.uk`) |
| `science.nasa.gov` | `nasa.gov` |

`org.uk` is **not** in the list, so every `*.org.uk` site counts as the single
site `org.uk`. That undercounts, which is the safe direction. The list lives
in `apps/api/src/verificateur/extract.ts` (Houssem's file, not Hedil's), so it
is not changed here; Houssem may add `org.uk` later as a one-line change.

## The 3 scenarios (exact numbers, on `regard-webb`)

Baseline (real data, after the data change):

| N° | Source | Site | Consultée le | Événement | Année | Contribution |
| -- | ------ | ---- | ------------ | --------- | ----- | ------------ |
| 1 | Télescope spatial James Webb (Wikipédia, en anglais) | wikipedia.org | 03/12/2026 | lancement | 2021 | compte |
| 2 | James Webb Space Telescope (NASA) | nasa.gov | 03/12/2026 | lancement | 2021 | compte |

Result: `citedRows` 2, `validRows` 2, `countedDomains` 2 → **2 sites
distincts → Documenté**.

| Scenario | Change on the copy | Initial (comptage naïf) | After correction (rule) | Rule | Proposed correction |
| -------- | ------------------ | ----------------------- | ----------------------- | ---- | ------------------- |
| **Doublon** · la même encyclopédie citée deux fois | Adds row 3: « Télescope spatial James-Webb (Wikipédia, en français) », `https://fr.wikipedia.org/wiki/T%C3%A9lescope_spatial_James-Webb`, 2026-12-03, lancement, 2021 (tag « ajoutée ») | 3 sources citées → Documenté | cited 3, valid 3, **2 sites distincts** → Documenté | 2 | « Compter Wikipédia une seule fois : 3 sources citées, 2 sites distincts. » |
| **Manquante** · date de consultation manquante | Row 2 (NASA) loses its `checkedAt` (tag « date de consultation supprimée ») | 2 sources citées → Documenté | cited 2, valid 1, **1 site distinct → À confirmer** | 1 | « Écarter la source tant que sa date de consultation n'est pas enregistrée. » |
| **Incohérente** · une année mal saisie | Row 2 (NASA): year wrongly recorded as **2022** for the event « lancement » (tag « année mal saisie ») | 2 sources citées → Documenté | cited 2, valid 2, 2 sites, lancement 2021 ≠ 2022 → **À vérifier** | 3 | « Corriger l'année : 2021 (lancement). 2022 correspond aux premières images, un autre événement. » |

The Incohérente scenario is a **data-entry error** in the museum's copy. The
2022 comes from the first images (12 July 2022), a different event. The page
never says that NASA contradicts itself or Wikipédia.

Each scenario:

- runs on `structuredClone` of the rows and never mutates its input;
- marks the changed row with its tag, in text;
- shows the two results side by side, then « La règle n°{n} a changé le
  résultat ». For Doublon the sentence is « La règle n°2 a corrigé le nombre
  de sites ; le statut ne change pas ».

Meaning of the two choices (neither changes the museum's data; both are
written to the journal):

- « Accepter la correction proposée (les données du musée ne changent pas) »:
  the auditor agrees with the result after correction.
- « Laisser l'anomalie à vérifier »: the anomaly stays open for a human check.

## API

Shared types first, in `packages/shared/src/enquete.ts`, re-exported from
`index.ts` and logged in `docs/STATUS.md` "Shared contract changes":

```ts
export type EvidenceLevel = 'documented' | 'to-confirm' | 'to-check' | 'unverified';
export type ScenarioId = 'doublon' | 'manquante' | 'incoherente';
export type DecisionChoice = 'accept' | 'leave';

export interface EvidenceRow {
  n: number;                  // 1-based, as shown
  label: string;
  url: string;
  domain: string | null;
  checkedAt: string | null;   // « Consultée le »
  event: string;              // 'lancement'
  year: number;
  counted: boolean;
  note: string;               // « compte », « date de consultation manquante », « même site que la source n°1 », …
  change: string | null;      // « ajoutée », « date de consultation supprimée », « année mal saisie »
}

export interface EvidenceResult {
  citedRows: number;
  validRows: number;
  countedDomains: number;
  domains: string[];
  yearsByEvent: Record<string, number[]>;
  level: EvidenceLevel;
  label: string;              // French level label
  sentence: string;           // « 2 sites distincts → Documenté »
}

export interface EnqueteScenario {
  id: ScenarioId;
  title: string;              // « Doublon »
  anomaly: string;            // « La même encyclopédie citée deux fois »
  rows: EvidenceRow[];
  initial: EvidenceResult;    // comptage naïf
  corrected: EvidenceResult;  // la règle
  rule: 1 | 2 | 3;
  correction: string;         // proposed correction, one sentence
}

export interface Enquete {
  exhibit: { id: string; title: string; year: number; status: Status };
  rule: string[];             // the 4 sentences
  limits: string[];           // the « Limites » sentences
  rows: EvidenceRow[];
  result: EvidenceResult;
  scenarios: EnqueteScenario[];
}

export interface EnqueteDecision {
  id: string;
  exhibitId: string;
  scenario: ScenarioId;
  choice: DecisionChoice;
  reason: string;             // cleaned, e-mails and phones masked
  at: string;                 // ISO 8601
  initial: { sentence: string; level: EvidenceLevel };
  corrected: { sentence: string; level: EvidenceLevel };
}
```

Routes in `apps/api/src/enquete/routes.ts`, as `registerEnqueteRoutes(app,
{ store?, adminToken?, now?, limiter? })`, registered in the `routes` hook of
`apps/api/src/index.ts`:

```
GET  /api/enquete/:id             → 200 Enquete; 404 if the exhibit has no enquête
GET  /api/enquete/:id/decisions   → 200 EnqueteDecision[] (newest first, max 50); 404 as above
POST /api/enquete/:id/decision    → 201 EnqueteDecision
       body JSON { scenario, choice, reason }   (express.json, limit 4 kb)
       400 { error } in French: scenario not defined for this exhibit,
           unknown choice, reason under 10 or over 200 characters after cleaning
       404 as above
       429 « Trop de décisions : réessayez dans une minute. » (10 per minute per IP)
```

Optional (not in the acceptance criteria; a redeploy clears the memory
anyway):

```
DELETE /api/enquete/decisions     → 204 with Authorization: Bearer $ADMIN_TOKEN; 401; 404 if unset
```

**Enquêtes and scenarios**

- Enquêtes exist only for the ids in `ENQUETES` (tonight: `regard-webb`).
  Every other exhibit returns 404, and its page shows no link.
- A decision is accepted only if its `scenario` is defined for that exhibit.

**Decision store**: `MemoryDecisionStore` (`add`, `list(exhibitId, limit)`,
`reset`), same pattern as the registre's `MemoryClaimStore`.

- At most 500 entries; when the store is full, the oldest entry is dropped.
- The store's clock and id generator are injected, so tests pass fixed
  values.

**Reason cleaning**: a pure function `cleanReason(raw)`, applied in this
order:

1. Remove ANSI escape sequences: CSI sequences (`ESC [ … final`), OSC
   sequences (`ESC ] … BEL` or `ESC \`), and lone `ESC` characters.
2. Replace newlines and tabs with a space, then remove every other control
   character (`\p{Cc}`).
3. Collapse runs of spaces and trim.
4. Mask e-mails and phone numbers with the registre's masks (`EMAIL_MASK`,
   `PHONE_MASK` from `apps/api/src/verificateur/registre.ts`).
   **If the registre is not on `main` when Hedil reaches task 4**, she
   inlines the 2 mask regexes in `enquete/clean.ts` instead of waiting (with
   a comment pointing to the registre).
5. Then the 10–200 length check.

**Rate limit**: an in-memory sliding window per IP (`req.ip`; `trust proxy` is
already on), 10 POSTs per minute. The limiter is injected for tests.

**Service worker**: `/api/enquete*` is **network only** (already in the
Getlink spec). Offline, the page says « L'enquête a besoin du réseau. »

**Pure modules** (no I/O, no clock, no randomness):

- `apps/api/src/enquete/rule.ts`: `rowsFromExhibit`, `naiveIndex`,
  `evidenceIndex`, `isCalendarDate`, `isHttpUrl`, `RULE_TEXT`, `LIMITS_TEXT`,
  `LEVEL_LABELS`.
- `apps/api/src/enquete/scenarios.ts`: `ENQUETES` (id → event, year,
  scenario definitions), `buildEnquete(exhibit): Enquete | null`.
- `apps/api/src/enquete/clean.ts`: `cleanReason`.

## Web page (`/expo/:id/enquete`)

New files only, in `apps/web/src/enquete/`:

| File | Content |
| ---- | ------- |
| `EnquetePage.tsx` | The page |
| `EvidenceLevelBadge.tsx` | The level badge |
| `strings.ts` | French strings, in their own file while Nour's i18n migration is in progress |
| `api.ts` | Fetch helpers with a 10 s timeout |
| `config.ts` | `ENQUETE_IDS = ['regard-webb']`, `hasEnquete(id)`, `enquetePath(id)`, `enqueteLinkLabel` |
| `enquete.css` | Imported by the page |

**`EvidenceLevelBadge`**: its own component and type (`EvidenceLevel`), not
`StatusBadge`, but visually consistent with it: same shape and size, and
always text plus colour. Styles in `enquete.css`:

| Level | Colour |
| ----- | ------ |
| `documented` | `#8FD9A8` |
| `to-confirm` | `#E8C486` |
| `to-check` | `#F2B28C` |
| `unverified` | `#C9BFAE` |

Each pair of text and background colours is checked to AA.

Layout, top to bottom (one column on a phone):

1. **Header**
   - Title: « Enquête · Un nouvel œil dans le ciel (2021) ».
   - Lead: « Peut-on faire confiance à ce statut ? Voici les preuves, la
     règle et trois anomalies rejouées sur une copie des données. »
   - Link: « ← Revenir à l'œuvre ».
2. **Le résultat**: « Indice de preuve : 2 sites distincts → » followed by
   the badge.
3. **La règle**: the 4 sentences as an ordered list.
4. **Les sources**: a table.
   - Caption: « Les sources de l'œuvre (données réelles du musée) ».
   - Columns: N°, Source (link, new tab, `rel="noopener noreferrer"`), Site,
     Consultée le, Événement, Année, Contribution.
   - On a narrow screen the table scrolls horizontally inside its panel.
5. **Limites**: the 3 sentences from the acceptance criteria.
6. **Rejouer une anomalie**: three buttons (Doublon, Manquante, Incohérente),
   with `aria-pressed`. The selected scenario shows, in order:
   - its anomaly sentence;
   - « Copie de travail : les vraies données ne changent pas »;
   - the table with the changed row tagged;
   - two cards side by side: « Résultat initial (comptage naïf) » and
     « Résultat estimé après correction »;
   - « La règle n°{n} a changé le résultat »;
   - the proposed correction.
7. **Votre décision** (for the selected scenario):
   - two radio buttons with the exact choice wording above;
   - a textarea « Votre raison (10 à 200 caractères) » with a live counter,
     and « N'écrivez pas d'informations personnelles. » right under it;
   - « Enregistrer la décision », disabled until the form is valid;
   - an `aria-live` confirmation.

   On errors:
   - network failure: « L'enregistrement a besoin du réseau. Réessayez. »,
     and the text is kept;
   - 429: the server's message.
8. **Journal des décisions**: « Décisions conservées jusqu'au prochain
   redéploiement. », then the decisions, newest first:
   - time (`HH:MM`, Europe/Paris), scenario, choice;
   - the reason, as plain text (React escapes it);
   - « 3 sources citées → 2 sites distincts · Documenté → Documenté ».

   When empty: « Aucune décision pour l'instant. »

### Lines for Nour (she owns `App.tsx` and `ExhibitPage.tsx`)

In `apps/web/src/App.tsx`:

```tsx
import { EnquetePage } from './enquete/EnquetePage';
```

```tsx
        <Route path="expo/:id/enquete" element={<EnquetePage />} />
```

(next to `<Route path="expo/:id" … />`).

In `apps/web/src/pages/ExhibitPage.tsx`:

```tsx
import { enqueteLinkLabel, enquetePath, hasEnquete } from '../enquete/config';
```

and at the end of the sources `<section>`, just before `</section>`:

```tsx
        {hasEnquete(exhibit.id) && (
          <p className="sources__why">
            <Link to={enquetePath(exhibit.id)}>{enqueteLinkLabel}</Link>
          </p>
        )}
```

`enqueteLinkLabel` is « Pourquoi ce statut ? ». Nour also adds the NASA source
to `mockExhibits.ts` (see "Data change"). When her i18n lands, the label
moves to `fr.ts` / `en.ts`.

## Other exhibits

`ENQUETE_IDS` stays `['regard-webb']` tonight.

- The non-dev team adds a second real source to the other documented exhibits
  as content work, in both data copies until the data has one source.
- Until an exhibit is added to `ENQUETE_IDS`, the enquête page shows « Seule
  cette œuvre a été auditée pour l'instant. »

## Visibility

- **Jury README** (Hedil, task 7), one line: « Data Detective · Essayez : Un
  nouvel œil dans le ciel → Pourquoi ce statut ? », plus the URL
  `{site}/expo/regard-webb/enquete`.
- **`/aide`** (curl, Hedil), at 80 columns:

  ```
    Essayez dans un navigateur : Un nouvel œil dans le ciel → Pourquoi ce
    statut ?
    {site}/expo/regard-webb/enquete
  ```

  If the curl screen (task 6) is built, it becomes a command:

  ```
    # Essayez : Un nouvel œil dans le ciel → Pourquoi ce statut ?
    curl -s {site}/expo/regard-webb/enquete
  ```

- **Demo script** (60 s, for the jury):
  1. Open « Un nouvel œil dans le ciel » → « Pourquoi ce statut ? ».
  2. Read the result line, the rule and the 2 sources.
  3. Click « Incohérente »: Documenté → À vérifier, and the rule n°3.
  4. Choose « Accepter la correction proposée », type a reason, save it.
  5. The decision appears in the journal; reload the page: it is still there.

## curl screen (optional bonus, task 6)

Same negotiation as `/expo/:id`: browsers get the page through the SPA
fallback, curl gets text. A pure renderer `renderEnquete(ctx, enquete,
decisions)` in `apps/api/src/curl/`.

Rules for reasons in this screen:

- the cleaned reason is printed on one logical line (no newline inside it),
  then wrapped at 80 columns by the kit;
- reasons never contain raw control characters (already removed by
  `cleanReason`).

Checked at 80 columns with a 39-character host:

```
  ENQUÊTE · UN NOUVEL ŒIL DANS LE CIEL (2021)
  ═══════════════════════════════════════════
  Peut-on faire confiance à ce statut ? Voici les preuves, la règle et trois
  anomalies rejouées sur une copie des données.

  INDICE DE PREUVE : 2 sites distincts → [ Documenté ]
  Documenté : respecte la règle déclarée du musée, pas « prouvé vrai ».

  LA RÈGLE
  1. Une source compte si son adresse est valide et si sa date de
     consultation est enregistrée.
  2. Plusieurs pages d'un même site comptent pour un seul site.
  3. Si les sources retenues donnent des années différentes pour le même
     événement : À vérifier.
  4. Sinon : 2 sites distincts ou plus, Documenté ; 1, À confirmer ;
     0, Non vérifié.

  LES SOURCES (données réelles du musée)
  1. Télescope spatial James Webb (Wikipédia, en anglais)
     wikipedia.org · consultée le 03/12/2026 · lancement : 2021 · compte
  2. James Webb Space Telescope (NASA)
     nasa.gov · consultée le 03/12/2026 · lancement : 2021 · compte

  Limite : deux sites différents ne garantissent pas deux enquêtes
  indépendantes. Nous comptons des sites, pas des origines.

── Rejouer une anomalie (copie : les vraies données ne changent pas) ──────────

  DOUBLON · la même encyclopédie citée deux fois
  + Télescope spatial James-Webb (Wikipédia, en français) · wikipedia.org
    Initial (comptage naïf)      3 sources citées       → Documenté
    Après correction (règle 2)   2 sites distincts      → Documenté

  MANQUANTE · date de consultation manquante
  ~ James Webb Space Telescope (NASA) · consultée le : (vide)
    Initial (comptage naïf)      2 sources citées       → Documenté
    Après correction (règle 1)   1 site distinct        → À confirmer

  INCOHÉRENTE · une année mal saisie
  ~ James Webb Space Telescope (NASA) · lancement : 2022 (au lieu de 2021)
    Initial (comptage naïf)      2 sources citées       → Documenté
    Après correction (règle 3)   lancement 2021 ≠ 2022  → À vérifier
    Correction proposée : corriger l'année en 2021 (lancement). 2022
    correspond aux premières images, un autre événement.

  JOURNAL DES DÉCISIONS (5 dernières, conservées jusqu'au prochain
  redéploiement)
  04/12 01:12 · Manquante · Accepter la correction proposée
    « Sans date de consultation, on ne sait pas quand la source a été lue. »

── Commandes ──────────────────────────────────────────────────────────────────
  # Revenir à l'œuvre
  curl -s {site}/expo/regard-webb
  # Toutes les commandes
  curl -s {site}/aide
```

Deciding from curl is out of scope.

## Tests (Vitest)

**Rule and scenarios** (`rule.test.ts`, `scenarios.test.ts`)

1. **Baseline**: `regard-webb` → cited 2, valid 2, counted 2, `documented`,
   sentence « 2 sites distincts → Documenté »; both rows « compte ».
2. **Doublon**: naive 3 `documented`; rule cited 3, valid 3, counted 2,
   `documented`; row 3 « même site que la source n°1 », tag « ajoutée ».
3. **Manquante**: naive 2 `documented`; rule cited 2, valid 1, counted 1,
   `to-confirm`; row 2 « date de consultation manquante ».
4. **Incohérente**: naive 2 `documented`; rule `to-check`,
   `yearsByEvent.lancement` `[2021, 2022]`; the correction sentence is the
   one above.
5. **No mutation**: the input rows (deep-frozen) and `getExhibit('regard-webb')`
   are identical after building all scenarios.
6. **Edges**:
   - 0 sources → `unverified`;
   - an uncounted duplicate with another year does not trigger rule 3;
   - `data.gouv.fr` + `insee.gouv.fr` → 2 sites (passes with the
     Vérificateur's `domainOf`, checked on `main`);
   - an **unsafe scheme** (`javascript:alert(1)`, `ftp://nasa.gov/x`) →
     « adresse invalide »;
   - an **invalid calendar date** (`2026-02-30`, `2026-13-01`, `03/12/2026`)
     → « date de consultation manquante ».

**Cleaning and decisions** (`clean.test.ts`, `routes.test.ts`)

7. **`cleanReason`**:
   - a **control-character-only** reason → empty → 400;
   - an **ANSI injection** (`"\u001b[31mrouge\u001b[0m très bien vérifié"`
     and an OSC sequence) → the escapes are gone;
   - newlines become spaces;
   - an e-mail and a phone number are masked.
8. **Decisions API**:
   - 400 on an **unknown scenario**, a scenario not defined for the
     exhibit, an unknown choice, a reason of 9 and of 201 characters after
     cleaning;
   - a valid POST returns 201 and the decision appears first in the list;
   - the list holds at most 50 decisions;
   - **full store**: the 501st decision drops the oldest;
   - the 11th POST in a minute from one IP → 429.
9. **Routes**: `GET /api/enquete/regard-webb` matches the shared type;
   `GET /api/enquete/le-prompt` and an unknown id → 404.
10. **curl** (only with task 6): every line ≤ 80 columns with the long host;
    the printed commands are added to Hedil's command sweep.

## Branch plan

- **Now**: create `feat/data-detective` from `origin/feat/curl` (it has
  `data.ts`, the museum routes and the curl kit). Never rebase.
- **When the registre is on `main`** (about 00:30) **and again when
  `feat/curl` is merged**: `git merge origin/main` into `feat/data-detective`.
- **`feat/curl` goes into `main` with a merge commit only, never squash**, so
  `feat/data-detective` (built on top of it) merges cleanly afterwards.
- Open the PR to `main` only after `feat/curl` is merged. Houssem merges.
- Hedil's curl task 4 (Level 3) comes first when the registre lands; Data
  Detective resumes after it.
- Shared files (`packages/shared`, `index.ts`) go in small separate commits,
  logged in `docs/STATUS.md`.

## Tasks (Hedil, in order)

**Must complete (target 02:30)**

1. **Rule, scenarios and data** (35 min): shared types, the NASA source in
   `data.ts`, `rule.ts`, `scenarios.ts`, tests 1–6. Send Nour her lines.
   *Done when* tests 1–6 pass with the exact numbers above.
2. **GET route** (10 min): `GET /api/enquete/:id`, registered in `index.ts`,
   test 9. *Done when* `curl -s localhost:3000/api/enquete/regard-webb`
   returns the enquête.
3. **Web page, read-only** (35 min): layout sections 1–6, `EvidenceLevelBadge`,
   `config.ts`, `strings.ts`, `api.ts`. *Done when* the page shows the
   result, the rule, the sources, the limits and the 3 scenarios with their
   numbers, on desktop and phone.
4. **Decisions API** (30 min): `cleanReason`, the store, the rate limit,
   `POST` and `GET`, tests 7–8. Use the registre's masks if they are on
   `main`, otherwise inline them. *Done when* a POST then a GET shows the
   cleaned decision, and all safety tests pass.
5. **Decision form and journal** (20 min): layout sections 7–8. *Done when* a
   decision with its reason appears in the journal and stays after a page
   reload.
7. **Deployed check and docs** (15 min), on the deployed URL:
   - **Data parity**: `/expo/regard-webb` (web page) and
     `/api/exhibits/regard-webb` show the same 2 sources.
   - The 3 scenarios and one decision in the browser.
   - The README line, the `/aide` line, `docs/STATUS.md`, and the
     `docs/CONCEPT.md` challenge row (owner Hedil, demo
     `/expo/regard-webb/enquete`).

   *Done when* all of it works on the deployed URL.

**Optional (bonus, only after task 7)**

6. **curl screen** (20 min): `renderEnquete`, the route, the command on
   `/expo/regard-webb` and `/aide`, test 10.
8. **Admin reset** (10 min): `DELETE /api/enquete/decisions` with
   `ADMIN_TOKEN`.

**Estimate**: the must-have tasks take about **2 h 25** (35 + 10 + 35 + 30 +
20 + 15). Hedil's curl task 4 also lands when the registre reaches `main`.
From a 00:15 start, that ends around 03:00, not 02:30. To reach 02:30, apply
cuts 1–3 below (about −25 min) and keep curl task 4 short. The bonus tasks
come only if task 7 is done before 03:30.

## Cut list (cut in this order, within the must-have tasks)

1. The live character counter (the server's 400 message is shown instead).
2. The side-by-side cards: stack them.
3. The horizontal-scroll table on phones: show each row as a short list.
4. The `HH:MM` Europe/Paris format: show the ISO time.

Never cut:

- the rule, the source table, the limits;
- the 3 scenarios with exact numbers;
- the decision with its reason and the journal;
- the copy-only guarantee and its test;
- the reason cleaning, the masks, the rate limit and their tests;
- the data-parity check.

Out of scope tonight: deciding from curl, enquêtes on other exhibits,
persistence across redeploys, AI.

## Risks

- **Museum data in two copies** (`data.ts` and Nour's `mockExhibits.ts`): the
  NASA source must be in both, or the exhibit page and the enquête disagree.
  The task-7 parity check catches it. Fixed for good by the single-source
  decision planned around 01:00.
- **Overclaiming**: two sites are not two independent investigations, and
  « Documenté » is not "true". The « Limites » block says both.
- **Other documented exhibits have one source**: the rule would call them « À
  confirmer » while the museum says « Documenté ». Tonight only `regard-webb`
  has an enquête and a link.
- **Memory store**: decisions are lost on redeploy, and the page says so. Do
  not deploy after the jury's decisions.
- **Public journal**: personal data and injection are handled by the warning,
  the cleaning, the masks, React escaping, the one-line curl rendering, the
  rate limit and the capped store.
- **Branch dependency**: if `feat/curl` slips, the PR waits. Tasks 1–3 do not
  depend on the registre, and task 4 can inline the masks.
- **Time**: about 2 h 25 of must-have work against the 02:30 target. The cut
  list and the 04:00 freeze are the buffer.
- **Offline**: the enquête is network only, and the page says so.
