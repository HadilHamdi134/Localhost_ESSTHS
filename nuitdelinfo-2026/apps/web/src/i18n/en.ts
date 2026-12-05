import type {
  AiClaim,
  AnalysisStatus,
  Level,
  Mode,
  Origin,
  RoomId,
  Status,
} from '@app/shared';
import type { fr } from './fr';
import type { GlitchId } from '../matrice/glitches';

export type Messages = typeof fr;

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export const en: Messages = {
  lang: 'en',
  siteName: 'The Museum of Memories of the Future',
  siteShort: 'Memories of the Future',
  skipToContent: 'Skip to content',
  pageTitle: (title: string) => `${title} · The Museum of Memories of the Future`,
  nav: {
    label: 'Main navigation',
    home: 'Home',
    map: 'Museum map',
    tour: 'Guided tour',
    ephemeral: 'Fleeting exhibition',
    verifier: 'The Verifier',
    traversee: 'The Crossing',
  },
  langToggle: {
    hint: 'switch the site to French',
  },
  footer: {
    line: 'Your memories of the future are fading. Time is running out.',
    credit: "Nuit de l'Info 2026",
  },
  network: {
    online: 'Online · The server is reachable',
    slow: 'Slow connection',
    offline: 'Offline: the museum stays open',
    simulatedSuffix: ' (simulation)',
  },
  pwa: {
    preparing: 'Preparing offline mode…',
    ready: 'Ready for offline',
    unsupported: 'Offline mode is not available in this browser',
    updateAvailable: 'A new version of the museum is available',
    reload: 'Reload',
  },
  traversee: {
    title: 'The Crossing',
    intro:
      'A family crosses the Channel on the Shuttle: 35 minutes under the sea, told in 3 minutes. The tunnel is a passage through time. Even with no network, the museum stays open.',
    start: 'Start the crossing',
    stop: 'Stop the crossing',
    restart: 'Start again',
    progressLabel: 'Crossing progress',
    tunnelIndicator: '🌑 Tunnel mode',
    logTitle: 'Logbook',
    logEmpty: 'Nothing yet. Start the crossing to begin.',
    summaryTitle: 'Crossing complete',
    summaryText:
      'You are back in 2026. What you saw in 2046 depends on what we build starting today.',
    quizLink: 'Play the quiz',
    pauseTitle: 'Family break',
    pauseClose: 'Close',
    events: {
      depart:
        'The crossing begins: 35 minutes under the Channel… and twenty years of memories.',
      remous: '🌊 Rough water! Hold on: the memories are rocking.',
      tunnel:
        '🌑 Into the tunnel. The lights go down. If the network goes, the museum keeps going.',
      pause:
        '🎲 Family break! How many memories of the future do you remember?',
      controle: '🇬🇧 British border control. The museum now speaks English.',
      retour: '🇫🇷 Back on the French side. The museum speaks French again.',
      sortie:
        'Out of the tunnel. You are back in 2026: the rest is yours to build.',
    },
    demo: {
      title: 'Demo',
      events: {
        depart: 'Simulate departure',
        remous: 'Simulate rough water',
        tunnel: 'Simulate entering the tunnel',
        pause: 'Simulate the family break',
        controle: 'Simulate British border control',
        retour: 'Simulate the return to France',
        sortie: 'Simulate leaving the tunnel',
      },
      slow: 'Simulate a slow connection (simulation)',
      offline: 'Simulate offline mode (simulation)',
      real: 'Real network',
      reset: 'Reset the crossing',
      help:
        'Network simulation changes only the banner. To test real offline mode: use airplane mode or DevTools → Offline.',
    },
  },
  quiz: {
    title: 'Family quiz',
    intro: 'Ten questions to keep the museum’s memories alive.',
    back: 'Back to The Crossing',
    questionYear: (title: string) => `In which year is “${title}” set?`,
    questionRoom: (title: string) => `Which room holds “${title}”?`,
    questionEra: (title: string) =>
      `“${title}”: has it already happened, or is it a memory of the future?`,
    past: 'Up to 2026: already happened',
    future: 'After 2026: a memory of the future',
    progress: (current: number, total: number) => `Question ${current} / ${total}`,
    correct: 'Well done!',
    incorrect: (answer: string) => `Almost: it was ${answer}.`,
    next: 'Next question',
    score: (score: number, total: number) => `Your score: ${score} / ${total}`,
    badgeApprentice: 'Time apprentice',
    badgeKeeper: 'Keeper of memories',
    badgeMemory: 'Memory of the future',
    bestScore: (score: number) => `Your best score: ${score}`,
    replay: 'Play again',
    empty: 'The museum is empty for now. Come back soon.',
  },
  home: {
    title: 'Home',
    eyebrow: 'Archives of humanity · 2006 — 2046',
    story: [
      'We typed a few words into the prompt of an obscure AI. It sent us twenty years into the future.',
      'There we saw the inventions, discoveries and innovations of 2046. Then we came back to 2026.',
      'This museum shares what we saw, to inspire those who will build that future, starting today.',
    ],
    fading: 'Your memories of the future are fading. Time is running out.',
    start: 'Start the visit',
    mapHeading: 'Museum map',
    mapIntro: 'Five rooms, five threads of time. Pick the one you want to follow.',
    ephemeralKicker: 'Fleeting exhibition',
    ephemeralTitle: 'Happy Accidents',
    ephemeralText:
      'Discoveries no one planned. They will not stay long: memories fade.',
    ephemeralCta: 'Enter the exhibition',
  },
  rooms: {
    title: 'Museum map',
    intro:
      'Each room is a thread of time. One work comes from another and leads to the next, from 2006 to 2046.',
    enter: 'Enter the room',
    count: (n: number) => (n === 1 ? '1 work' : `${n} works`),
    period: (from: number, to: number) => (from === to ? `${from}` : `${from} → ${to}`),
    periodLabel: 'Period',
    mapLabel: 'List of rooms',
    mapCount: 'Five rooms, five threads of time.',
  },
  roomNames: {
    sante: 'Health',
    climat: 'Climate',
    espace: 'Space',
    numerique: 'Digital',
    societe: 'Society',
  } satisfies Record<RoomId, string>,
  roomBlurb: {
    sante: 'Caring, understanding living things, mending bodies and minds.',
    climat: 'Living on Earth without wearing it out: the habits, the agreements, the dreams.',
    espace: 'Looking up, setting out again, following the light back to its source.',
    numerique: 'From the cloud to talking machines, to a memory we share.',
    societe: 'Living together differently: neighbours, cities, commons and happy accidents.',
  } satisfies Record<RoomId, string>,
  room: {
    notFoundTitle: 'Room not found',
    timelineLabel: (room: string) => `Thread of time, ${room} room`,
    todayLabel: '2026, today',
    historyLegend: 'Before 2026: history, clear and documented.',
    futureLegend: 'After 2026: memories of the future, slowly fading.',
    startThread: 'Follow the thread from the start',
    nextRoom: (name: string) => `Next room: ${name}`,
    backToMap: 'Back to the museum map',
    timelineScale: 'Timeline from 2006 to 2046',
    openExhibit: 'See the work',
  },
  exhibit: {
    year: 'Year',
    room: (name: string) => `${name} room`,
    origin: 'Origin',
    sources: 'Sources',
    noSources: 'No source: this memory of the future is not documented yet.',
    sourceNewTab: '(opens in a new tab)',
    enqueteLink: 'Why this status?',
    witness: 'Testimony',
    witnessBy: (name: string) => `${name} tells the story`,
    transcript: 'Transcript',
    audioFallback: 'Your browser cannot play this recording. Read the transcript instead.',
    placeholderAlt: (title: string) => `Illustration coming soon: ${title}`,
    futureNote: 'A memory of the future: it is fading.',
    previous: '← Where it comes from',
    next: 'Where it leads →',
    nextRoom: 'Next room →',
    startOfThread: 'Start of the thread of time',
    endTour: 'End the visit →',
    nextRoomHint: (name: string) => `${name} room`,
    tourStep: (index: number, total: number) => `Step ${index} / ${total} of the visit`,
    tourProgress: 'Visit progress',
    navLabel: 'Browse the thread of time',
    backToRoom: 'See the whole room',
  },
  tourEnd: {
    title: 'End of the visit',
    text: [
      'You followed every thread of time, from the past to 2046.',
      'What we saw is already fading. What will exist depends on what you build now.',
    ],
    again: 'Start the visit again',
    map: 'See the museum map again',
  },
  ephemeral: {
    title: 'Happy Accidents',
    badge: 'Temporary exhibition',
    notice: 'This exhibition will not stay: it fades with our memories.',
    intro:
      'A discovery is not always sought. Here are works born from a meeting, a mistake, a detour.',
    listLabel: 'Works in the exhibition',
    empty: 'No works yet.',
  },
  notFound: {
    title: 'Page not found',
    heading: 'This room is empty',
    text: 'This memory has faded, or never existed. Retrace your steps.',
    home: 'Back to home',
    map: 'See the museum map',
  },
  verificateur: {
    colon: ': ',
    navTitle: 'The Verifier',
    intro:
      'Some memories brought back from 2046 are true, others are not. Paste ' +
      'a text: we look for clues.',
    label: 'The text to check',
    placeholder: 'Paste the memory to check here (20 to 2000 characters).',
    submit: 'Check',
    busy: 'Checking…',
    examples: 'Examples',
    result: 'Result',
    levelLabel: 'Level of evidence',
    modeLegend: 'This text is about…',
    pastOption: 'the past',
    futureOption: 'the future',
    detected: 'detected mode',
    chosen: 'mode chosen by you',
    sources: (count: number) => `Sources cited: ${count} (not checked)`,
    rules: 'Rules triggered',
    noRules: 'No rule triggered.',
    toHelp: 'What would help',
    notChecked: 'What we could not check',
    methodLink: 'How does the Verifier work?',
    verifierLink: 'The Verifier',
    required: 'The text must be between 20 and 2000 characters.',
    tooMany: 'Too many checks: try again in a minute.',
    unavailable: 'The server is not answering right now. Try again.',
    offline:
      'Checking needs the network. Try again when the connection ' +
      'comes back.',
    retry: 'Try again',
    loading: 'Loading…',
    warningSentence:
      'A low level of evidence does not mean false: it means that ' +
      'the text gives us nothing to check it with.',
    highLevelSentence:
      'A high level does not mean true: we do not open the links.',
    disclaimer:
      'Rule-based assessment, not a probability of truth.',
    method: {
      title: 'How does the Verifier work?',
      intro:
        'A level of evidence, never a truth: the rules alone decide, ' +
        'the AI never influences the result.',
      detection: 'Two modes, and how they are detected',
      rules: 'Rules and points',
      pastGroup: 'Past rules (level of evidence)',
      futureGroup: 'Future rules (plausibility)',
      thresholds: 'Thresholds',
      ai: 'AI assistance',
      data: 'Data',
      curl: 'With curl',
      limits: 'Known limits',
      dashboard: 'Dashboard',
      noModel: 'none for now',
      detectionText:
        'A year after 2026 means future, whatever the tense. With no year, only future markers count (will, going to, within, planned, should, French -ra / -ront endings): the conditional (-rait) is not one. A year before 2020 with a future sentence: the text mixes both. The years 2020–2026 count as a step of today.',
      thresholdsPast: (low: string | number, medium: string | number, high: string | number) =>
        `Past: low ${low}, medium ${medium}, high ${high}.`,
      thresholdsFuture: (low: string | number, medium: string | number, high: string | number) =>
        `Future: low ${low}, medium ${medium}, high ${high}.`,
      aiText: (model: string, web: number, curl: number) =>
        `The AI only suggests claims to check, in a separate panel: it never reads the verdict and never changes it. Model: ${model}. Calls per analysis: ${web} on the web, ${curl} with curl.`,
      errorFallback: 'Error',
    },
    registreBlurb: 'the analyses waiting, as an excerpt.',
    levelLabels: {
      low: 'low',
      medium: 'medium',
      high: 'high',
    } satisfies Record<Level, string>,
    modeLabels: {
      past: 'past',
      future: 'future',
    } satisfies Record<Mode, string>,
    registre: {
      navTitle: 'Register',
      intro:
        'Every non-demo analysis waits here, as an excerpt: ' +
        'never the full text.',
      temporary: 'Temporary register (not kept after a restart).',
      separate: 'Kept apart from the museum works: no link to /expo.',
      empty: 'No analysis recorded yet.',
      pending: 'Pending',
      channel: { web: 'web', curl: 'curl' },
      times: (count: number) => (count > 1 ? `${count} times` : '1 time'),
      date: (iso: string) => {
        const date = new Date(iso);
        return Number.isNaN(date.getTime()) ? iso : date.toLocaleString('en-GB');
      },
      rules: 'Rules',
      resetHint:
        'Admin reset: DELETE /api/registre with ADMIN_TOKEN.',
      loadError: 'The register is not answering right now.',
      loading: 'Loading the register…',
      statusLabels: {
        unverified: 'Unverified',
        projected: 'Projected',
      } satisfies Record<AnalysisStatus, string>,
    },
    ai: {
      title: 'AI assistance',
      label: 'Suggested by the AI, does not influence the result',
      off: 'AI assistance is not set up: rule-based analysis only.',
      cached: 'Suggested by the AI (example, cached).',
      unavailable: 'AI unavailable: rule-based analysis only',
      busy: 'The AI is thinking…',
      none: 'No claim suggested yet.',
      toCheck: 'To check',
      kind: {
        fact: 'fact',
        forecast: 'forecast',
        opinion: 'opinion',
      } satisfies Record<AiClaim['kind'], string>,
    },
  },
  matrice: {
    footer: {
      report: 'Report an anomaly',
      notebook: (n: number, total: number) => `Investigation notebook · ${n} / ${total}`,
    },
    dialog: {
      title: 'What did you notice on this page?',
      legend: 'What you noticed',
      nothingOption: 'Nothing specific for now',
      submit: 'Report',
      close: 'Close',
      chooseOne: 'Choose an option.',
      foundTitle: 'Anomaly found!',
      fragmentLabel: 'Fragment of the message',
      nothing: 'Nothing odd here… for now. Look again.',
      again: 'Report something else',
      allFound: 'You have found all the anomalies.',
      toNotebook: 'See the investigation notebook',
      colon: ': ',
    },
    carnet: {
      title: 'Investigation notebook',
      intro:
        'The memories brought back from 2046 have faults. Anomalies hide in the museum. Find them, then report them from the page where they appear.',
      progress: (n: number, total: number) => `${n} / ${total} anomalies found`,
      messageTitle: 'The message from 2046',
      complete: 'It is yours to write.',
      listLabel: 'The anomalies',
      unfound: (k: number) => `Anomaly no. ${k} · To find`,
      found: (name: string) => `✓ Found · ${name}`,
      where: 'Where',
      reset: 'Erase my notebook',
      resetTitle: 'Erase the notebook?',
      resetText: 'Your found anomalies will be forgotten on this device.',
      resetConfirm: 'Yes, erase',
      resetCancel: 'No, keep',
    },
    stamp: 'Room archives sealed on 4 December 2047.',
    closedRoom: {
      title: 'Oblivion',
      blurb: 'Where fading memories go.',
      meta: 'Unknown period · Room closed',
    },
    signalLine: {
      time: '3:07',
      text: '📡 Message received: “Keep the lights on.”',
    },
    recorded: (date: string) => `Testimony recorded on ${date}.`,
    fragments: {
      futur: 'The future',
      nestPas: 'is not',
      futurNestPas: 'The future is not',
      encore: 'yet',
      ecrit: 'written.',
    },
    glitches: {
      'archives-2047': {
        name: 'One date too many',
        where: 'Digital room, under the timeline',
        clue: 'One room seems to have been closed too late.',
        explanation:
          'The museum stops in 2046, and we came back in 2026. Yet the Digital room’s archives were sealed in 2047: someone kept writing our memories after we left.',
      },
      'temoin-2019': {
        name: 'A witness too early',
        where: 'Exhibit “The interface that vanishes”, Testimony panel',
        clue: 'A voice from the future spoke… before it existed.',
        explanation:
          'This testimony was recorded in 2019. But the exhibit it describes dates from 2034, and the repairer was met in 2046. The eras are mixing: a voice from the future slipped into the past.',
      },
      'salle-oubli': {
        name: 'The sixth room',
        where: 'Museum map, on the home page and on the map page',
        clue: 'The map and the words seem to tell two different stories.',
        explanation:
          'The museum announces five rooms, but the map shows six. The sixth, “Oblivion”, holds the memories of the future that fade away. It is not built yet: as long as you remember, it stays closed.',
      },
      'signal-307': {
        name: 'A message from later',
        where: 'The Crossing, in the logbook, after entering the tunnel',
        clue: 'During the crossing, one log line arrives too early.',
        explanation:
          'The crossing lasts 3:00. This message is dated 3:07, and it arrives during the crossing, long before the end. In the tunnel, the passage through time opens a little: a message from later arrived early.',
      },
    } satisfies Record<GlitchId, { name: string; where: string; clue: string; explanation: string }>,
  },
  status: {
    documented: 'Documented',
    projected: 'Projected',
    fictional: 'Fiction',
    unverified: 'Unverified',
  } satisfies Record<Status, string>,
  origins: {
    'savant-fou': 'slightly mad scientist',
    'concours-lepine': 'Lépine competition',
    collectif: 'passionate collective',
    equipe: 'dedicated team',
    'hasard-heureux': 'happy accident',
  } satisfies Record<Origin, string>,
  formatDate: (iso: string) => dateFormat.format(new Date(iso)),
};
