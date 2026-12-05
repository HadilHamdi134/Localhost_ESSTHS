# La Traversée · Défi Getlink Eurotunnel

**Ce que c'est.** Une famille traverse la Manche en Shuttle : 35 minutes sous la mer, racontées en 3 minutes. La Traversée est une page du Musée des Mémoires du Futur (https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/traversee) : le tunnel devient un passage dans le temps. Même sans réseau, le musée reste ouvert.

**Tester en 3 minutes.**
1. Ouvrir https://p01--nuitdelinfo-2026--886fv9fqy9qm.code.run/traversee, attendre « Prêt pour le hors-ligne », puis « Lancer la traversée »  : remous, tunnel, pause en famille, contrôle britannique (le musée passe en anglais), retour.
2. Le panneau « Démo » déclenche chaque événement à la main.
3. Couper le réseau (mode avion ou DevTools → Offline) et recharger : le musée, la Traversée et le quiz marchent ; la bannière dit « Hors ligne : le musée reste ouvert ».

**Les critères.**
- **Originalité** : le tunnel est un passage dans le temps.
- **Hors connexion** : service worker et bannière réseau (en ligne, lent, hors ligne).
- **Activité familiale** : quiz bilingue de 10 questions tiré des œuvres, badge, meilleur score gardé.
- **Clarté, compréhension** : chaque événement affiche un message court, dans la langue du moment, et s'inscrit au journal.
- **Intégration** : tout vit dans le musée.

**Limites honnêtes.** Seule la traversée de 3 minutes existe. Les simulations « lent » et « hors ligne » ne changent que la bannière. Le hors-ligne demande une première visite en ligne (https). Le Vérificateur et le registre ont besoin du réseau et le disent.
