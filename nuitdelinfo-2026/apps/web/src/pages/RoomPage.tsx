import { Link, useParams } from 'react-router-dom';
import { Timeline } from '../components/Timeline';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { getNextRoom, getRoom, getRoomExhibits, getRoomSummary } from '../data/museum';
import { useT } from '../i18n/LanguageContext';
import { NUMERIQUE_ROOM_ID } from '../matrice/glitches';
import { exhibitPath, roomPath, roomsPath, tourEndPath } from '../routes';
import { NotFoundPage } from './NotFoundPage';

export function RoomPage() {
  const t = useT();
  const { room: roomId = '' } = useParams();
  const room = getRoom(roomId);
  useDocumentTitle(room ? room.name : t.room.notFoundTitle);
  if (!room) return <NotFoundPage />;

  const summary = getRoomSummary(room);
  const exhibits = getRoomExhibits(room.id);
  const nextRoom = getNextRoom(room.id);

  return (
    <section className="room" data-room={room.id}>
      <p className="eyebrow">{t.rooms.period(summary.firstYear, summary.lastYear)}</p>
      <h1 className="page-title">{room.name}</h1>
      <p className="section__intro">{t.roomBlurb[room.id]}</p>

      <ul className="legend">
        <li className="legend__past">{t.room.historyLegend}</li>
        <li className="legend__future">{t.room.futureLegend}</li>
      </ul>

      <Timeline roomName={room.name} exhibits={exhibits} />
      {room.id === NUMERIQUE_ROOM_ID ? <p className="room__stamp">{t.matrice.stamp}</p> : null}

      <p className="actions">
        <Link to={exhibitPath(room.firstExhibit)} className="button button--primary">
          {t.room.startThread}
        </Link>
        {nextRoom ? (
          <Link to={roomPath(nextRoom.id)} className="button">
            {t.room.nextRoom(nextRoom.name)}
          </Link>
        ) : (
          <Link to={tourEndPath} className="button">
            {t.exhibit.endTour}
          </Link>
        )}
        <Link to={roomsPath} className="button button--ghost">
          {t.room.backToMap}
        </Link>
      </p>
    </section>
  );
}
