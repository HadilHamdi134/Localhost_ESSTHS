import type {
  Content,
  Exhibit,
  Origin,
  Room,
  RoomId,
  RoomSummary,
  Status,
  TourEntry,
} from '@app/shared';

// Single source of truth for the app's content. Both the web app
// (via GET /api/content) and the plain-text renderer read from here.
// Replace this placeholder once the hackathon subject is known.
const content: Content = {
  title: 'Nuit de l\'Info 2026',
  tagline: 'One service, one URL: the same content for browsers and for curl.',
  sections: [
    {
      id: 'about',
      heading: 'About',
      body: 'This is a generic starter skeleton. Replace this content with the project built for the challenge.',
    },
    {
      id: 'usage',
      heading: 'Usage',
      body: 'Open this URL in a browser to get the React app, or run curl on it to get this same content as plain text.',
    },
  ],
};

export function getContent(): Content {
  return structuredClone(content);
}

// --- Museum (Le Musée des Mémoires du Futur) ---
// Copied from Nour's mock data (feat/museum-ui: mockExhibits.ts, i18n/fr.ts).
// The web app will read it through GET /api/rooms, /api/exhibits, /api/tour.

const rooms: Room[] = [
  { id: 'numerique', name: 'Numérique', firstExhibit: 'le-nuage' },
  { id: 'sante', name: 'Santé', firstExhibit: 'arn-messager' },
  { id: 'climat', name: 'Climat', firstExhibit: 'accord-de-paris' },
  { id: 'espace', name: 'Espace', firstExhibit: 'regard-webb' },
  { id: 'societe', name: 'Société', firstExhibit: 'jardin-des-voisins' },
];

const AUTHOR = 'Nour';
const CONSULTED = '2026-12-03';

