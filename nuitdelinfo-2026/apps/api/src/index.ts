import { createApp } from './app.js';
import { readPublicUrl } from './curl/config.js';
import { registerCurlRoutes } from './curl/routes.js';
import { registerEnqueteRoutes } from './enquete/routes.js';
import { registerMuseumRoutes } from './museum-routes.js';
import { registerVerificateurRoutes } from './verificateur/routes.js';

const port = Number(process.env.PORT) || 3000;

let publicUrl: string | undefined;
try {
  // Production only: PUBLIC_URL is required (https origin, no trailing slash).
  publicUrl = readPublicUrl(process.env);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

createApp({
  routes: (app, logs) => {
    registerMuseumRoutes(app);
    registerEnqueteRoutes(app);
    registerVerificateurRoutes(app, { logs });
    registerCurlRoutes(app, { publicUrl });
  },
}).listen(port, '0.0.0.0', () => {
  console.log(`Server listening on http://localhost:${port}`);
});
