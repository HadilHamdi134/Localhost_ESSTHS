// Base URL of the deployed site, used to print copy-pasteable commands.

/**
 * Production: PUBLIC_URL is required and must be an https origin (no path, no
 * trailing slash); anything else throws so the server refuses to start.
 * Dev and tests: returns undefined, the Host header is used instead.
 */
export function readPublicUrl(env: NodeJS.ProcessEnv): string | undefined {
  if (env.NODE_ENV !== 'production') return undefined;
  const raw = env.PUBLIC_URL?.trim() ?? '';
  if (raw === '') {
    throw new Error(
      'PUBLIC_URL is required in production (an https URL such as https://musee.example.com)',
    );
  }
  let origin: string;
  try {
    const url = new URL(raw);
    origin = url.protocol === 'https:' && url.username === '' ? url.origin : '';
  } catch {
    origin = '';
  }
  if (origin === '' || raw !== origin) {
    throw new Error(
      `PUBLIC_URL must be an https origin with no path and no trailing slash, got "${raw}"`,
    );
  }
  return origin;
}
