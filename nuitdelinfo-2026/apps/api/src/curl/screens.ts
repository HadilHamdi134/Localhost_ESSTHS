// The text screens of "curl-moi ça". Every renderer is a pure function: data
// in, string out (ending with a newline). Museum content comes from data.ts.
import type { Exhibit, Room, RoomSummary, Status, TourEntry } from '@app/shared';
import { ORIGIN_LABELS, ROOM_BLURBS, STATUS_LABELS } from '../data.js';
import {
  type Ctx,
  type FooterCommand,
  type Style,
  centerVisible,
  footer,
  curlLine,
  heading,
  paint,
  progress,
  table,
  box,
  truncateVisible,
  visibleWidth,
  wrapVisible,
} from './ansi.js';
import {
  AIDE,
  ENQUETE_AIDE,
  ENQUETE_SCREEN,
  FADING_LINE,
  FUTURE_NOTE,
  LEGEND,
  NATIONAL_SUBJECT_LINE,
  NOT_FOUND,
  NO_SOURCES,
  SALLES_INTRO,
  STORY_LINES,
  TEMPLE_CAPTION,
  TEMPLE_TITLE,
  TIMELINE_END,
  TIMELINE_START,
  TODAY_YEAR,
  VERIFY_EXAMPLE,
  VERIFY_FUTURE_EXAMPLE,
  VERIFY_LONG_EXAMPLE,
} from './strings.js';

const INDENT = '  ';

function finish(lines: string[]): string {
  return `${lines.join('\n')}\n`;
}

/** Centres a painted block in the 80 columns. */
function centered(ctx: Ctx, text: string, style?: Style): string {
  const left = Math.max(0, Math.floor((ctx.width - visibleWidth(text)) / 2));
  return ' '.repeat(left) + (style ? paint(ctx, style, text) : text);
}

/** The museum facade: a Roman temple in Unicode, 41 columns wide. */
export function renderTemple(ctx: Ctx): string[] {
  const posts = '║' + '  ┃  ║'.repeat(6);
  const rows = [
    ' '.repeat(3) + '_'.repeat(35),
    ' '.repeat(2) + '/' + ' '.repeat(35) + '\\',
    ' ' + '/' + centerVisible(TEMPLE_TITLE, 37) + '\\',
    '/' + '_'.repeat(39) + '\\',
    ...[0, 1, 2].map(() => ' '.repeat(2) + posts),
    '▀'.repeat(41),
  ];
  const offset = ' '.repeat(Math.floor((ctx.width - 41) / 2));
  return [
    ...rows.map((r) => offset + paint(ctx, 'gold', r)),
    centered(ctx, TEMPLE_CAPTION, 'muted'),
  ];
}

/** The small "plan du musée": the rooms side by side, one entrance. */
export function renderPlan(ctx: Ctx, rooms: Room[]): string[] {
  if (rooms.length === 0) return [];
  const edge = (s: string): string => paint(ctx, 'frame', s);
  const cell = Math.max(...rooms.map((r) => visibleWidth(r.name))) + 2;
  const perRow = Math.max(1, Math.floor((ctx.width - 6) / (cell + 1)));
  const out: string[] = [];
  for (let i = 0; i < rooms.length; i += perRow) {
    const chunk = rooms.slice(i, i + perRow);
    const bar = '─'.repeat(cell);
    const half = Math.floor(cell / 2);
    const door = `${bar.slice(0, half)}┬${bar.slice(half + 1)}`;
    out.push(INDENT + edge(`┌${chunk.map(() => bar).join('┬')}┐`));
    out.push(
      INDENT +
        edge('│') +
        chunk.map((r) => centerVisible(r.name, cell)).join(edge('│')) +
        edge('│'),
    );
    out.push(INDENT + edge(`└${chunk.map(() => door).join('┴')}┘`));
    if (i + perRow >= rooms.length && chunk.length >= 3) {
      const centers = chunk.map((_, k) => 1 + k * (cell + 1) + half);
      const first = centers[0] ?? 0;
      const last = centers[centers.length - 1] ?? 0;
      const cells = Array.from({ length: last - first + 1 }, () => '─');
      for (const c of centers) cells[c - first] = '┴';
      cells[0] = '└';
      cells[cells.length - 1] = '┘';
      const label = ' Entrée ';
      const at = Math.floor((cells.length - label.length) / 2);
      // The label may sit on the middle connector, never on another one.
      const middle = centers.length % 2 === 1 ? centers[(centers.length - 1) / 2] : undefined;
      const clear = centers.every(
        (c) => c === middle || c - first < at || c - first >= at + label.length,
      );
      const left = cells.slice(0, clear ? at : cells.length).join('');
      const right = clear ? cells.slice(at + label.length).join('') : '';
      out.push(
        INDENT + ' '.repeat(first) + edge(left) + (clear ? label : '') + edge(right),
      );
    }
  }
  return out;
}

