import { RoomList } from '../components/RoomList';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { useT } from '../i18n/LanguageContext';

export function RoomsPage() {
  const t = useT();
  useDocumentTitle(t.rooms.title);
  return (
    <section className="section">
      <h1 className="page-title">{t.rooms.title}</h1>
      <p className="section__intro">{t.rooms.intro}</p>
      <p className="section__intro">{t.rooms.mapCount}</p>
      <RoomList headingLevel={2} />
    </section>
  );
}
