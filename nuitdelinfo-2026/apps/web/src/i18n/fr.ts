import type {
  AiClaim,
  AnalysisStatus,
  Level,
  Mode,
  Origin,
  RoomId,
  Status,
} from '@app/shared';
import type { EventId, Lang } from '../traversee/engine';
import type { GlitchId } from '../matrice/glitches';

// All UI text lives here (French). English will be added later.

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export const fr = {
  lang: 'fr' as Lang,
  siteName: 'Le Musée des Mémoires du Futur',
  siteShort: 'Mémoires du Futur',
  skipToContent: 'Aller au contenu',
  pageTitle: (title: string) => `${title} · Le Musée des Mémoires du Futur`,
  nav: {
    label: 'Navigation principale',
    home: 'Accueil',
    map: 'Plan du musée',
    tour: 'Visite guidée',
    ephemeral: 'Exposition éphémère',
    verifier: 'Le Vérificateur',
    traversee: 'La Traversée',
  },
  langToggle: {
    hint: 'passer le site en anglais',
  },
  footer: {
    line: "Vos souvenirs du futur s'effacent. Le temps presse.",
    credit: 'Nuit de l\'Info 2026',
  },
  network: {
    online: 'Connecté · Le serveur est accessible',
    slow: 'Connexion lente',
    offline: 'Hors ligne : le musée reste ouvert',
    simulatedSuffix: ' (simulation)',
  },
  pwa: {
    preparing: 'Préparation du mode hors ligne…',
    ready: 'Prêt pour le hors-ligne',
    unsupported: 'Mode hors ligne indisponible sur ce navigateur',
    updateAvailable: 'Une nouvelle version du musée est disponible',
    reload: 'Recharger',
  },
  traversee: {
    title: 'La Traversée',
    intro:
      'Une famille traverse la Manche en Shuttle : 35 minutes sous la mer résumées en 3 minutes. Le tunnel est un passage dans le temps : même sans réseau, le musée reste ouvert.',
    start: 'Lancer la traversée',
    stop: 'Arrêter la traversée',
    restart: 'Recommencer',
    progressLabel: 'Progression de la traversée',
    tunnelIndicator: '🌑 Mode tunnel',
    logTitle: 'Journal de bord',
    logEmpty: 'Aucun événement pour l’instant. Lancez la traversée pour commencer.',
    summaryTitle: 'Traversée terminée',
    summaryText:
      'Vous êtes revenus en 2026. Ce que vous avez vu en 2046 dépend de ce que nous construirons dès aujourd’hui.',
    quizLink: 'Jouer au quiz en famille',
    pauseTitle: 'Pause en famille',
    pauseClose: 'Fermer',
    events: {
      depart:
        'La traversée commence : 35 minutes sous la Manche… et vingt ans de souvenirs.',
      remous: '🌊 Remous ! Accrochez-vous : les souvenirs tanguent.',
      tunnel:
        '🌑 Entrée dans le tunnel. Les lumières baissent. Si le réseau disparaît, le musée continue.',
      pause:
        '🎲 Pause en famille ! Combien de souvenirs du futur avez-vous retenus ?',
      controle: '🇬🇧 British border control. Le musée passe en anglais.',
      retour: '🇫🇷 Retour côté français. Le musée reparle français.',
      sortie:
        'Sortie du tunnel. Vous revenez en 2026 : à vous de construire la suite.',
    },
    demo: {
      title: 'Démo',
      events: {
        depart: 'Simuler le départ',
        remous: 'Simuler les remous',
        tunnel: 'Simuler l’entrée dans le tunnel',
        pause: 'Simuler la pause en famille',
        controle: 'Simuler le contrôle britannique',
        retour: 'Simuler le retour côté français',
        sortie: 'Simuler la sortie du tunnel',
      } satisfies Record<EventId, string>,
      slow: 'Simuler une connexion lente (simulation)',
      offline: 'Simuler le mode hors ligne (simulation)',
      real: 'Réseau réel',
      reset: 'Réinitialiser la traversée',
      help:
        'La simulation ne change que la bannière réseau. Pour tester le vrai mode hors ligne : mode avion ou DevTools → Offline.',
    },
  },
  quiz: {
    title: 'Quiz en famille',
    intro: 'Dix questions pour garder vivants les souvenirs du musée.',
    back: 'Retour à La Traversée',
    questionYear: (title: string) => `En quelle année situe-t-on « ${title} » ?`,
    questionRoom: (title: string) => `Dans quelle salle se trouve « ${title} » ?`,
    questionEra: (title: string) => `« ${title} » : déjà arrivé ou souvenir du futur ?`,
    past: "Jusqu’à 2026 : déjà arrivé",
    future: 'Après 2026 : souvenir du futur',
    progress: (current: number, total: number) => `Question ${current} / ${total}`,
    correct: 'Bravo !',
    incorrect: (answer: string) => `Presque : c’était ${answer}.`,
    next: 'Question suivante',
    score: (score: number, total: number) => `Votre score : ${score} / ${total}`,
    badgeApprentice: 'Apprenti·e du temps',
    badgeKeeper: 'Gardien·ne des souvenirs',
    badgeMemory: 'Mémoire du futur',
    bestScore: (score: number) => `Votre meilleur score : ${score}`,
    replay: 'Rejouer',
    empty: 'Le musée est vide pour le moment. Revenez bientôt.',
  },
  home: {
    title: 'Accueil',
    eyebrow: 'Archives de l’humanité · 2006 — 2046',
    story: [
      "En tapant quelques mots dans le prompt d'une IA obscure, nous avons été envoyés vingt ans dans le futur.",
      "Nous y avons vu les inventions, les découvertes et les innovations de 2046, puis nous sommes revenus en 2026.",
      "Ce musée partage ce que nous avons vu, pour inspirer celles et ceux qui bâtiront ce futur dès aujourd'hui.",
    ],
    fading: "Vos souvenirs du futur s'effacent. Le temps presse.",
    start: 'Commencer la visite',
    mapHeading: 'Plan du musée',
    mapIntro: 'Cinq salles, cinq fils du temps. Choisissez celui que vous voulez suivre.',
    ephemeralKicker: 'Exposition éphémère',
    ephemeralTitle: 'Les hasards heureux',
    ephemeralText:
      "Des découvertes que personne n'avait prévues. Elles ne resteront pas longtemps : les souvenirs s'effacent.",
    ephemeralCta: "Entrer dans l'exposition",
  },
  rooms: {
    title: 'Plan du musée',
    intro:
      "Chaque salle est un fil du temps : une œuvre vient d'une autre et mène à la suivante, de 2006 jusqu'à 2046.",
    enter: 'Entrer dans la salle',
    count: (n: number) => (n === 1 ? '1 œuvre' : `${n} œuvres`),
    period: (from: number, to: number) => (from === to ? `${from}` : `${from} → ${to}`),
    periodLabel: 'Période',
    mapLabel: 'Liste des salles',
    mapCount: 'Cinq salles, cinq fils du temps.',
  },
  roomNames: {
    sante: 'Santé',
    climat: 'Climat',
    espace: 'Espace',
    numerique: 'Numérique',
    societe: 'Société',
  } satisfies Record<RoomId, string>,
  roomBlurb: {
    sante: "Soigner, comprendre le vivant, réparer les corps et les esprits.",
    climat: "Habiter la Terre sans l'épuiser : les gestes, les accords, les rêves.",
    espace: "Lever les yeux, repartir, remonter la lumière jusqu'à ses origines.",
    numerique: "Du nuage aux machines qui parlent, jusqu'à une mémoire que l'on partage.",
    societe: "Vivre ensemble autrement : voisins, villes, communs et hasards heureux.",
  } satisfies Record<RoomId, string>,
  room: {
    notFoundTitle: 'Salle introuvable',
    timelineLabel: (room: string) => `Fil du temps, salle ${room}`,
    todayLabel: "2026, aujourd'hui",
    historyLegend: 'Avant 2026 : l\'histoire, nette et documentée.',
    futureLegend: "Après 2026 : des souvenirs du futur, qui s'effacent peu à peu.",
    startThread: 'Suivre le fil depuis le début',
    nextRoom: (name: string) => `Salle suivante : ${name}`,
    backToMap: 'Retour au plan du musée',
    timelineScale: 'Échelle de temps de 2006 à 2046',
    openExhibit: 'Voir l\'œuvre',
  },
  exhibit: {
    year: 'Année',
    room: (name: string) => `Salle ${name}`,
    origin: 'Origine',
    sources: 'Sources',
    noSources: "Aucune source : ce souvenir du futur n'est pas encore documenté.",
    sourceNewTab: '(s\'ouvre dans un nouvel onglet)',
    enqueteLink: 'Pourquoi ce statut ?',
    witness: 'Témoignage',
    witnessBy: (name: string) => `${name} raconte`,
    transcript: 'Transcription',
    audioFallback: "Votre navigateur ne peut pas lire cet enregistrement. Lisez la transcription.",
    placeholderAlt: (title: string) => `Illustration à venir : ${title}`,
    futureNote: "Un souvenir du futur : il s'estompe.",
    previous: "← D'où ça vient",
    next: 'Où ça mène →',
    nextRoom: 'Salle suivante →',
    startOfThread: 'Début du fil du temps',
    endTour: 'Terminer la visite →',
    nextRoomHint: (name: string) => `Salle ${name}`,
    tourStep: (index: number, total: number) => `Étape ${index} / ${total} de la visite`,
    tourProgress: 'Progression de la visite',
    navLabel: 'Parcourir le fil du temps',
    backToRoom: 'Voir toute la salle',
  },
  tourEnd: {
    title: 'Fin de la visite',
    text: [
      "Vous avez suivi tous les fils du temps, du passé jusqu'en 2046.",
      "Ce que nous avons vu s'efface déjà. Ce qui existera dépend de ce que vous construirez maintenant.",
    ],
    again: 'Recommencer la visite',
    map: 'Revoir le plan du musée',
  },
  ephemeral: {
    title: 'Les hasards heureux',
    badge: 'Exposition temporaire',
    notice: "Cette exposition ne reste pas : elle s'efface avec nos souvenirs.",
    intro:
      "Une découverte n'est pas toujours cherchée. Voici les œuvres nées d'une rencontre, d'une erreur, d'un détour.",
    listLabel: 'Œuvres de l\'exposition',
    empty: "Aucune œuvre pour l'instant.",
  },
  notFound: {
    title: 'Page introuvable',
    heading: 'Cette salle est vide',
    text: "Ce souvenir s'est effacé, ou n'a jamais existé. Revenez sur vos pas.",
    home: "Retour à l'accueil",
    map: 'Voir le plan du musée',
  },
  verificateur: {
    colon: ' : ',
    navTitle: 'Le Vérificateur',
    intro:
      'Certains souvenirs rapportés de 2046 sont vrais, d\'autres non. Collez ' +
      'un texte : nous cherchons les indices.',
    label: 'Le texte à vérifier',
    placeholder: 'Collez ici le souvenir à vérifier (20 à 2000 caractères).',
    submit: 'Vérifier',
    busy: 'Vérification…',
    examples: 'Exemples',
    result: 'Résultat',
    levelLabel: 'Niveau de preuve',
    modeLegend: 'Ce texte parle…',
    pastOption: 'du passé',
    futureOption: 'du futur',
    detected: 'mode détecté',
    chosen: 'mode choisi par vous',
    sources: (count: number) => `Sources citées : ${count} (non contrôlées)`,
    rules: 'Règles déclenchées',
    noRules: 'Aucune règle déclenchée.',
    toHelp: 'Ce qui aiderait',
    notChecked: "Ce que nous n'avons pas pu vérifier",
    methodLink: 'Comment marche le Vérificateur ?',
    verifierLink: 'Le Vérificateur',
    required: 'Le texte doit faire entre 20 et 2000 caractères.',
    tooMany: 'Trop de vérifications : réessayez dans une minute.',
    unavailable: 'Le serveur ne répond pas pour l\'instant. Réessayez.',
    offline:
      'La vérification a besoin du réseau. Réessayez quand la connexion ' +
      'revient.',
    retry: 'Réessayer',
    loading: 'Chargement…',
    warningSentence:
      'Un niveau de preuve faible ne veut pas dire faux : cela veut dire que ' +
      'le texte ne donne pas de quoi le vérifier.',
    highLevelSentence:
      "Un niveau élevé ne veut pas dire vrai : nous n'ouvrons pas les liens.",
    disclaimer:
      'Évaluation fondée sur des règles, pas une probabilité de vérité.',
    method: {
      title: 'Comment marche le Vérificateur ?',
      intro:
        'Un niveau de preuve, jamais une vérité : les règles décident seules, ' +
        "l'IA n'influence jamais le résultat.",
      detection: 'Deux modes, et comment ils se détectent',
      rules: 'Règles et points',
      pastGroup: 'Règles du passé (niveau de preuve)',
      futureGroup: 'Règles du futur (plausibilité)',
      thresholds: 'Seuils',
      ai: 'Assistance IA',
      data: 'Données',
      curl: 'En curl',
      limits: 'Limites connues',
      dashboard: 'Tableau de bord',
      noModel: 'aucun pour l\'instant',
      detectionText:
        "Une année après 2026 = futur, quelle que soit la conjugaison. Sans année, seuls les marqueurs de futur comptent (sera, va, d'ici, prévu, devrait, -ra / -ront) : le conditionnel (-rait) n'en est pas un. Une année avant 2020 et une phrase au futur : le texte mélange les deux. Les années 2020–2026 comptent comme une étape d'aujourd'hui.",
      thresholdsPast: (low: string | number, medium: string | number, high: string | number) =>
        `Passé : faible ${low}, moyen ${medium}, élevé ${high}.`,
      thresholdsFuture: (low: string | number, medium: string | number, high: string | number) =>
        `Futur : faible ${low}, moyen ${medium}, élevé ${high}.`,
      aiText: (model: string, web: number, curl: number) =>
        `L'IA propose seulement des affirmations à vérifier, dans un panneau séparé : elle ne lit jamais le verdict et ne le change jamais. Modèle : ${model}. Appels par analyse : ${web} sur le web, ${curl} en curl.`,
      errorFallback: 'Erreur',
    },
    registreBlurb: "les analyses en attente, sous forme d'extrait.",
    levelLabels: {
      low: 'faible',
      medium: 'moyen',
      high: 'élevé',
    } satisfies Record<Level, string>,
    modeLabels: {
      past: 'passé',
      future: 'futur',
    } satisfies Record<Mode, string>,
    registre: {
      navTitle: 'Registre',
      intro:
        'Chaque analyse non-démonstration est en attente, sous forme ' +
        "d'extrait : jamais le texte complet.",
      temporary: 'Registre temporaire (non conservé au redémarrage).',
      separate: 'Séparé des œuvres du musée : aucun lien vers /expo.',
      empty: "Aucune analyse enregistrée pour l'instant.",
      pending: 'En attente',
      channel: { web: 'web', curl: 'curl' },
      times: (count: number) => (count > 1 ? `${count} fois` : '1 fois'),
      date: (iso: string) => {
        const date = new Date(iso);
        return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('fr-FR');
      },
      rules: 'Règles',
      resetHint:
        'Effacement administrateur : DELETE /api/registre avec ADMIN_TOKEN.',
      loadError: "Le registre ne répond pas pour l'instant.",
      loading: 'Chargement du registre…',
      statusLabels: {
        unverified: 'Non vérifié',
        projected: 'Projeté',
      } satisfies Record<AnalysisStatus, string>,
    },
    ai: {
      title: 'Assistance IA',
      label: "Proposé par l'IA, n'influence pas le résultat",
      off: "L'assistance IA n'est pas configurée : analyse par règles seules.",
      cached: "Proposé par l'IA (exemple, mis en cache).",
      unavailable: 'IA indisponible : analyse par règles uniquement',
      busy: "L'IA réfléchit…",
      none: "Aucune affirmation proposée pour l'instant.",
      toCheck: 'À vérifier',
      kind: {
        fact: 'fait',
        forecast: 'prévision',
        opinion: 'opinion',
      } satisfies Record<AiClaim['kind'], string>,
    },
  },
  matrice: {
    footer: {
      report: 'Signaler une anomalie',
      notebook: (n: number, total: number) => `Carnet d'enquête · ${n} / ${total}`,
    },
    dialog: {
      title: "Qu'avez-vous remarqué sur cette page ?",
      legend: 'Ce que vous avez remarqué',
      nothingOption: "Rien de précis pour l'instant",
      submit: 'Signaler',
      close: 'Fermer',
      chooseOne: 'Choisissez une option.',
      foundTitle: 'Anomalie trouvée !',
      fragmentLabel: 'Fragment du message',
      nothing: "Rien d'anormal ici… pour l'instant. Regardez encore.",
      again: 'Signaler autre chose',
      allFound: 'Vous avez trouvé toutes les anomalies.',
      toNotebook: "Voir le carnet d'enquête",
      colon: ' : ',
    },
    carnet: {
      title: "Carnet d'enquête",
      intro:
        'Les souvenirs rapportés de 2046 ont des failles. Des anomalies se cachent dans le musée. Trouvez-les, puis signalez-les depuis la page où elles apparaissent.',
      progress: (n: number, total: number) => `${n} / ${total} anomalies trouvées`,
      messageTitle: 'Le message de 2046',
      complete: "À vous de l'écrire.",
      listLabel: 'Les anomalies',
      unfound: (k: number) => `Anomalie n°${k} · À trouver`,
      found: (name: string) => `✓ Trouvée · ${name}`,
      where: 'Où',
      reset: 'Effacer mon carnet',
      resetTitle: 'Effacer le carnet ?',
      resetText: 'Vos anomalies trouvées seront oubliées sur cet appareil.',
      resetConfirm: 'Oui, effacer',
      resetCancel: 'Non, garder',
    },
    stamp: 'Archives de la salle scellées le 4 décembre 2047.',
    closedRoom: {
      title: 'Oubli',
      blurb: "Là où vont les souvenirs qui s'effacent.",
      meta: 'Période inconnue · Salle fermée',
    },
    signalLine: {
      time: '3:07',
      text: '📡 Message reçu : « Gardez les lumières allumées. »',
    },
    recorded: (date: string) => `Témoignage recueilli le ${date}.`,
    fragments: {
      futur: 'Le futur',
      nestPas: "n'est pas",
      futurNestPas: "Le futur n'est pas",
      encore: 'encore',
      ecrit: 'écrit.',
    },
    glitches: {
      'archives-2047': {
        name: 'Une date de trop',
        where: 'Salle Numérique, sous la frise du temps',
        clue: 'Une salle semble avoir été fermée trop tard.',
        explanation:
          "Le musée s'arrête en 2046, et nous sommes revenus en 2026. Pourtant, les archives de la salle Numérique ont été scellées en 2047 : quelqu'un a continué d'écrire nos souvenirs après notre départ.",
      },
      'temoin-2019': {
        name: 'Un témoin trop tôt',
        where: "Œuvre « L’interface qui disparaît », panneau Témoignage",
        clue: "Une voix du futur a parlé… avant d'exister.",
        explanation:
          "Ce témoignage a été recueilli en 2019. Mais l'œuvre qu'il raconte date de 2034, et la réparatrice a été croisée en 2046. Les époques se mélangent : une voix de l'avenir s'est glissée dans le passé.",
      },
      'salle-oubli': {
        name: 'La sixième salle',
        where: "Plan du musée, sur l'accueil et sur la page du plan",
        clue: 'Le plan et les mots semblent raconter deux histoires différentes.',
        explanation:
          "Le musée annonce cinq salles, mais le plan en montre six. La sixième, « Oubli », accueille les souvenirs du futur qui s'effacent. Elle n'est pas encore construite : tant que vous vous souvenez, elle reste fermée.",
      },
      'signal-307': {
        name: "Un message de l'après",
        where: 'La Traversée, dans le journal de bord, après l’entrée dans le tunnel',
        clue: 'Pendant la traversée, une ligne du journal arrive trop tôt.',
        explanation:
          "La traversée dure 3:00. Ce message est daté 3:07, et il arrive pendant la traversée, bien avant la fin. Dans le tunnel, le passage dans le temps s'entrouvre : un message de l'après est arrivé en avance.",
      },
    } satisfies Record<GlitchId, { name: string; where: string; clue: string; explanation: string }>,
  },
  status: {
    documented: 'Documenté',
    projected: 'Projeté',
    fictional: 'Fiction',
    unverified: 'Non vérifié',
  } satisfies Record<Status, string>,
  origins: {
    'savant-fou': 'savant un peu fou',
    'concours-lepine': 'concours Lépine',
    collectif: 'collectif passionné',
    equipe: 'équipe engagée',
    'hasard-heureux': 'hasard heureux',
  } satisfies Record<Origin, string>,
  formatDate: (iso: string) => dateFormat.format(new Date(iso)),
};