/** Quote the commands printed for the interaction (Level 3). */
export function verifyCommand(): FooterCommand {
  return {
    label: 'Vérifier un souvenir (il apparaît ensuite au registre)',
    path: '/verifier',
    flags: `-d "texte=${VERIFY_EXAMPLE}"`,
  };
}

/** `/` : the home screen (Level 1). At most 5 commands. */
export function renderHome(ctx: Ctx, rooms: Room[]): string {
  const subject = wrapVisible(NATIONAL_SUBJECT_LINE, ctx.width - 4);
  const plan = renderPlan(ctx, rooms);
  return finish([
    ...renderTemple(ctx),
    '',
    ...STORY_LINES.map((l) => INDENT + l),
    '',
    ...subject.map((l) => INDENT + l),
    '',
    centered(ctx, FADING_LINE, 'gold'),
    ...(plan.length > 0 ? ['', INDENT + paint(ctx, 'gold', 'PLAN DU MUSÉE'), ...plan] : []),
    '',
    ...footer(ctx, [
      { label: `Le plan du musée : les ${rooms.length} salles`, path: '/salles' },
      { label: 'La visite guidée, étape par étape', path: '/visite' },
      verifyCommand(),
      { label: 'Le registre des souvenirs en attente', path: '/registre' },
      { label: 'Toutes les commandes et astuces', path: '/aide' },
    ]),
  ]);
}

/** A text 404 for an unknown page, room or exhibit. */
export function renderNotFound(
  ctx: Ctx,
  kind: 'page' | 'room' | 'exhibit',
  rooms: Room[],
): string {
  const commands: FooterCommand[] = [{ label: "L'accueil", path: '/' }];
  if (kind === 'room') {
    for (const room of rooms) {
      commands.push({ label: `Entrer dans la salle ${room.name}`, path: `/salle/${room.id}` });
    }
  }
  if (kind === 'exhibit') {
    commands.push({ label: 'Le plan du musée', path: '/salles' });
    commands.push({ label: 'La visite guidée', path: '/visite' });
  }
  commands.push({ label: 'Toutes les commandes', path: '/aide' });
  return finish([
    ...heading(ctx, `404 · ${NOT_FOUND[kind].title}`),
    ...wrapVisible(NOT_FOUND.text, ctx.width - 4).map((l) => INDENT + l),
    '',
    ...footer(ctx, commands),
  ]);
}

// --- Level 2: the museum screens ---

const ROW_WIDTH = 76;
const STATUS_STYLE = {
  documented: 'documented',
  projected: 'projected',
  fictional: 'fiction',
  unverified: 'unverified',
} as const satisfies Record<Status, Style>;

/** Exhibits after 2026 are memories of the future: they are faded. */
export function isFuture(exhibit: Pick<Exhibit, 'year'>): boolean {
  return exhibit.year > TODAY_YEAR;
}

const count = (n: number): string => (n === 1 ? '1 œuvre' : `${n} œuvres`);
const period = (from: number, to: number): string =>
  from === to ? `${from}` : `${from} → ${to}`;
const badgeText = (status: Status): string => `[ ${STATUS_LABELS[status]} ]`;
const badge = (ctx: Ctx, status: Status): string =>
  paint(ctx, STATUS_STYLE[status], badgeText(status));

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** `/salles` : the museum map as a table. */
export function renderSalles(ctx: Ctx, summaries: RoomSummary[]): string {
  const n = summaries.length;
  const first = summaries[0];
  return finish([
    ...heading(ctx, `PLAN DU MUSÉE · ${n} salle${n > 1 ? 's' : ''}, ${n} fil${n > 1 ? 's' : ''} du temps`),
    '',
    ...table(
      ctx,
      [{ header: 'N°', width: 3 }, { header: 'Salle', width: 13 }, { header: 'Période', width: 13 }, { header: 'Œuvres', width: 10 }],
      summaries.map((s, i) => [String(i + 1), s.name, period(s.firstYear, s.lastYear), count(s.count)]),
    ),
    '',
    ...wrapVisible(SALLES_INTRO, ctx.width - 4).map((l) => INDENT + paint(ctx, 'muted', l)),
    '',
    ...footer(ctx, [
      ...(first
        ? [
            {
              label: `Entrer dans une salle (${summaries.map((s) => s.id).join(', ')})`,
              path: `/salle/${first.id}`,
            },
          ]
        : []),
      { label: 'Commencer la visite guidée', path: '/visite' },
    ]),
  ]);
}

