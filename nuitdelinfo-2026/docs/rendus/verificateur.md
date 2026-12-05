# Le Vérificateur · Défi A2TS « Info ou intox ? »

**Ce que c'est.** Le Vérificateur (https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/verifier) est l'atelier du Musée des Mémoires du Futur. Chaque œuvre du musée porte un statut (documenté, projeté, fictionnel). Le Vérificateur applique la même exigence à n'importe quel texte. Il ne dit pas « vrai » ou « faux » : il dit quelle **preuve** le texte donne, et ce qui aiderait à le vérifier.

**Tester en 3 minutes.**
1. Ouvrir https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/verifier et cliquer sur les 4 exemples : « fiable » (niveau élevé), « trompeur » (faible), « incertain » (moyen), « futur » (moyen).
2. Coller un texte libre.
3. En terminal : `curl --data-urlencode "texte=..." https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/verifier`.

**La méthode.**
- **Des règles déterministes.** Le même texte donne toujours le même résultat.
- **Deux modes, détectés phrase par phrase.**
  - **Passé : niveau de preuve.** On gagne des points avec des sources indépendantes et des dates précises. On en perd avec des mots absolus, un ton sensationnel, des sources vagues ou des chiffres sans origine.
  - **Futur : plausibilité.** On gagne des points avec un mécanisme expliqué ou une projection nommée. On en perd avec une certitude sur l'avenir.
- **L'incertitude est visible** : des seuils publics, les règles déclenchées, « Ce qui aiderait » et « Ce que nous n'avons pas pu vérifier ».

**L'IA (Groq).**
- Dans un panneau séparé, elle découpe le texte en affirmations à vérifier.
- Elle ne lit jamais le verdict et ne le change jamais.
- Sans IA (panne ou curl), le verdict reste identique.

**Limites honnêtes.**
- Nous n'ouvrons pas les liens.
- Plusieurs sites ne sont pas forcément des sources indépendantes.
- Les expressions régulières ratent la négation et l'ironie.
- C'est un barème, pas une probabilité de vérité.

Présentation complète : https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/methode
