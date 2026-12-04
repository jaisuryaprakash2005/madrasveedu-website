import { Router } from 'express';
import { z } from 'zod';
import { optionalAuth } from '../auth.js';
import { run } from '../db.js';
import { validate } from '../http.js';
import { formLimiter } from '../security.js';
import { enquiryInput } from '../validation.js';

/**
 * General enquiries from the Contact Us page and job applications from the Careers page.
 * They are stored in the shared `enquiries` table with source = 'contact' or 'career' (no property), so the admin panel lists them with every other lead.
 */
export const contactRouter = Router();

contactRouter.post('/', formLimiter, optionalAuth, (req, res) => {
  const input = validate(enquiryInput, req.body);
  const { kind } = validate(z.object({ kind: z.enum(['contact', 'career']).default('contact') }), req.body);
  run(
    'INSERT INTO enquiries (property_id, user_id, name, email, phone, message, source) VALUES (NULL, ?, ?, ?, ?, ?, ?)',
    req.user?.id ?? null,
    input.name,
    input.email,
    input.phone,
    input.message || 'General enquiry from the Contact Us page',
    kind,
  );
  res.status(201).json({
    message: kind === 'career' ? 'Application received. Our hiring team will contact you.' : 'Thanks! Our advisory team will call you back shortly.',
  });
});
