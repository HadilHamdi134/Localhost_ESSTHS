import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Enquete } from '@app/shared';
import { createApp } from '../app.js';
import { getExhibit, getExhibits } from '../data.js';
import { registerMuseumRoutes } from '../museum-routes.js';
import { registerEnqueteRoutes } from './routes.js';
import { ENQUETES, buildEnquete } from './scenarios.js';

let server: Server;
let base: string;

beforeAll(async () => {
  const app = createApp({
    webDist: '',
    routes: (a) => {
      registerMuseumRoutes(a);
      registerEnqueteRoutes(a);
    },
  });
  await new Promise<void>((ok) => {
    server = app.listen(0, () => ok());
  });
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise<void>((ok) => server.close(() => ok())));

describe('9. GET /api/enquete/:id', () => {
  it('returns the enquête of regard-webb, as the shared type', async () => {
    const res = await fetch(`${base}/api/enquete/regard-webb`);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/application\/json/);
    const body = (await res.json()) as Enquete;
    const exhibit = getExhibit('regard-webb');
    expect(exhibit).toBeDefined();
    expect(body).toEqual(buildEnquete(exhibit!));
    expect(body.exhibit.id).toBe('regard-webb');
    expect(body.rule).toHaveLength(4);
    expect(body.result.sentence).toBe('2 sites distincts → Documenté');
    expect(body.scenarios.map((s) => s.id)).toEqual(['doublon', 'manquante', 'incoherente']);
  });

  it('answers 404 JSON to every exhibit without an enquête', async () => {
    const others = getExhibits().filter((e) => !ENQUETES.has(e.id));
    expect(others.length).toBeGreaterThan(0);
    for (const e of others) {
      const res = await fetch(`${base}/api/enquete/${e.id}`);
      expect(res.status, e.id).toBe(404);
      expect(res.headers.get('content-type')).toMatch(/application\/json/);
    }
  });

  it('answers 404 to an unknown id and to Object prototype names', async () => {
    for (const id of ['nexiste-pas', 'constructor', '__proto__', 'toString']) {
      const res = await fetch(`${base}/api/enquete/${id}`);
      expect(res.status, id).toBe(404);
    }
  });

  it('never changes the museum data (GET /api/exhibits/regard-webb)', async () => {
    const url = `${base}/api/exhibits/regard-webb`;
    const before = await (await fetch(url)).text();
    for (let i = 0; i < 3; i++) await fetch(`${base}/api/enquete/regard-webb`);
    expect(await (await fetch(url)).text()).toBe(before);
    expect(JSON.parse(before).sources).toHaveLength(2);
  });
});
