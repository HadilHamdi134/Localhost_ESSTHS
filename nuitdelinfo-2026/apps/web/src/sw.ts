import { ExpirationPlugin } from 'workbox-expiration';
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { NetworkOnly, StaleWhileRevalidate } from 'workbox-strategies';

interface SwGlobal {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  addEventListener: (
    type: string,
    listener: (event: { data?: { type?: string } }) => void,
  ) => void;
  skipWaiting: () => Promise<void>;
}

const sw = self as unknown as SwGlobal;

cleanupOutdatedCaches();
precacheAndRoute((self as unknown as SwGlobal).__WB_MANIFEST);

sw.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  }
});

registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//, /^\/health$/],
  }),
);

registerRoute(
  ({ url, request }) =>
    request.method === 'GET' &&
    (/^\/api\/exhibits/.test(url.pathname) ||
      url.pathname === '/api/rooms' ||
      url.pathname === '/api/tour'),
  new StaleWhileRevalidate({
    cacheName: 'musee-api-v1',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 7 * 24 * 60 * 60,
      }),
    ],
  }),
);

registerRoute(
  ({ url }) =>
    /^\/api\/(registre|verifier|enquete|logs)/.test(url.pathname) ||
    url.pathname === '/health',
  new NetworkOnly(),
);
