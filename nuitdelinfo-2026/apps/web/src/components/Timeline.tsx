import type { CSSProperties } from 'react';
import type { Exhibit } from '@app/shared';
import { isFutureMemory, TIMELINE_END, TIMELINE_START, TODAY_YEAR } from '../data/museum';
import { fr } from '../i18n/fr';
import { ExhibitCard } from './ExhibitCard';

const TICKS = [2006, 2016, 2026, 2036, 2046];

const percent = (year: number) =>
  ((year - TIMELINE_START) / (TIMELINE_END - TIMELINE_START)) * 100;

const position = (year: number) => ({ '--p': percent(year) }) as CSSProperties;

/**
 * Horizontal timeline from 2006 to 2046 on desktop, vertical on phones
 * (same markup). Exhibits must be sorted by year.
 */
export function Timeline({ roomName, exhibits }: { roomName: string; exhibits: Exhibit[] }) {
  const todayIndex = exhibits.findIndex((e) => e.year >= TODAY_YEAR);
  const todayAt = todayIndex === -1 ? exhibits.length : todayIndex;

  const items = exhibits.map((exhibit, i) => (
    <li
      key={exhibit.id}
      className={`timeline__item timeline__item--${i % 2 === 0 ? 'up' : 'down'}${
        isFutureMemory(exhibit) ? ' is-future' : ''
      }`}
      style={position(exhibit.year)}
    >
      <ExhibitCard exhibit={exhibit} />
    </li>
  ));

  const today = (
    <li key="today" className="timeline__today" style={position(TODAY_YEAR)}>
      <span className="timeline__today-label">{fr.room.todayLabel}</span>
    </li>
  );

  items.splice(todayAt, 0, today);

  return (
    <div className="timeline-wrap">
      <ol
        className="timeline"
        aria-label={fr.room.timelineLabel(roomName)}
        style={{ '--today': percent(TODAY_YEAR) } as CSSProperties}
      >
        {items}
      </ol>
      <ul className="timeline__ticks" aria-hidden="true">
        {TICKS.map((year) => (
          <li key={year} style={position(year)}>
            {year}
          </li>
        ))}
      </ul>
    </div>
  );
}
