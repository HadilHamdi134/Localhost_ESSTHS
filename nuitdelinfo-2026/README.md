# Nuit de l'Info 2026: starter

Generic skeleton: one Node service, one URL. Browsers get the React app, curl
gets plain text, both from the same data.

## Run

Requires Node.js >= 22.

```bash
npm install
npm run dev        # API :3000 + web :5173 (open http://localhost:5173)
```

Production-like, single service on one URL:

```bash
npm run build
npm start          # http://localhost:3000
curl http://localhost:3000/            # plain text
curl http://localhost:3000/api/logs    # in-memory error log (JSON)
```

Optional config: copy `.env.example` to `.env` (`PORT`, `NODE_ENV`).

## Docker / deployment

The app is one always-on Node service (API + built frontend) listening on
`0.0.0.0:$PORT` (default 3000). Platforms like Northflank or Railway can build
the `Dockerfile` from the `main` branch and give an HTTPS URL.

```bash
docker build -t nuitdelinfo .
docker run --rm -p 3000:3000 nuitdelinfo
```

- Required env var in production: `PUBLIC_URL` (https address of the site, no path, no trailing `/`): the server refuses to start without it. Optional: `PORT`, `ADMIN_TOKEN` (admin resets), `AI_API_KEY` / `AI_MODEL` / `AI_BASE_URL`. See `.env.example`.
- Health check: `GET /health` returns `{"status":"ok"}`.
- Content negotiation only uses the `Accept` header, so it also works behind a
  reverse proxy (`trust proxy` is set to 1).

Test the deployed URL (plain text for curl, 10 s limit):

```powershell
curl.exe -sL --max-time 10 https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run
```

## curl-moi ça : visiter le musée dans un terminal

Sous Windows, utilisez `curl.exe`. Sous Windows, si les accents s'affichent
mal : chcp 65001, ou utilisez Windows Terminal. Ajoutez `?nocolor=1` pour un
texte sans couleurs. En production, la variable `PUBLIC_URL` (adresse https du
site, sans chemin ni `/` final) est obligatoire : elle sert aux commandes
affichées. Le site déployé : https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run.

```sh
# Accueil : l'histoire, le plan, les commandes
curl -sL --max-time 10 https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run

# Parcours
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/salles                  # le plan du musée
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/salle/numerique         # un fil du temps 2006 → 2046
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/expo/le-nuage           # une œuvre, puis suivez « Où ça mène → »
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/visite                  # la visite guidée complète

# Interaction : vérifier un souvenir, puis le retrouver au registre
curl -s --data-urlencode "texte=Selon une etude de 2023, 40 pour cent des etudiants utilisent une IA." https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/verifier
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/registre                # il est là…
# … et aussi sur https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/registre dans un navigateur

# Comment ça marche
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/methode
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/aide
```

### Contrôler le site déployé

Le script lance le vrai `curl` (`curl.exe` sous Windows) avec les commandes de
cette section et de Data Detective, chacune avec `--max-time 10`. Il vérifie :
statut 200, moins de 10 s, aucune balise HTML, au plus 80 colonnes (sauf une
adresse seule et la commande `POST /verifier`). Il écrit tout dans
`docs/curl-transcript.txt` et sort avec le code 1 au moindre échec.

```sh
node scripts/curl-check.mjs https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run
node scripts/curl-check.mjs http://localhost:3000   # après npm run build && npm start
```

Attention : le `POST /verifier` ajoute une vraie entrée au registre public, à
vider avant le jury. Le script n'enregistre jamais de décision Data Detective.

## Data Detective : peut-on faire confiance à ce statut ?

Data Detective · Essayez : Un nouvel œil dans le ciel → Pourquoi ce statut ?
Une enquête sur les preuves d'une œuvre : la règle, les sources, trois
anomalies rejouées sur une copie des données, et un journal des décisions.

- Dans un navigateur : `https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/expo/regard-webb/enquete`
- Dans le terminal : `curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/expo/regard-webb/enquete`
- Les données : `curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/api/enquete/regard-webb`
- Les décisions sont gardées en mémoire jusqu'au prochain redéploiement.

## Quality

```bash
npm run lint
npm run typecheck
npm test           # Vitest + coverage report in ./coverage
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck, test with coverage and
build on every push and PR. See `AGENTS.md` for structure and conventions, and
`docs/specs/TEMPLATE.md` to write a feature spec.
