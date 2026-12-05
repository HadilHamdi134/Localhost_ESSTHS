# features/verificateur

Challenge: "Info ou intox ? Les maths et l'IA à l'épreuve" (also serves
"curl-moi ça" and "Data Detective").

The code lives in **`apps/api/src/verificateur/`**, not here: `features/` is not
built or shipped in the Docker image, so the rules module has to stay in the API.
Reuse its pure API from there:

- `extract(text)` → features (sentences, mode, dates, figures, sources);
- `evaluate(features, exhibits?, mode?)` → verdict (score, level, status, hits);
- `countIndependentSources(urls)` → independent domains;
- `explainTemplate(verdict)` and `renderVerdictText(verdict)`;
- `RULES` → the rules table that `/methode` renders.

Spec: `docs/specs/verificateur.md`. Start with `AGENTS.md` and
`docs/STATUS.md` before touching it.
