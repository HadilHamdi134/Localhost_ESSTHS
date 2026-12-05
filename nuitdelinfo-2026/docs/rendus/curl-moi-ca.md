# curl-moi ça : le musée dans un terminal

**Ce que nous avons construit.** Le Musée des Mémoires du Futur (2006–2046) se visite aussi sans navigateur : le même serveur répond en texte, en couleurs ANSI, à `curl`. Le sujet 2026, un musée ouvert à toutes et tous, devient concret : un simple terminal suffit.

**Comment le jury teste** (sous Windows : `curl.exe`)

```sh
curl -sL --max-time 10 https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/salles
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/expo/le-nuage
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/visite
curl -s --data-urlencode "texte=Selon une etude de 2023, 40 pour cent des etudiants utilisent une IA." https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/verifier
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/registre
curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/aide
```

**Les 4 niveaux**
1. **Accueil** : `/` en texte seul, nom, 3 lignes, sujet national, 5 commandes au plus, 80 colonnes, aucune balise HTML.
2. **Parcours** : salles, fils du temps, œuvres, visite guidée ; chaque écran finit par « Commandes », « D'où ça vient » et « Où ça mène » ; 404 en texte.
3. **Interaction** : `/verifier` enregistre l'affirmation ; elle apparaît dans `/registre`, au terminal et dans le navigateur.
4. **Panache** : palette ANSI, cadres, temple en Unicode, barre de progression, souvenirs du futur estompés (○), badges écrits en toutes lettres, `?nocolor=1`.

**Limites, honnêtement**
- 2 sites distincts ne font pas 2 enquêtes indépendantes.
- « Documenté » veut dire : respecte la règle déclarée du musée, pas « prouvé vrai ».
- Le registre est gardé en mémoire jusqu'au prochain redéploiement.
- Une seule œuvre est auditée (Data Detective).