/** The scale bar of a room: 61 cells for 2006–2046, then year labels. */
export function renderTimelineBar(ctx: Ctx, exhibits: Pick<Exhibit, 'year'>[]): string[] {
  const cells = 61;
  const col = (year: number): number =>
    Math.min(cells - 1, Math.max(0, Math.round((year - TIMELINE_START) * 1.5)));
  const bar = Array.from({ length: cells }, () => ' ');
  const cols = exhibits.map((e) => col(e.year));
  if (cols.length > 0) {
    for (let i = Math.min(...cols); i <= Math.max(...cols); i++) bar[i] = '─';
  }
  for (const e of exhibits) bar[col(e.year)] = isFuture(e) ? '○' : '●';
  bar[col(TODAY_YEAR)] = '┃';
  const painted = [...bar.join('').trimEnd()]
    .map((ch) => (ch === '┃' ? paint(ctx, 'gold', ch) : paint(ctx, 'frame', ch)))
    .join('');
  const labels = Array.from({ length: cells + 3 }, () => ' ');
  const put = (at: number, text: string): void => {
    [...text].forEach((ch, i) => {
      labels[at + i] = ch;
    });
  };
  for (let y = TIMELINE_START; y < TIMELINE_END; y += 10) put(col(y), String(y));
  put(col(TIMELINE_END) - 3, String(TIMELINE_END));
  return [INDENT + painted, INDENT + paint(ctx, 'muted', labels.join('').trimEnd())];
}

/** `/salle/:room` : the thread of time of one room. */
export function renderSalle(
  ctx: Ctx,
  room: Room,
  exhibits: Exhibit[],
  nextRoom: Room | undefined,
): string {
  const sorted = [...exhibits].sort((a, b) => a.year - b.year);
  const years = sorted.map((e) => e.year);
  const span = years.length > 0 ? period(Math.min(...years), Math.max(...years)) : '';
  const title = ['SALLE ' + room.name.toUpperCase(), span, count(sorted.length)]
    .filter(Boolean)
    .join(' · ');
  const out: string[] = [
    ...heading(ctx, title),
    ...wrapVisible(ROOM_BLURBS[room.id], ctx.width - 4).map((l) => INDENT + paint(ctx, 'muted', l)),
    '',
  ];
  if (sorted.length === 0) {
    out.push(`${INDENT}Cette salle est encore vide.`);
  } else {
    out.push(...renderTimelineBar(ctx, sorted), '');
  }
  let todayShown = false;
  sorted.forEach((e, i) => {
    const faded = isFuture(e);
    const fade = (text: string): string => (faded ? paint(ctx, 'future', text) : text);
    if (i > 0) {
      out.push(`        ${faded ? paint(ctx, 'future', '┆') : paint(ctx, 'frame', '│')}`);
    }
    if (!todayShown && e.year >= TODAY_YEAR) {
      todayShown = true;
      const label = ` ${TODAY_YEAR}, aujourd'hui `;
      const fill = ROW_WIDTH - 2 - visibleWidth(label);
      const left = Math.floor(fill / 2);
      out.push(INDENT + paint(ctx, 'gold', '━'.repeat(left) + label + '━'.repeat(fill - left)));
    }
    const head = `${e.year}  ${faded ? '○' : '●'}  `;
    const room_ = ROW_WIDTH - 2 - visibleWidth(head) - badgeText(e.status).length - 1;
    const text = truncateVisible(e.title.fr, room_);
    const gap = ' '.repeat(ROW_WIDTH - 2 - visibleWidth(head) - visibleWidth(text) - badgeText(e.status).length);
    out.push(`${INDENT}${fade(head + text)}${gap}${badge(ctx, e.status)}`);
  });
  out.push('', INDENT + paint(ctx, 'muted', LEGEND), '');
  out.push(
    ...footer(ctx, [
      ...(sorted.length > 0 ? [{ label: 'Suivre le fil depuis le début', path: `/expo/${room.firstExhibit}` }] : []),
      ...(nextRoom ? [{ label: `Salle suivante : ${nextRoom.name}`, path: `/salle/${nextRoom.id}` }] : []),
      { label: 'Retour au plan du musée', path: '/salles' },
    ]),
  );
  return finish(out);
}

/** A link to another exhibit, for "D'où ça vient" and "Où ça mène". */
export interface NavTarget {
  id: string;
  title: string;
  year: number;
  roomName: string;
}

