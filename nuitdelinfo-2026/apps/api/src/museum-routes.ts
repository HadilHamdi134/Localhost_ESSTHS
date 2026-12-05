// JSON routes for the museum data. The web app and the curl screens read the
// same accessors from data.ts.
import type { Express } from 'express';
import { getExhibit, getExhibits, getRooms, getTour } from './data.js';

export function registerMuseumRoutes(app: Express): void {
  app.get('/api/rooms', (_req, res) => {
    res.json(getRooms());
  });

  app.get('/api/exhibits', (_req, res) => {
    res.json(getExhibits());
  });

  app.get('/api/exhibits/:id', (req, res) => {
    const exhibit = getExhibit(req.params.id);
    if (!exhibit) {
      res.status(404).json({ error: 'Not found' });
      return;
    }
    res.json(exhibit);
  });

  app.get('/api/tour', (_req, res) => {
    res.json(getTour());
  });
}
