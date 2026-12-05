import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useT } from '../i18n/LanguageContext';
import { useTraversee } from '../traversee/TraverseeContext';
import { useNetworkStatus } from '../traversee/useNetworkStatus';

const STATE_ICONS = {
  online: '●',
  slow: '◐',
  offline: '○',
} as const;

export function NetworkBanner() {
  const { state: traverseeState, networkSimulation } = useTraversee();
  const { state, simulated } = useNetworkStatus(networkSimulation);
  const t = useT();
  const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const [swActive, setSwActive] = useState(
    () => swSupported && navigator.serviceWorker.controller !== null,
  );

  const {
    offlineReady: [offlineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (!swSupported) return;
    let live = true;
    void navigator.serviceWorker.ready.then(() => {
      if (live) setSwActive(true);
    });
    return () => {
      live = false;
    };
  }, [swSupported]);

  const readinessText = !swSupported
    ? t.pwa.unsupported
    : offlineReady || swActive
      ? t.pwa.ready
      : t.pwa.preparing;

  const statusText = `${t.network[state]}${simulated ? t.network.simulatedSuffix : ''}`;
  const isCompact = state === 'online' && !simulated;

  return (
    <div className="network-bar">
      <div
        role="status"
        aria-live="polite"
        className={`network-banner network-banner--${state}${isCompact ? ' network-banner--compact' : ''}`}
      >
        <span aria-hidden="true" className="network-banner__icon">
          {STATE_ICONS[state]}
        </span>
        <span className="network-banner__text">{statusText}</span>
        <span className="network-banner__sep" aria-hidden="true">
          ·
        </span>
        <span className="network-banner__readiness">{readinessText}</span>
      </div>

      {traverseeState.ambience === 'tunnel' ? (
        <span className="tunnel-indicator">{t.traversee.tunnelIndicator}</span>
      ) : null}

      {needRefresh ? (
        <div role="status" aria-live="polite" className="update-toast">
          <span>{t.pwa.updateAvailable}</span>
          <button
            type="button"
            className="button button--primary update-toast__btn"
            onClick={() => void updateServiceWorker(true)}
          >
            {t.pwa.reload}
          </button>
        </div>
      ) : null}
    </div>
  );
}
