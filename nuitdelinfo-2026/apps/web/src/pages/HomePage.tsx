import { Link } from 'react-router-dom';
import { RoomList } from '../components/RoomList';
import { useDocumentTitle } from '../components/useDocumentTitle';
import { useT } from '../i18n/LanguageContext';
import { ephemeralPath, tourStartPath } from '../routes';

export function HomePage() {
  const t = useT();
  useDocumentTitle(t.home.title);
  return (
    <>
      <section className="hero" aria-labelledby="titre-accueil">
        <div className="hero__copy">
          <p className="hero__eyebrow">{t.home.eyebrow}</p>
          <h1 id="titre-accueil" className="hero__title">
            {t.siteName}
          </h1>
          <div className="hero__story">
            {t.home.story.map((sentence) => (
              <p key={sentence}>{sentence}</p>
            ))}
          </div>
          <p className="hero__fading">{t.home.fading}</p>
          <Link to={tourStartPath()} className="button button--primary button--large">
            {t.home.start}
          </Link>
        </div>
        <div className="hero__stage" aria-hidden="true">
          <img className="hero__architecture" src="/images/museum-arch.svg" alt="" />
          <div className="hero__orbit"><span /></div>
          <div className="hero__relic" />
          <div className="hero__dust"><span /><span /><span /><span /><span /></div>
        </div>
      </section>

      <section className="section" aria-labelledby="titre-plan">
        <h2 id="titre-plan" className="section__title">
          {t.home.mapHeading}
        </h2>
        <p className="section__intro">{t.home.mapIntro}</p>
        <RoomList headingLevel={3} />
      </section>

      <section className="banner" aria-labelledby="titre-ephemere">
        <p className="banner__kicker">{t.home.ephemeralKicker}</p>
        <h2 id="titre-ephemere" className="banner__title">
          {t.home.ephemeralTitle}
        </h2>
        <p>{t.home.ephemeralText}</p>
        <Link to={ephemeralPath} className="button">
          {t.home.ephemeralCta}
        </Link>
      </section>
    </>
  );
}