export interface ExpoNav {
  previous: NavTarget | null;
  next: NavTarget | null;
  /** First step of the next room, when this exhibit ends its chain. */
  nextRoom: NavTarget | null;
}

export interface TourPosition {
  index: number;
  total: number;
}

/** `/expo/:id` : one exhibit, with its sources, witness and next steps. */
export function renderExpo(
  ctx: Ctx,
  exhibit: Exhibit,
  room: Room,
  step: TourPosition | null,
  nav: ExpoNav,
  hasEnquete = false,
): string {
  const faded = isFuture(exhibit);
  const fade = (text: string): string => (faded ? paint(ctx, 'future', text) : text);
  const inner = 74;
  const body = [
    `Salle ${room.name} · ${exhibit.year}`,
    ...wrapVisible(exhibit.title.fr.toUpperCase(), inner).map((l) =>
      paint(ctx, faded ? 'future' : 'gold', l),
    ),
    '',
    `${badge(ctx, exhibit.status)}  Origine : ${ORIGIN_LABELS[exhibit.origin]}`,
    ...(faded ? [paint(ctx, 'future', FUTURE_NOTE)] : []),
    '',
    ...wrapVisible(exhibit.text.fr, inner).map(fade),
  ];
  const out: string[] = [];
  if (step) {
    out.push(
      `${INDENT}Étape ${step.index} / ${step.total} de la visite   ${progress(ctx, step.index, step.total)}`,
      '',
    );
  }
  out.push(...box(ctx, body, { title: 'Œuvre' }), '');
  if (exhibit.witness) {
    out.push(`${INDENT}${paint(ctx, 'gold', 'TÉMOIGNAGE')} · ${exhibit.witness.name}`);
    wrapVisible(exhibit.witness.transcript, 72).forEach((l, i) => {
      out.push(`${i === 0 ? INDENT : '    '}${l}`);
    });
    out.push('');
  }
  out.push(INDENT + paint(ctx, 'gold', 'SOURCES'));
  if (exhibit.sources.length === 0) {
    out.push(...wrapVisible(NO_SOURCES, ctx.width - 4).map((l) => INDENT + l));
  }
  for (const source of exhibit.sources) {
    wrapVisible(source.label, 72).forEach((l, i) => {
      out.push(`${i === 0 ? `${INDENT}• ` : '    '}${l}`);
    });
    // A URL longer than 76 characters is printed alone and never cut.
    out.push(source.url.length > 76 ? source.url : `    ${source.url}`);
    out.push(`    ${paint(ctx, 'muted', `consultée le ${dateFormat.format(new Date(source.date))}`)}`);
  }
  out.push('');
  const label = (kind: string, t: NavTarget): string => `${kind} : ${t.title} (${t.year})`;
  const commands: FooterCommand[] = [];
  if (nav.previous) {
    commands.push({ label: label("← D'où ça vient", nav.previous), path: `/expo/${nav.previous.id}`, plain: true });
  } else {
    commands.push({ label: 'Début du fil du temps' });
  }
  if (nav.next) {
    commands.push({ label: label('Où ça mène →', nav.next), path: `/expo/${nav.next.id}`, plain: true });
  } else if (nav.nextRoom) {
    commands.push({
      label: `Salle suivante → : Salle ${nav.nextRoom.roomName} · ${nav.nextRoom.title} (${nav.nextRoom.year})`,
      path: `/expo/${nav.nextRoom.id}`,
      plain: true,
    });
  } else {
    commands.push({ label: 'Terminer la visite →', path: '/visite', plain: true });
  }
  if (hasEnquete) {
    commands.push({ label: 'Pourquoi ce statut ? (enquête)', path: `/expo/${exhibit.id}/enquete` });
  }
  commands.push({ label: 'Toute la salle', path: `/salle/${room.id}` });
  out.push(...footer(ctx, commands));
  return finish(out);
}

