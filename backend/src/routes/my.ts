import { Router } from 'express';
import { currentUser, requireAuth } from '../auth.js';
import { many, one, run } from '../db.js';
import { HttpError, idParam, validate } from '../http.js';
import { imageList, toProperty, type PropertyRow } from '../models.js';
import { deleteImages, publicPath, saveUploadedImages, upload } from '../upload.js';
import { keepImagesInput, propertyInput } from '../validation.js';

/** Routes for the signed-in user's own listings and leads. */
export const myRouter = Router();
myRouter.use(requireAuth);

function ownProperty(userId: number, id: number): PropertyRow {
  const row = one<PropertyRow>('SELECT * FROM properties WHERE id = ? AND user_id = ?', id, userId);
  if (!row) throw new HttpError(404, 'Property not found');
  return row;
}

myRouter.get('/properties', (req, res) => {
  const user = currentUser(req);
  const rows = many<PropertyRow>('SELECT * FROM properties WHERE user_id = ? ORDER BY created_at DESC, id DESC', user.id);
  const counts = { pending: 0, approved: 0, rejected: 0 };
  for (const r of rows) counts[r.status]++;
  res.json({ items: rows.map((r) => toProperty(r, { withContact: true })), counts });
});

myRouter.get('/properties/:id', (req, res) => {
  const row = ownProperty(currentUser(req).id, idParam(req.params.id));
  res.json({ property: toProperty(row, { withContact: true }) });
});

/** Editing a listing sends it back to the admin approval queue. */
myRouter.put('/properties/:id', upload.array('images', 10), async (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  let row: PropertyRow;
  let input;
  let keep: string[];
  try {
    row = ownProperty(currentUser(req).id, idParam(req.params.id));
    input = validate(propertyInput, req.body);
    const existing = imageList(row);
    keep = validate(keepImagesInput, req.body.keepImages).filter((p) => existing.includes(p));
    if (keep.length + files.length > 20) throw new HttpError(400, 'You can upload up to 20 images');
  } catch (err) {
    deleteImages(files.map(publicPath));
    throw err;
  }
  const added = await saveUploadedImages(files, 'madrasveedu/properties');

  const removed = imageList(row).filter((p) => !keep.includes(p));
  run(
    `UPDATE properties SET title = ?, description = ?, listing_type = ?, property_type = ?, bhk = ?, bathrooms = ?,
       area_sqft = ?, price = ?, locality = ?, city = ?, address = ?, furnishing = ?, amenities = ?, images = ?,
       contact_name = ?, contact_phone = ?, posted_by = ?, extra_details = ?, status = 'pending', rejection_reason = NULL,
       reviewed_by = NULL, reviewed_at = NULL, is_featured = 0, updated_at = datetime('now')
     WHERE id = ?`,
    input.title,
    input.description,
    input.listingType,
    input.propertyType,
    input.bhk,
    input.bathrooms,
    input.areaSqft,
    input.price,
    input.locality,
    input.city,
    input.address,
    input.furnishing,
    JSON.stringify(input.amenities),
    JSON.stringify([...keep, ...added]),
    input.contactName,
    input.contactPhone,
    input.postedBy,
    JSON.stringify(input.extraDetails ?? {}),
    row.id,
  );
  deleteImages(removed);
  const updated = one<PropertyRow>('SELECT * FROM properties WHERE id = ?', row.id)!;
  res.json({
    property: toProperty(updated, { withContact: true }),
    message: 'Changes saved. Your listing has been sent for admin approval again.',
  });
});

myRouter.delete('/properties/:id', (req, res) => {
  const row = ownProperty(currentUser(req).id, idParam(req.params.id));
  run('DELETE FROM properties WHERE id = ?', row.id);
  deleteImages(imageList(row));
  res.json({ message: 'Listing deleted' });
});

/** Enquiries buyers/tenants sent for this user's listings or community profile callbacks. */
myRouter.get('/enquiries', (req, res) => {
  const uid = currentUser(req).id;
  const rows = many<Record<string, unknown>>(
    `SELECT e.id, e.name, e.email, e.phone, e.message, e.source, e.created_at AS createdAt,
            p.id AS propertyId, COALESCE(p.title, 'Community Profile Callback') AS propertyTitle
       FROM enquiries e
       LEFT JOIN properties p ON p.id = e.property_id
      WHERE p.user_id = ? OR e.target_user_id = ?
      ORDER BY e.created_at DESC, e.id DESC`,
    uid,
    uid,
  );
  res.json({ items: rows });
});