const exhibits: Exhibit[] = [
  // --- Numérique: one complete chain, 2006 → 2046 ---
  {
    id: 'le-nuage',
    room: 'numerique',
    year: 2006,
    previous: null,
    next: 'attention',
    title: { fr: 'Le nuage s’ouvre à tous', en: 'The cloud opens to everyone' },
    text: {
      fr: 'En 2006, la puissance de calcul devient un service qu’on loue à la minute. Sans machine à acheter, une idée posée sur un clavier peut soudain atteindre le monde entier. C’est le premier maillon du fil : tout ce qui suit a besoin de ce nuage.',
      en: 'In 2006, computing power becomes a service rented by the minute. With no machine to buy, an idea typed on a keyboard can suddenly reach the whole world. It is the first link of the thread: everything that follows needs this cloud.',
    },
    image: null,
    status: 'documented',
    origin: 'equipe',
    sources: [
      {
        label: 'Amazon Web Services (Wikipédia, en anglais)',
        url: 'https://en.wikipedia.org/wiki/Amazon_Web_Services',
        date: CONSULTED,
        kind: 'encyclopédie',
      },
    ],
    witness: null,
    anomaly: null,
    author: AUTHOR,
  },
  {
    id: 'attention',
    room: 'numerique',
    year: 2017,
    previous: 'le-nuage',
    next: 'le-prompt',
    title: { fr: 'Apprendre à prêter attention', en: 'Learning to pay attention' },
    text: {
      fr: 'En 2017, un article scientifique propose une architecture, le Transformer, où une machine apprend à relier chaque mot à tous les autres. Le nuage fournit la puissance ; cette idée fournit la mémoire. Les machines commencent à parler.',
      en: 'In 2017, a research paper proposes an architecture, the Transformer, in which a machine learns to link each word to every other one. The cloud provides the power; this idea provides the memory. Machines begin to speak.',
    },
    image: null,
    status: 'documented',
    origin: 'equipe',
    sources: [
      {
        label: 'Attention Is All You Need (arXiv:1706.03762)',
        url: 'https://arxiv.org/abs/1706.03762',
        date: '2017-06-12',
        kind: 'article scientifique',
      },
    ],
    witness: null,
    anomaly: null,
    author: AUTHOR,
  },
  {
    id: 'le-prompt',
    room: 'numerique',
    year: 2026,
    previous: 'attention',
    next: 'interface-invisible',
    title: { fr: 'Le prompt qui nous a envoyés ailleurs', en: 'The prompt that sent us elsewhere' },
    text: {
      fr: 'Aujourd’hui. Quelques mots tapés dans la fenêtre d’une IA obscure, et le temps s’est plié. Nous avons traversé vingt ans en une nuit. Rien ne prouve que cela s’est produit, et pourtant nous en revenons avec des souvenirs qui s’effacent.',
      en: 'Today. A few words typed into the window of an obscure AI, and time folded. We crossed twenty years in a single night. Nothing proves it happened, yet we come back with memories that are fading.',
    },
    image: null,
    status: 'unverified',
    origin: 'hasard-heureux',
    sources: [],
    witness: {
      name: 'L’équipe du musée',
      audio: null,
      transcript:
        '« On a juste écrit une phrase pour voir. L’écran est devenu blanc, puis on a entendu des voix qu’on ne connaissait pas. »',
    },
    anomaly: null,
    author: AUTHOR,
  },
  {
    id: 'interface-invisible',
    room: 'numerique',
    year: 2034,
    previous: 'le-prompt',
    next: 'memoire-partagee',
    title: { fr: 'L’interface qui disparaît', en: 'The interface that vanishes' },
    text: {
      fr: 'En 2034, on ne regarde presque plus d’écrans. La technologie se glisse dans le décor : une parole, un geste, un regard suffisent. Nous avons vu un atelier de quartier où l’on réparait ces objets au lieu de les jeter.',
      en: 'In 2034, we hardly look at screens anymore. Technology slips into the background: a word, a gesture, a glance is enough. We saw a neighbourhood workshop where such objects were repaired instead of thrown away.',
    },
    image: null,
    status: 'projected',
    origin: 'concours-lepine',
    sources: [],
    witness: {
      name: 'Une réparatrice croisée en 2046',
      audio: null,
      transcript:
        '« Mon grand-père jetait ses écrans. Moi, je les écoute, et je leur redonne une voix. C’est ça, mon métier. »',
    },
    anomaly: null,
    author: AUTHOR,
  },
  {
    id: 'memoire-partagee',
    room: 'numerique',
    year: 2046,
    previous: 'interface-invisible',
    next: null,
    title: { fr: 'La mémoire partagée', en: 'The shared memory' },
    text: {
      fr: 'En 2046, chacun peut confier un souvenir à un fonds commun et le retrouver intact, sans que personne ne le possède. C’est de là que vient ce musée : un souvenir du futur que nous essayons de retenir avant qu’il ne s’efface.',
      en: 'In 2046, anyone can entrust a memory to a common fund and find it intact, with no one owning it. That is where this museum comes from: a memory of the future that we are trying to hold on to before it fades.',
    },
    image: {
      src: '/images/constellation.svg',
      alt: 'Un réseau de points lumineux reliés par de fins traits, comme une constellation de souvenirs.',
    },
    status: 'fictional',
    origin: 'savant-fou',
    sources: [],
    witness: null,
    anomaly: null,
    author: AUTHOR,
  },

  // --- One exhibit in each other room ---
  {
    id: 'arn-messager',
    room: 'sante',
    year: 2020,
    previous: null,
    next: null,
    title: { fr: 'Les vaccins à ARN messager', en: 'Messenger RNA vaccines' },
    text: {
      fr: 'En quelques mois, une technique pensée pendant des décennies devient un geste de santé mondial. La médecine apprend à parler au corps dans son propre langage.',
      en: 'In a few months, a technique conceived over decades becomes a worldwide health gesture. Medicine learns to speak to the body in its own language.',
    },
    image: null,
    status: 'documented',
    origin: 'equipe',
    sources: [
      {
        label: 'Vaccin à ARN messager (Wikipédia, en anglais)',
        url: 'https://en.wikipedia.org/wiki/MRNA_vaccine',
        date: CONSULTED,
        kind: 'encyclopédie',
      },
    ],
    witness: null,
    anomaly: null,
    author: AUTHOR,
  },
  {
    id: 'accord-de-paris',
    room: 'climat',
    year: 2015,
    previous: null,
    next: null,
    title: { fr: 'L’accord de Paris', en: 'The Paris Agreement' },
    text: {
      fr: 'Près de deux cents pays s’engagent ensemble à limiter le réchauffement. Un texte fragile, mais la preuve qu’un collectif peut regarder le futur en face.',
      en: 'Nearly two hundred countries commit together to limit global warming. A fragile text, but proof that a collective can look the future in the eye.',
    },
    image: null,
    status: 'documented',
    origin: 'collectif',
    sources: [
      {
        label: 'Accord de Paris (Wikipédia, en anglais)',
        url: 'https://en.wikipedia.org/wiki/Paris_Agreement',
        date: CONSULTED,
        kind: 'encyclopédie',
      },
    ],
    witness: null,
    anomaly: null,
    author: AUTHOR,
  },
  {
    id: 'regard-webb',
    room: 'espace',
    year: 2021,
    previous: null,
    next: null,
    title: { fr: 'Un nouvel œil dans le ciel', en: 'A new eye in the sky' },
    text: {
      fr: 'Le télescope James Webb quitte la Terre pour regarder la lumière la plus ancienne. Remonter le temps devient, pour la première fois, une question d’optique.',
      en: 'The James Webb telescope leaves Earth to look at the oldest light. Travelling back in time becomes, for the first time, a question of optics.',
    },
    image: null,
    status: 'documented',
    origin: 'equipe',
    sources: [
      {
        label: 'Télescope spatial James Webb (Wikipédia, en anglais)',
        url: 'https://en.wikipedia.org/wiki/James_Webb_Space_Telescope',
        date: CONSULTED,
        kind: 'encyclopédie',
      },
      {
        label: 'James Webb Space Telescope (NASA)',
        url: 'https://science.nasa.gov/mission/webb/',
        date: CONSULTED,
        kind: 'agence spatiale',
      },
    ],
    witness: null,
    anomaly: null,
    author: AUTHOR,
  },
  {
    id: 'jardin-des-voisins',
    room: 'societe',
    year: 2038,
    previous: null,
    next: null,
    title: { fr: 'Le jardin des voisins', en: 'The neighbours’ garden' },
    text: {
      fr: 'Un terrain vague, une rencontre sans programme, et tout un quartier se met à cultiver, réparer et partager. Personne n’avait prévu que ce hasard changerait la façon d’habiter ensemble.',
      en: 'A vacant lot, an unplanned meeting, and a whole neighbourhood starts to grow, repair and share. No one had planned that this chance event would change the way we live together.',
    },
    image: null,
    status: 'fictional',
    origin: 'hasard-heureux',
    sources: [],
    witness: null,
    anomaly: null,
    author: AUTHOR,
  },
];

