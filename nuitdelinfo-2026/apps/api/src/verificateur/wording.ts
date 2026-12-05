// Every sentence shown with a result, in one place (web and curl read these).
import type { AnalysisStatus, Level, Mode } from '@app/shared';

export const LEVEL_LABELS: Record<Level, string> = {
  low: 'faible',
  medium: 'moyen',
  high: 'élevé',
};

export const MODE_LABELS: Record<Mode, string> = {
  past: 'passé',
  future: 'futur',
};

export const STATUS_LABELS: Record<AnalysisStatus, string> = {
  unverified: 'Non vérifié',
  projected: 'Projeté',
};

export const WARNING_SENTENCE =
  'Un niveau de preuve faible ne veut pas dire faux : cela veut dire que le ' +
  'texte ne donne pas de quoi le vérifier.';

export const HIGH_LEVEL_SENTENCE =
  "Un niveau élevé ne veut pas dire vrai : nous n'ouvrons pas les liens.";

export const DISCLAIMER =
  'Évaluation fondée sur des règles, pas une probabilité de vérité.';

export const MIXED_MESSAGE =
  'Le texte mélange passé et futur : vérifiez chaque partie séparément.';

export const NO_DATE_MESSAGE =
  "Aucune date : nous avons supposé qu'il s'agit du passé.";

export const OPINION_MESSAGE =
  'Une partie du texte est une opinion : elle ne se vérifie pas.';

export const C3_MESSAGE =
  'Pourcentage supérieur à 100 % : vérifiez de quoi il s\'agit.';

export const NOT_CHECKED_LINKS =
  "Nous n'ouvrons pas les liens : nous ne savons pas s'ils existent ni ce " +
  'qu\'ils disent.';

export const NOT_CHECKED_WORLD =
  'Nous ne connaissons que les œuvres du musée, pas le reste du monde.';

export const FUTURE_NOT_CHECKED =
  'Le futur ne se vérifie pas : seulement sa plausibilité.';

/** The two sentences shown with every result and on /methode. */
export const SENTENCES: string[] = [WARNING_SENTENCE, HIGH_LEVEL_SENTENCE];
