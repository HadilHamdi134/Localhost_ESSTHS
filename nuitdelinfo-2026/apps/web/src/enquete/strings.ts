// French strings of the enquête, in their own file while the i18n migration
// is in progress.
export const strings = {
  pageTitle: 'Enquête',
  title: (title: string, year: number): string => `Enquête · ${title} (${year})`,
  lead: 'Peut-on faire confiance à ce statut ? Voici les preuves, la règle et trois anomalies rejouées sur une copie des données.',
  back: "← Revenir à l'œuvre",
  loading: "Chargement de l'enquête…",
  needsNetwork: "L'enquête a besoin du réseau.",
  serverError: "L'enquête n'a pas pu être chargée.",
  retry: 'Réessayer',

  resultHeading: 'Le résultat',
  resultLabel: 'Indice de preuve :',

  ruleHeading: 'La règle',

  sourcesHeading: 'Les sources',
  sourcesCaption: "Les sources de l'œuvre (données réelles du musée)",
  columns: {
    n: 'N°',
    source: 'Source',
    site: 'Site',
    checked: 'Consultée le',
    event: 'Événement',
    year: 'Année',
    contribution: 'Contribution',
  },
  noDate: 'non enregistrée',
  newTab: "(s'ouvre dans un nouvel onglet)",
  changeLabel: 'Modification sur la copie : ',

  limitsHeading: 'Limites',

  replayHeading: 'Rejouer une anomalie',
  replayHint: 'Choisissez une anomalie : elle est rejouée sur une copie des données.',
  workingCopy: 'Copie de travail : les vraies données ne changent pas',
  copyCaption: 'Les sources de la copie de travail',
  initialCard: 'Résultat initial (comptage naïf)',
  correctedCard: 'Résultat estimé après correction',
  ruleChanged: (n: number): string => `La règle n°${n} a changé le résultat`,
  ruleFixedCount: (n: number): string =>
    `La règle n°${n} a corrigé le nombre de sites ; le statut ne change pas`,
  proposed: 'Correction proposée :',

  decisionHeading: 'Votre décision',
  decisionHint: 'Choisissez une anomalie ci-dessus pour enregistrer une décision.',
  decisionFor: (title: string): string => `Pour l'anomalie : ${title}`,
  choiceLegend: 'Votre choix',
  choices: {
    accept: 'Accepter la correction proposée (les données du musée ne changent pas)',
    leave: "Laisser l'anomalie à vérifier",
  },
  reasonLabel: 'Votre raison (10 à 200 caractères)',
  reasonCounter: (n: number): string => `${n} / 200 caractères`,
  noPersonalData: "N'écrivez pas d'informations personnelles.",
  save: 'Enregistrer la décision',
  saving: 'Enregistrement…',
  saved: 'Décision enregistrée dans le journal.',
  saveNeedsNetwork: "L'enregistrement a besoin du réseau. Réessayez.",
  saveFailed: "La décision n'a pas pu être enregistrée.",

  journalHeading: 'Journal des décisions',
  journalNote: "Décisions conservées jusqu'au prochain redéploiement.",
  journalEmpty: "Aucune décision pour l'instant.",
  journalNeedsNetwork: 'Le journal a besoin du réseau.',
  journalLoading: 'Chargement du journal…',
} as const;
