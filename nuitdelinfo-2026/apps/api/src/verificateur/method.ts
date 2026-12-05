// GET /api/methode: the rules, thresholds and limits, rendered from RULES so
// the page cannot drift from the code.
import type { MethodInfo } from '@app/shared';
import { RULES, THRESHOLDS } from './rules.js';
import { DEMOS } from './demos.js';

export function getMethodInfo(model: string | null = null): MethodInfo {
  return {
    rules: RULES.map((rule) => ({ ...rule })),
    thresholds: {
      past: { ...THRESHOLDS.past },
      future: { ...THRESHOLDS.future },
    },
    model,
    aiCallsPerAnalysis: { web: 1, curl: 0 },
    dataHandling: [
      'Le texte que vous collez sera envoyé à Groq pour l\'analyse IA (sauf ' +
        'exemples et curl). N\'y mettez pas d\'informations personnelles.',
      'Une requête à Groq par analyse web en JSON : aucune en curl, aucune ' +
        'pour les 4 exemples (cache).',
      'L\'assistance IA est séparée : elle propose des affirmations à ' +
        'vérifier, et les règles ne la relisent jamais.',
      'Le registre ne gardera qu\'un extrait de 120 caractères, e-mails et ' +
        'téléphones masqués, jamais le texte complet.',
      'Le registre est consultable sur /registre (web et curl), séparé des ' +
        'œuvres du musée : il ne mène jamais vers /expo.',
      'Le registre sera effacé après le 11 décembre 2026.',
      `Les ${DEMOS.length} exemples de démonstration ne sortent jamais du ` +
        'serveur et ne sont jamais enregistrés.',
    ],
    limits: [
      'Extraction par expressions régulières : la négation et l\'ironie lui ' +
        'échappent (« ce n\'est pas prouvé » déclenche quand même W1).',
      'Nous n\'ouvrons jamais les liens cités : deux liens ajoutés suffisent à ' +
        'faire monter le niveau.',
      'Les marqueurs de futur en -ra / -ront peuvent se tromper : notre liste ' +
        'd\'exceptions est incomplète.',
      'Nous ne connaissons que les œuvres du musée : la comparaison avec les ' +
        'œuvres (C2, F1) arrive à une tâche suivante.',
      'Le registre est en mémoire : il est perdu au redémarrage et limité à ' +
        'une instance.',
      'L\'assistance IA ne dit jamais si un texte est vrai ou faux, et un ' +
        'délai de 6 s peut la rendre indisponible.',
    ],
  };
}
