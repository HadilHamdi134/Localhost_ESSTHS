import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useT } from '../i18n/LanguageContext';
import {
  ephemeralPath,
  homePath,
  roomsPath,
  tourStartPath,
  traverseePath,
  verifierPath,
} from '../routes';
import { useTraversee } from '../traversee/TraverseeContext';
import { CarnetFooter } from '../matrice/CarnetDialog';
import { LanguageToggle } from './LanguageToggle';
import { NetworkBanner } from './NetworkBanner';

export function Layout() {
  const { pathname } = useLocation();
  const { isShaking } = useTraversee();
  const t = useT();
  const mainRef = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  // On client-side navigation, restore the top of the page and move focus to
  // the content so keyboard and screen reader users start from the new page.
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#contenu">
        {t.skipToContent}
      </a>
      <header className="site-header">
        <Link to={homePath} className="site-header__brand">
          <span aria-hidden="true" className="site-header__mark" />
          <span className="site-header__name">{t.siteName}</span>
        </Link>
        <nav aria-label={t.nav.label} className="site-nav">
          <ul>
            <li>
              <NavLink to={homePath} end>
                {t.nav.home}
              </NavLink>
            </li>
            <li>
              <NavLink to={roomsPath}>{t.nav.map}</NavLink>
            </li>
            <li>
              <Link to={tourStartPath()}>{t.nav.tour}</Link>
            </li>
            <li>
              <NavLink to={ephemeralPath}>{t.nav.ephemeral}</NavLink>
            </li>
            <li>
              <NavLink to={traverseePath}>{t.nav.traversee}</NavLink>
            </li>
            <li>
              <NavLink to={verifierPath}>{t.nav.verifier}</NavLink>
            </li>
          </ul>
        </nav>
        <LanguageToggle />
      </header>
      <NetworkBanner />
      <main
        id="contenu"
        ref={mainRef}
        tabIndex={-1}
        className={`site-main${isShaking ? ' is-shaking' : ''}`}
      >
        <Outlet />
      </main>
      <footer className="site-footer">
        <p className="site-footer__line">{t.footer.line}</p>
        <p className="site-footer__credit">{t.footer.credit}</p>
        <CarnetFooter />
      </footer>
    </>
  );
}