/** `/visite` : every step of the guided tour with its command. */
export function renderVisite(
  ctx: Ctx,
  tour: TourEntry[],
  rooms: Room[],
  exhibits: Exhibit[],
): string {
  const byId = new Map(exhibits.map((e) => [e.id, e]));
  const roomName = (id: string): string => rooms.find((r) => r.id === id)?.name ?? id;
  const digits = String(tour.length).length;
  const used = new Set(tour.map((t) => t.room)).size;
  const prefix = (framed: boolean): string => (framed ? `${INDENT}│  ` : INDENT);
  // Drop the "│  " indent when the longest command would pass 80 columns.
  const widest = Math.max(
    0,
    ...tour.map((t) => visibleWidth(`${prefix(true)}${curlLine(ctx, `/expo/${t.id}`)}`)),
  );
  const framed = widest <= ctx.width;
  const out = [
    ...heading(ctx, `VISITE GUIDÉE · ${tour.length} étape${tour.length > 1 ? 's' : ''}, ${used} salle${used > 1 ? 's' : ''}`),
    '',
  ];
  let current = '';
  tour.forEach((t, i) => {
    if (t.room !== current) {
      current = t.room;
      out.push(`${INDENT}${paint(ctx, 'frame', '┌')} ${paint(ctx, 'gold', `Salle ${roomName(t.room)}`)}`);
    }
    const title = byId.get(t.id)?.title.fr ?? t.id;
    const head = `${String(i + 1).padStart(digits)}. ${t.year}  `;
    const text = truncateVisible(`${head}${title}`, ctx.width - 5);
    const faded = t.year > TODAY_YEAR;
    out.push(`${INDENT}${paint(ctx, 'frame', '│')}  ${faded ? paint(ctx, 'future', text) : text}`);
    const cmd = paint(ctx, 'command', curlLine(ctx, `/expo/${t.id}`));
    out.push(framed ? `${INDENT}${paint(ctx, 'frame', '│')}  ${cmd}` : `${INDENT}${cmd}`);
  });
  out.push(`${INDENT}${paint(ctx, 'frame', '└')} Fin de la visite`, '');
  const first = tour[0];
  out.push(
    ...footer(ctx, first ? [{ label: 'Commencer à la première étape', path: `/expo/${first.id}` }] : []),
  );
  return finish(out);
}

/** `/aide` : every command, and the tips. */
/** An exhibit that has an enquête (Data Detective): its id and title. */
export interface EnqueteLink {
  id: string;
  title: string;
}

export function renderAide(
  ctx: Ctx,
  rooms: Room[],
  tour: TourEntry[],
  enquete?: EnqueteLink,
): string {
  const para = (text: string): string[] =>
    wrapVisible(text.replace('{site}', ctx.base), ctx.width - 4).map((l) => INDENT + l);
  const sub = (text: string): string => INDENT + paint(ctx, 'gold', text);
  const firstRoom = rooms[0];
  const firstStep = tour[0];
  const commands: FooterCommand[] = [
    { label: "L'accueil : l'histoire, le plan, les commandes", path: '/' },
    { label: 'Le plan du musée', path: '/salles' },
    ...(firstRoom ? [{ label: `Une salle : son fil du temps (${firstRoom.name})`, path: `/salle/${firstRoom.id}` }] : []),
    ...(firstStep ? [{ label: "Une œuvre, puis suivez « Où ça mène → »", path: `/expo/${firstStep.id}` }] : []),
    { label: 'La visite guidée, étape par étape', path: '/visite' },
    { label: 'Vérifier un souvenir', path: '/verifier', flags: `-d "texte=${VERIFY_EXAMPLE}"` },
    {
      label: 'Vérifier un long texte (gère & et +)',
      path: '/verifier',
      flags: `--data-urlencode "texte=${VERIFY_LONG_EXAMPLE}"`,
    },
    {
      label: 'Forcer le mode futur',
      path: '/verifier',
      flags: `-d "texte=${VERIFY_FUTURE_EXAMPLE}" -d mode=futur`,
    },
    { label: 'Le registre des souvenirs en attente', path: '/registre' },
    { label: 'Comment ça marche : la méthode', path: '/methode' },
    { label: 'Le plan du musée, sans couleurs', path: '/salles?nocolor=1' },
    ...(enquete
      ? [{ label: ENQUETE_SCREEN.command(enquete.title), path: `/expo/${enquete.id}/enquete` }]
      : []),
  ];
  return finish([
    ...heading(ctx, AIDE.title),
    ...para(NATIONAL_SUBJECT_LINE),
    '',
    sub(AIDE.tour.heading),
    ...para(AIDE.tour.text),
    '',
    sub(AIDE.verify.heading),
    ...para(AIDE.verify.text),
    ...para(AIDE.verify.registre),
    '',
    sub(AIDE.tips.heading),
    ...para(AIDE.tips.nocolor),
    ...para(AIDE.tips.windows),
    ...para(AIDE.tips.browser),
    ...(enquete
      ? [
          '',
          sub(ENQUETE_AIDE.heading),
          ...para(ENQUETE_AIDE.text(enquete.title)),
          // A bare address, never cut, so it still pastes into a browser.
          `${INDENT}${ctx.base}/expo/${enquete.id}/enquete`,
        ]
      : []),
    '',
    ...footer(ctx, commands),
  ]);
}
