# Bug dans la matrice · Le Musée des Mémoires du Futur

## Présentation

Le Musée des Mémoires du Futur est un musée en ligne des réalisations de l'humanité de 2006 à 2046. En tapant quelques mots dans le prompt d'une IA obscure, nous avons été envoyés vingt ans dans le futur, puis nous sommes revenus en 2026 : le musée partage ce que nous avons vu. Le visiteur suit des « fils du temps » du passé au futur, mais nos souvenirs de 2046 s'effacent, et ils ont aussi des failles.

## Nombre d'incohérences : 3

Le musée contient **3 anomalies**, cachées dans l'interface. Chacune est un élément d'apparence normale (une date, une carte, une ligne de journal) dont le contenu est impossible. Aucune ne casse l'interface et aucune ne rend faux un fait réel : elles ne touchent que la fiction du musée.

| N° | Anomalie | Forme | Page |
| -- | -------- | ----- | ---- |
| 1 | Une date de trop | contradiction dans une information affichée | salle Numérique |
| 2 | La sixième salle | incohérence visuelle | accueil et plan du musée |
| 3 | Un message de l'après | dysfonctionnement de la réalité | La Traversée |

## Anomalie 1 · « Une date de trop »

**Lieu exact.** Page `/salle/numerique` (salle Numérique), sous la frise du temps, au-dessus des boutons de navigation : une petite ligne grise en italique, encadrée de pointillés, comme un tampon d'archive. Elle n'existe que dans cette salle.

**Texte affiché.**

- FR : « Archives de la salle scellées le 4 décembre 2047. »
- EN : "Room archives sealed on 4 December 2047."

**Ce qui est incohérent.** Le musée s'arrête en 2046 (la frise va de 2006 à 2046) et nous sommes revenus en 2026. Une date en 2047 ne devrait pas exister. Le 4 décembre est la date de la nuit de l'info.

**Intention narrative.** Le cadre 2006–2046, avec le repère « 2026, aujourd'hui », est la règle la plus visible du site. Une date d'un an au-delà de ce cadre récompense celui qui lit la frise attentivement : quelqu'un a continué d'écrire nos souvenirs après notre départ.

**Comment la trouver.** Ouvrir la salle Numérique et lire la frise puis la ligne qui la suit. Indice du carnet : « Une salle semble avoir été fermée trop tard. »

## Anomalie 2 · « La sixième salle »

**Lieu exact.** Le plan du musée, sur `/` (section « Plan du musée ») et sur `/salles`. Après les cinq vraies salles (Santé, Climat, Espace, Numérique, Société), une sixième carte apparaît, juste sous la phrase « Cinq salles, cinq fils du temps. ».

**Texte affiché.**

- FR : titre « Oubli », « Là où vont les souvenirs qui s'effacent. », « Période inconnue · Salle fermée »
- EN : title "Oblivion", "Where fading memories go.", "Unknown period · Room closed"

La carte est estompée (bordure en pointillés, couleurs atténuées) et son titre n'est pas un lien : on ne peut pas y entrer, et elle dit « Salle fermée » en toutes lettres, pour ne jamais ressembler à un lien cassé.

**Ce qui est incohérent.** Le musée annonce cinq salles, le plan en montre six. La sixième n'existe pas dans les données du musée : elle n'apparaît que dans l'affichage du plan.

**Intention narrative.** L'idée centrale du site, « une mémoire qui s'efface », devient un lieu : la salle Oubli accueille les souvenirs du futur qui s'effacent. Elle n'est pas encore construite ; tant que vous vous souvenez, elle reste fermée. On ne la remarque qu'en comparant le plan et la phrase au-dessus.

**Comment la trouver.** Lire la phrase d'introduction du plan, puis compter les cartes. Indice du carnet : « Le plan et les mots semblent raconter deux histoires différentes. »

## Anomalie 3 · « Un message de l'après »

**Lieu exact.** Page `/traversee` (La Traversée), dans le « Journal de bord ». Dès que l'événement « entrée dans le tunnel » est dans le journal (à 0:41 de la traversée, ou avec le bouton « Simuler l'entrée dans le tunnel » du panneau Démo), une ligne s'ajoute juste après lui.

**Texte affiché.** Heure « 3:07 », puis :

- FR : « 📡 Message reçu : « Gardez les lumières allumées. » »
- EN : "📡 Message received: "Keep the lights on.""

**Ce qui est incohérent.** La traversée dure 3:00 (la barre de progression affiche « / 3:00 »). Cette ligne est datée 3:07, et elle arrive pendant la traversée, bien avant la fin.

**Intention narrative.** Elle relie le tunnel de la Traversée (« un passage dans le temps ») à l'histoire des glitches : dans le tunnel, le passage dans le temps s'entrouvre et un message de l'après arrive en avance. Le jury peut la voir pendant la démonstration de 3 minutes.

**Comment la trouver.** Lire le journal de bord pendant la traversée, après l'entrée dans le tunnel. Indice du carnet : « Pendant la traversée, une ligne du journal arrive trop tôt. »

## Le carnet d'enquête

Le visiteur n'est jamais piégé : les anomalies se cherchent, avec un carnet discret.

- **Bouton du pied de page** (sur toutes les pages) : « 🔍 Signaler une anomalie ». Il ouvre une boîte de dialogue : « Qu'avez-vous remarqué sur cette page ? ». Les choix sont les indices des anomalies pas encore trouvées, plus « Rien de précis pour l'instant ». Tout se fait au clavier (le focus entre dans la boîte, Échap la ferme, le focus revient au bouton).
- **Trois issues.** Si l'indice correspond à une anomalie présente sur la page, « Anomalie trouvée ! » avec l'explication et un fragment du message. Sinon, « Rien d'anormal ici… pour l'instant. Regardez encore. », sans aucune pénalité. Quand tout est trouvé : « Vous avez trouvé toutes les anomalies. », avec un lien vers le carnet.
- **Lien « Carnet d'enquête · n / 3 »** dans le pied de page, vers la page `/carnet` : progression, message révélé jusqu'ici, indices des anomalies à trouver, explications de celles qui sont trouvées, bouton « Effacer mon carnet » (avec confirmation).
- **Progression sauvegardée** sur l'appareil (`localStorage`), sous forme d'identifiants seulement : elle survit au rechargement, fonctionne hors connexion, et les textes s'affichent dans la langue choisie (français ou anglais).

**Le message révélé.** Chaque anomalie trouvée donne un fragment, toujours assemblé dans l'ordre des anomalies (pas dans l'ordre de découverte) ; les fragments manquants sont remplacés par « … ».

| Anomalie | Fragment (FR) | Fragment (EN) |
| -------- | ------------- | ------------- |
| 1 · Une date de trop | « Le futur n'est pas » | "The future is not" |
| 2 · La sixième salle | « encore » | "yet" |
| 3 · Un message de l'après | « écrit. » | "written." |

Message complet : **« Le futur n'est pas encore écrit. »** (EN : "The future is not yet written."), suivi de « À vous de l'écrire. » (EN : "It is yours to write."). C'est l'invitation du musée : bâtir ce futur dès aujourd'hui.

## Périmètre

Les anomalies sont uniquement dans l'interface web : les données réelles du musée, la version curl et les autres défis ne sont pas modifiés. Les glitches vivent dans le code d'affichage (dossier `apps/web/src/matrice/` et quelques lignes des pages concernées) ; les œuvres, leurs statuts et leurs sources ne sont jamais altérés.
