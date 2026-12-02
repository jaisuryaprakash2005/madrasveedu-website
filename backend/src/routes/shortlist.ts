import { Router } from 'express';
import { currentUser, requireAuth } from '../auth.js';
import { many, one, run } from '../db.js';
import { HttpError, idParam } from '../http.js';
import { toProperty, type PropertyRow } from '../models.js';

export const shortlistRouter = Router();
shortlistRouter.use(requireAuth);

shortlistRouter.get('/', (req, res) => {
  const rows = many<PropertyRow>(
    `SELECT p.* FROM shortlists s JOIN properties p ON p.id = s.property_id
      WHERE s.user_id = ? AND p.status = 'approved' ORDER BY s.created_at DESC`,
    currentUser(req).id,
  );
  res.json({ items: rows.map((r) => toProperty(r)) });
});

shortlistRouter.post('/:propertyId', (req, res) => {
  const id = idParam(req.params.propertyId);
  if (!one("SELECT id FROM properties WHERE id = ? AND status = 'approved'", id)) {
    throw new HttpError(404, 'Property not found');
  }
  run('INSERT OR IGNORE INTO shortlists (user_id, property_id) VALUES (?, ?)', currentUser(req).id, id);
  res.status(201).json({ shortlisted: true });
});

shortlistRouter.delete('/:propertyId', (req, res) => {
  run('DELETE FROM shortlists WHERE user_id = ? AND property_id = ?', currentUser(req).id, idParam(req.params.propertyId));
  res.json({ shortlisted: false });
});