/** Status labels, as printed on badges. */
export const STATUS_LABELS: Record<Status, string> = {
  documented: 'Documenté',
  projected: 'Projeté',
  fictional: 'Fiction',
  unverified: 'Non vérifié',
};

/** Origin labels. */
export const ORIGIN_LABELS: Record<Origin, string> = {
  'savant-fou': 'savant un peu fou',
  'concours-lepine': 'concours Lépine',
  collectif: 'collectif passionné',
  equipe: 'équipe engagée',
  'hasard-heureux': 'hasard heureux',
};

/** One-line description of each room. */
export const ROOM_BLURBS: Record<RoomId, string> = {
  sante: "Soigner, comprendre le vivant, réparer les corps et les esprits.",
  climat: "Habiter la Terre sans l'épuiser : les gestes, les accords, les rêves.",
  espace: "Lever les yeux, repartir, remonter la lumière jusqu'à ses origines.",
  numerique: "Du nuage aux machines qui parlent, jusqu'à une mémoire que l'on partage.",
  societe: "Vivre ensemble autrement : voisins, villes, communs et hasards heureux.",
};

export function getRooms(): Room[] {
  return structuredClone(rooms);
}

export function getExhibits(): Exhibit[] {
  return structuredClone(exhibits);
}

export function getExhibit(id: string): Exhibit | undefined {
  const found = exhibits.find((e) => e.id === id);
  return found ? structuredClone(found) : undefined;
}

/** Guided tour: rooms in order, each room's chain from its first exhibit. */
export function getTour(): TourEntry[] {
  const byId = new Map(exhibits.map((e) => [e.id, e]));
  const tour: TourEntry[] = [];
  for (const room of rooms) {
    const seen = new Set<string>();
    let current = byId.get(room.firstExhibit);
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      tour.push({ id: current.id, room: current.room, year: current.year });
      current = current.next ? byId.get(current.next) : undefined;
    }
  }
  return tour;
}

export function getRoomSummaries(): RoomSummary[] {
  return rooms.map((room) => {
    const years = exhibits
      .filter((e) => e.room === room.id)
      .map((e) => e.year)
      .sort((a, b) => a - b);
    return {
      ...room,
      count: years.length,
      firstYear: years[0] ?? 0,
      lastYear: years[years.length - 1] ?? 0,
    };
  });
}

/** The temporary exhibition "Les hasards heureux", oldest first. */
export function getEphemeral(): Exhibit[] {
  return structuredClone(
    exhibits.filter((e) => e.origin === 'hasard-heureux').sort((a, b) => a.year - b.year),
  );
}
