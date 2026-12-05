import { ExhibitCard } from '../components/ExhibitCard';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { getEphemeralExhibits, isFutureMemory } from '../data/museum';
import { fr } from '../i18n/fr';

export function EphemeralPage() {
  useDocumentTitle(fr.ephemeral.title);
  const exhibits = getEphemeralExhibits();
  return (
    <section className="section ephemeral">
      <p className="eyebrow eyebrow--badge">{fr.ephemeral.badge}</p>
      <h1 className="page-title">{fr.ephemeral.title}</h1>
      <p className="section__intro">{fr.ephemeral.intro}</p>
      <p className="notice">{fr.ephemeral.notice}</p>
      {exhibits.length === 0 ? (
        <p>{fr.ephemeral.empty}</p>
      ) : (
        <ul className="card-grid" aria-label={fr.ephemeral.listLabel}>
          {exhibits.map((exhibit) => (
            <li key={exhibit.id} className={isFutureMemory(exhibit) ? 'is-future' : undefined}>
              <ExhibitCard exhibit={exhibit} showRoom />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
