# Concept

Every UI, copy, naming and feature decision must stay consistent with this
file. Language of the UI: French (English comes later).

## One-sentence pitch

Pour les curieux d'aujourd'hui qui ne savent plus rêver le futur, **Le Musée
des Mémoires du Futur** est un musée en ligne des réalisations de l'humanité
de 2006 à 2046 qui fait suivre au visiteur des fils du temps, du passé au
futur, pour donner envie de bâtir ce futur dès maintenant, contrairement à un
catalogue d'inventions isolées ou à un article de prospective.

## Target user

Léa, 19 ans, étudiante curieuse, qui navigue sur son téléphone le soir. Elle
n'est pas spécialiste, elle cherche de l'inspiration pour un projet ou
simplement une raison d'espérer. Elle visite le musée comme on se promène dans
une exposition : sans but précis, en se laissant guider.

## The problem

« Le futur, on nous le montre en vrac : des gadgets, des alertes, des
promesses sans histoire. Je ne vois jamais d'où viennent les choses ni où
elles mènent, alors je n'y crois pas et je n'ai pas envie d'y contribuer. »
Les listes d'innovations et les articles de prospective présentent des objets
isolés, sans lien entre eux, sans mémoire et sans invitation à agir.

## What makes it different

- **Les fils du temps** : aucune œuvre n'est isolée. Chaque réalisation vient
  d'une précédente et mène à la suivante, de 2006 (histoire) à 2026
  (aujourd'hui) jusqu'à 2046 (souvenirs du futur qui s'effacent). On suit ces
  chaînes comme une visite guidée.
- **Une mémoire qui s'efface** : les œuvres après 2026 sont des souvenirs
  du futur, légèrement estompés, parce que notre mémoire de 2046 se dissipe.
- **Honnêteté radicale** : chaque œuvre porte un statut (Documenté, Projeté,
  Fiction, Non vérifié), des sources, et une origine (« collections
  insolites » : savant un peu fou, concours Lépine, hasard heureux…).
- **Obvious versions we are NOT building:**
  - Un catalogue ou tableau de bord d'innovations en liste plate.
  - Un article de science-fiction ou de prospective sans fil ni sources.

## The 30-second demo moment

Le jury ouvre la salle Numérique : une frise horizontale de 2006 à 2046, un
marqueur vertical « 2026, aujourd'hui ». À gauche, l'histoire, nette ; à
droite, les souvenirs du futur, flous et pâles. Il clique sur « Où ça mène → »
et suit la chaîne d'œuvre en œuvre, jusqu'en 2046, avec la barre de progression
de la visite. Il ressent : « ce futur se construit, et il part d'aujourd'hui ».

## Tone of voice and naming rules

- Tone: poétique, mystérieux, chaleureux.
- Voice dos: phrases courtes, images simples, vouvoiement chaleureux, urgence
  douce (« Le temps presse »), invitation à agir.
- Voice don'ts: jargon technique, ton publicitaire, fausses certitudes sur le
  futur, humour qui casse le mystère, catastrophisme.
- Naming rules: nom du produit « Le Musée des Mémoires du Futur » ; salles :
  Santé, Climat, Espace, Numérique, Société ; les parcours s'appellent « fils
  du temps » et « visite guidée » ; l'exposition temporaire « Les hasards
  heureux » ; UI en français, majuscule initiale seulement (casse de phrase).

## Visual direction

- Palette (marbre sombre, dorures et lumière de bougie) :
  - Fond (marbre noir) : `#10100F`
  - Surface (cartes, panneaux) : `#211D19`
  - Bordures / filets : `#5D4C36`
  - Texte (parchemin) : `#EFE8D8`
  - Texte atténué : `#C9BFAE`
  - Accent « aujourd'hui » (or chaud) : `#E8C486`
  - Accent « futur » (cyan pâle) : `#86D8E4`
  - Statuts : documenté `#8FD9A8`, projeté `#86D8E4`, fiction `#D9A8F0`,
    non vérifié `#F2B28C` (toujours accompagnés d'un texte)
- Typography: titres en **Cormorant Garamond** (serif d'exposition, élégant),
  texte en **Source Sans 3** (lisible), auto-hébergées via `@fontsource`.
  Corps 18 px minimum, interlignage 1,6, titres fluides (`clamp`).
- Mood: musée romain réinventé en 2046 : arches, colonnes et sculptures
  dans une archive feutrée, éclairée à la bougie, traversée de halos
  holographiques. Les ornements restent discrets et ne cachent jamais le
  contenu. Références : luxe antique, musée romain et musée du futur.

## Product principles

- We always: relier chaque œuvre à une œuvre précédente et à une suivante.
- We always: afficher le statut, l'origine et les sources de chaque œuvre.
- We always: rendre le site accessible (clavier, contraste AA, texte
  alternatif, respect de `prefers-reduced-motion`).
- We never: inventer des sources ou des URL pour des faits futurs, ni des
  fichiers audio ou des images qui n'existent pas.
- We never: cacher du contenu derrière un effet (le flou et l'opacité des
  souvenirs du futur laissent tout lisible).

## How each selected challenge serves the concept

| Challenge | How it serves the concept | Where it appears in the demo |
| --------- | ------------------------- | ---------------------------- |
| Info ou intox ? Les maths et l'IA à l'épreuve (A2TS, ESSTHS) | Le Vérificateur. Certains souvenirs rapportés de 2046 sont vrais, d'autres non : le visiteur colle un texte, des règles explicables estiment sa fiabilité (passé) ou sa plausibilité (futur), l'IA aide seulement à extraire et à expliquer. Owner : Houssem (spec : `docs/specs/verificateur.md`, à venir sur `feat/verificateur`) | Page `/verifier` avec 3 exemples en un clic (fiable, trompeur, incertain), puis `/methode` |
| curl-moi ça | Le musée répond en texte brut dans un terminal : `curl <site>` montre le musée, `curl --data-urlencode "texte=..." <site>/verifier` lance Le Vérificateur. Owner : Houssem | Un terminal à côté du navigateur |
| Data Detective | Les mêmes règles de preuve (compter les sources indépendantes, cohérence) appliquées à une œuvre du musée : « Pourquoi ce statut ? » montre les sources, la règle, trois anomalies rejouées sur une copie des données, et un journal des décisions. Owner : Hedil (spec : `docs/specs/data-detective.md`) | `/expo/regard-webb/enquete` : Un nouvel œil dans le ciel → Pourquoi ce statut ? |

## Non-goals

- Pas de comptes, de panier, de boutique ni de commentaires.
- Pas de contenu généré à la volée : chaque œuvre est écrite et sourcée.
- Le Vérificateur ne crée jamais d'œuvre : ses analyses restent « en attente » dans un registre séparé, jamais exposées comme œuvres.
- Pas de version anglaise dans cette première itération (le texte est prêt à
  être traduit via un fichier unique).
- Pas de modification du serveur depuis la feature « Museum UI ».
