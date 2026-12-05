# Data Detective : peut-on faire confiance à ce statut ?

**Ce que nous avons construit.** Une enquête sur les preuves d'une œuvre du musée, « Un nouvel œil dans le ciel » (2021). Depuis sa page, « Pourquoi ce statut ? » montre l'Indice de preuve : 2 sites distincts → Documenté. La règle est écrite en 4 phrases et réutilise celle du Vérificateur. Pas d'IA.

**Comment le jury teste** (navigateur, sur https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run)
1. Ouvrir « Un nouvel œil dans le ciel », puis cliquer « Pourquoi ce statut ? ».
2. Lire le résultat, la règle et les 2 sources (Wikipédia, NASA).
3. Cliquer les 3 anomalies : Doublon, Manquante, Incohérente.
4. Choisir « Accepter la correction proposée », écrire une raison, enregistrer.
5. Recharger la page : la décision est toujours dans le journal.

Même enquête au terminal : `curl -s https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/expo/regard-webb/enquete`

**Les critères**
- **Sources et règle** : 2 sources réelles, la règle et ses 4 phrases, les limites.
- **Anomalie rejouée** : sur une copie des données (les vraies ne changent pas), avec l'avant et l'après. Incohérente : Documenté → À vérifier.
- **Décision, raison, journal** : la raison est nettoyée, e-mails et téléphones sont masqués, le journal est public.

**Limites, honnêtement**
- 2 sites distincts ne font pas 2 enquêtes indépendantes.
- « Documenté » veut dire : respecte la règle déclarée du musée, pas « prouvé vrai ».
- Décisions et registre sont gardés en mémoire jusqu'au prochain redéploiement.
- Une seule œuvre est auditée.
