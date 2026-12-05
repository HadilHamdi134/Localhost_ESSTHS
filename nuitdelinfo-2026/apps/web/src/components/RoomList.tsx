import { Link } from 'react-router-dom';
import { getRoomSummary, getRooms } from '../data/museum';
import { useT } from '../i18n/LanguageContext';
import { roomPath } from '../routes';

/** The museum map: one card per room. `headingLevel` follows the page outline. */
export function RoomList({ headingLevel }: { headingLevel: 2 | 3 }) {
  const t = useT();
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <ul className="room-list" aria-label={t.rooms.mapLabel}>
      {getRooms()
        .map(getRoomSummary)
        .map((room) => (
          <li key={room.id} className="room-card" data-room={room.id}>
            <Heading className="room-card__title">
              <Link to={roomPath(room.id)} className="room-card__link">
                {t.roomNames[room.id]}
              </Link>
            </Heading>
            <p className="room-card__blurb">{t.roomBlurb[room.id]}</p>
            <p className="room-card__meta">
              <span>
                <span className="sr-only">{t.rooms.periodLabel} : </span>
                {t.rooms.period(room.firstYear, room.lastYear)}
              </span>
              <span>{t.rooms.count(room.count)}</span>
            </p>
          </li>
        ))}
      <li className="room-card room-card--closed">
        <Heading className="room-card__title">{t.matrice.closedRoom.title}</Heading>
        <p className="room-card__blurb">{t.matrice.closedRoom.blurb}</p>
        <p className="room-card__meta">
          <span>{t.matrice.closedRoom.meta}</span>
        </p>
      </li>
    </ul>
  );
}
