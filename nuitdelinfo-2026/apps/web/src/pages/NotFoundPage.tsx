import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { fr } from '../i18n/fr';
import { homePath, roomsPath } from '../routes';

export function NotFoundPage() {
  useDocumentTitle(fr.notFound.title);
  return (
    <section className="section not-found">
      <p className="not-found__code" aria-hidden="true">
        404
      </p>
      <h1 className="page-title">{fr.notFound.heading}</h1>
      <p className="section__intro">{fr.notFound.text}</p>
      <p className="actions">
        <Link to={homePath} className="button button--primary">
          {fr.notFound.home}
        </Link>
        <Link to={roomsPath} className="button">
          {fr.notFound.map}
        </Link>
      </p>
    </section>
  );
}
