import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { fr } from '../i18n/fr';
import { roomsPath, tourStartPath } from '../routes';

export function TourEndPage() {
  useDocumentTitle(fr.tourEnd.title);
  return (
    <section className="section not-found">
      <h1 className="page-title">{fr.tourEnd.title}</h1>
      {fr.tourEnd.text.map((sentence) => (
        <p key={sentence} className="section__intro">
          {sentence}
        </p>
      ))}
      <p className="actions">
        <Link to={tourStartPath()} className="button button--primary">
          {fr.tourEnd.again}
        </Link>
        <Link to={roomsPath} className="button">
          {fr.tourEnd.map}
        </Link>
      </p>
    </section>
  );
}
