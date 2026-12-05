// Terminal-only wording. Museum content (titles, texts, labels) comes from
// data.ts; only the words that exist because of the terminal live here.

export const APP_NAME = 'Le Musée des Mémoires du Futur';
export const TEMPLE_TITLE = 'LE MUSÉE DES MÉMOIRES DU FUTUR';
export const TEMPLE_CAPTION = 'Archives de l’humanité · 2006 — 2046';

/** The purpose of the app, in exactly 3 lines (Level 1). */
export const STORY_LINES = [
  "En tapant quelques mots dans le prompt d'une IA obscure, nous avons été",
  'envoyés en 2046. Nous en sommes revenus avec des souvenirs du futur.',
  'Ce musée les partage pour inspirer celles et ceux qui bâtiront ce futur.',
] as const;

export const NATIONAL_SUBJECT_LINE =
  "Sujet 2026 : le musée des réussites de l'Humanité (2006–2046). Un musée ouvert à toutes et tous : même sans navigateur, depuis un simple terminal.";

export const FADING_LINE = "Vos souvenirs du futur s'effacent. Le temps presse.";

export const TIMELINE_START = 2006;
export const TIMELINE_END = 2046;
/** Exhibits after this year are memories of the future (they fade). */
export const TODAY_YEAR = 2026;

/** The interaction example printed on the home screen and in /aide. */
export const VERIFY_EXAMPLE = 'Le premier iPhone sort en 2007.';
/** A long text for --data-urlencode (handles "&" and "+"). */
export const VERIFY_LONG_EXAMPLE =
  "Selon une etude de 2023, 40 pour cent des etudiants utilisent une IA.";
export const VERIFY_FUTURE_EXAMPLE = 'En 2040, les villes produiront leur energie.';

export const NOT_FOUND = {
  page: { title: 'CETTE SALLE EST VIDE' },
  room: { title: "CETTE SALLE N'EXISTE PAS" },
  exhibit: { title: 'CETTE ŒUVRE S’EST EFFACÉE' },
  text: "Ce souvenir s'est effacé, ou n'a jamais existé. Revenez sur vos pas.",
} as const;

export const SALLES_INTRO =
  "Chaque salle est un fil du temps : une œuvre vient d'une autre et mène à la suivante, de 2006 jusqu'à 2046.";

export const LEGEND =
  "● l'histoire, nette   ○ souvenir du futur, qui s'efface (texte estompé)";
export const FUTURE_NOTE = "≈ Un souvenir du futur : il s'estompe.";
export const NO_SOURCES = "Aucune source : ce souvenir du futur n'est pas encore documenté.";

/** Sections of /aide (plain paragraphs; the commands are in the footer). */
/** Data Detective, in /aide: one line to try, then the address. */
export const ENQUETE_AIDE = {
  heading: 'DATA DETECTIVE',
  text: (title: string): string =>
    `Essayez dans un navigateur : ${title} → Pourquoi ce statut ?`,
} as const;

/** Data Detective, as a curl screen (`/expo/:id/enquete`). */
export const ENQUETE_SCREEN = {
  lead: 'Peut-on faire confiance à ce statut ? Voici les preuves, la règle et trois anomalies rejouées sur une copie des données.',
  result: 'INDICE DE PREUVE :',
  ruleHeading: 'LA RÈGLE',
  sources: 'LES SOURCES (données réelles du musée)',
  limits: 'LIMITES',
  replay: 'Rejouer une anomalie (copie : les vraies données ne changent pas)',
  initial: 'Initial (comptage naïf)',
  corrected: (rule: number): string => `Après correction (règle ${rule})`,
  proposed: 'Correction proposée :',
  journal: (n: number): string =>
    `JOURNAL DES DÉCISIONS (${n} dernières, conservées jusqu'au prochain redéploiement)`,
  noDecision: "Aucune décision pour l'instant.",
  choices: {
    accept: 'Accepter la correction proposée',
    leave: "Laisser l'anomalie à vérifier",
  },
  /** The footer line of /expo/:id and /aide that leads here. */
  command: (title: string): string => `Essayez : ${title} → Pourquoi ce statut ?`,
} as const;

export const AIDE = {
  title: 'COMMANDES ET ASTUCES',
  tour: {
    heading: 'LA VISITE EN 2 COMMANDES',
    text: "D'abord la liste des étapes, puis la première œuvre. À chaque écran, suivez « Où ça mène → » : c'est la visite guidée, sans quitter le terminal.",
  },
  verify: {
    heading: 'VÉRIFIER UN SOUVENIR',
    text: "Donnez une phrase d'au moins 20 caractères : Le Vérificateur donne un niveau de preuve, jamais une vérité. Pour un texte long, ou avec & ou +, utilisez --data-urlencode. Ajoutez -d mode=futur pour forcer le mode futur (ou mode=passe).",
    registre:
      'Ensuite, relisez le registre dans le terminal, puis ouvrez {site}/registre dans un navigateur : le même souvenir y est.',
  },
  tips: {
    heading: 'ASTUCES',
    nocolor:
      "?nocolor=1 à la fin d'une adresse enlève toutes les couleurs. NO_COLOR est une variable de votre terminal : curl ne l'envoie jamais au serveur, d'où ?nocolor=1.",
    windows:
      "Sous Windows, utilisez curl.exe (pas l'alias curl de PowerShell). Sous Windows, si les accents s'affichent mal : chcp 65001, ou utilisez Windows Terminal.",
    browser: 'Ajoutez ?format=texte à une adresse pour voir un écran texte dans un navigateur.',
  },
} as const;
