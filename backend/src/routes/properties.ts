import { Router } from 'express';
import { z } from 'zod';
import { currentUser, optionalAuth, requireAuth } from '../auth.js';
import { config } from '../config.js';
import { many, one, run } from '../db.js';
import { HttpError, idParam, validate } from '../http.js';
import { LISTING_TYPES, PROPERTY_TYPES, toProperty, type PropertyRow } from '../models.js';
import { deleteImages, publicPath, saveUploadedImages, upload } from '../upload.js';
import { enquiryInput, propertyInput } from '../validation.js';
import { formLimiter } from '../security.js';
import { createNotification } from './notifications.js';

export const propertiesRouter = Router();

const listQuery = z.object({
  listingType: z.enum(LISTING_TYPES).optional(),
  propertyType: z.string().optional(),
  bhk: z.string().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  city: z.string().trim().max(80).optional(),
  locality: z.string().trim().max(80).optional(),
  builder: z.string().trim().max(100).optional(),
  userId: z.coerce.number().int().positive().optional(),
  /** Comma-separated ids (max 12) — used by the compare page; does not count as a view. */
  ids: z.string().trim().max(120).optional(),
  q: z.string().trim().max(100).optional(),
  featured: z.enum(['true', 'false']).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'area_desc', 'popular']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

const ORDER: Record<string, string> = {
  newest: 'COALESCE(p.reviewed_at, p.created_at) DESC, p.id DESC',
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  area_desc: 'p.area_sqft DESC',
  popular: 'p.views DESC',
};

/** Public search — only admin-approved listings are ever returned. */
propertiesRouter.get('/', (req, res) => {
  const q = validate(listQuery, req.query);
  const where = ["p.status = 'approved'"];
  const params: (string | number)[] = [];

  if (q.listingType) {
    where.push('p.listing_type = ?');
    params.push(q.listingType);
  }
  if (q.userId) {
    where.push('p.user_id = ?');
    params.push(q.userId);
  }
  if (q.ids) {
    const ids = [...new Set(q.ids.split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 12);
    where.push(ids.length ? `p.id IN (${ids.map(() => '?').join(',')})` : '0');
    params.push(...ids);
  }
  if (q.propertyType) {
    const types = q.propertyType.split(',').filter((t) => (PROPERTY_TYPES as readonly string[]).includes(t));
    if (types.length) {
      where.push(`p.property_type IN (${types.map(() => '?').join(',')})`);
      params.push(...types);
    }
  }
  if (q.bhk) {
    const values = q.bhk.split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0);
    const exact = values.filter((v) => v < 5);
    const parts: string[] = [];
    if (exact.length) {
      parts.push(`p.bhk IN (${exact.map(() => '?').join(',')})`);
      params.push(...exact);
    }
    if (values.some((v) => v >= 5)) parts.push('p.bhk >= 5');
    if (parts.length) where.push(`(${parts.join(' OR ')})`);
  }
  if (q.minPrice) {
    where.push('p.price >= ?');
    params.push(q.minPrice);
  }
  if (q.maxPrice) {
    where.push('p.price <= ?');
    params.push(q.maxPrice);
  }
  if (q.city) {
    where.push('p.city LIKE ?');
    params.push(`%${q.city}%`);
  }
  if (q.locality) {
    where.push('p.locality LIKE ?');
    params.push(`%${q.locality}%`);
  }
  if (q.builder) {
    where.push("LOWER(TRIM(COALESCE(json_extract(p.extra_details, '$.builderName'), ''))) = LOWER(TRIM(?))");
    params.push(q.builder);
  }
  if (q.q) {
    where.push('(p.title LIKE ? OR p.locality LIKE ? OR p.city LIKE ? OR p.description LIKE ? OR p.address LIKE ? OR p.extra_details LIKE ?)');
    params.push(`%${q.q}%`, `%${q.q}%`, `%${q.q}%`, `%${q.q}%`, `%${q.q}%`, `%${q.q}%`);
  }
  if (q.featured === 'true') where.push('p.is_featured = 1');

  const whereSql = where.join(' AND ');
  const total = one<{ n: number }>(`SELECT COUNT(*) AS n FROM properties p WHERE ${whereSql}`, ...params)!.n;
  const rows = many<PropertyRow>(
    `SELECT p.* FROM properties p WHERE ${whereSql} ORDER BY ${ORDER[q.sort]} LIMIT ? OFFSET ?`,
    ...params,
    q.limit,
    (q.page - 1) * q.limit,
  );
  res.json({
    items: rows.map((r) => toProperty(r)),
    total,
    page: q.page,
    pages: Math.max(1, Math.ceil(total / q.limit)),
  });
});

/** Property details. Owners can also see their own pending/rejected listing. */
propertiesRouter.get('/:id', optionalAuth, (req, res) => {
  const id = idParam(req.params.id);
  const row = one<PropertyRow>('SELECT * FROM properties WHERE id = ?', id);
  const isOwner = !!row && row.user_id === req.user?.id;
  if (!row || (row.status !== 'approved' && !isOwner)) throw new HttpError(404, 'Property not found');

  if (row.status === 'approved' && !isOwner) run('UPDATE properties SET views = views + 1 WHERE id = ?', id);

  const isShortlisted = req.user
    ? !!one('SELECT 1 AS x FROM shortlists WHERE user_id = ? AND property_id = ?', req.user.id, id)
    : false;
  const similar = many<PropertyRow>(
    `SELECT * FROM properties WHERE status = 'approved' AND id != ? AND (locality = ? OR property_type = ?)
     ORDER BY (locality = ?) DESC, created_at DESC LIMIT 4`,
    id,
    row.locality,
    row.property_type,
    row.locality,
  );

  res.json({
    // Contact number is shown to signed-in users only, like most property portals.
    property: { ...toProperty(row, { withContact: !!req.user }), isOwner, isShortlisted },
    similar: similar.map((r) => toProperty(r)),
  });
});

/** Post a property. It is stored as "pending" until an admin approves it. */
propertiesRouter.post('/', requireAuth, upload.array('images', 20), async (req, res) => {
  const user = currentUser(req);
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  let input;
  try {
    input = validate(propertyInput, req.body);
  } catch (err) {
    deleteImages(files.map(publicPath));
    throw err;
  }
  const images = await saveUploadedImages(files, 'madrasveedu/properties');

  const result = run(
    `INSERT INTO properties (user_id, title, description, listing_type, property_type, bhk, bathrooms, area_sqft,
       price, locality, city, address, furnishing, amenities, images, contact_name, contact_phone, posted_by,
       extra_details, status, source)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
    user.id,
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
    JSON.stringify(images),
    input.contactName,
    input.contactPhone,
    input.postedBy,
    JSON.stringify(input.extraDetails ?? {}),
    config.source,
  );
  const row = one<PropertyRow>('SELECT * FROM properties WHERE id = ?', Number(result.lastInsertRowid))!;
  createNotification({
    userId: user.id,
    type: 'property_posted',
    title: 'Property submitted for review',
    message: row.title,
    link: '/my-listings',
  });
  res.status(201).json({
    property: toProperty(row, { withContact: true }),
    message: 'Your property has been submitted. It will go live once our team approves it.',
  });
});

propertiesRouter.post('/:id/enquiries', formLimiter, optionalAuth, (req, res) => {
  const id = idParam(req.params.id);
  const input = validate(enquiryInput, req.body);
  const prop = one<{ id: number; user_id: number; title: string }>(
    "SELECT id, user_id, title FROM properties WHERE id = ? AND status = 'approved'",
    id,
  );
  if (!prop) {
    throw new HttpError(404, 'Property not found');
  }
  run(
    'INSERT INTO enquiries (property_id, user_id, name, email, phone, message) VALUES (?, ?, ?, ?, ?, ?)',
    id,
    req.user?.id ?? null,
    input.name,
    input.email,
    input.phone,
    input.message,
  );
  if (prop.user_id !== req.user?.id) {
    createNotification({
      userId: prop.user_id,
      type: 'enquiry',
      title: `New enquiry for ${prop.title}`,
      message: `${input.name} (${input.phone})`,
      link: '/my-listings',
    });
  }
  res.status(201).json({ message: 'Your enquiry has been sent to the owner.' });
});
