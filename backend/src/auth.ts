import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { one } from './db.js';
import type { UserRow } from './models.js';

export type AuthUser = Pick<
  UserRow,
  'id' | 'name' | 'email' | 'phone' | 'role' | 'created_at' | 'username' | 'bio' | 'avatar_url' | 'city' | 'community_onboarded'
>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(userId: number): string {
  return jwt.sign({}, config.jwtSecret, { subject: String(userId), expiresIn: '7d' });
}

function userFromRequest(req: Request): AuthUser | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret) as jwt.JwtPayload;
    const user = one<UserRow>(
      'SELECT id, name, email, phone, role, status, username, bio, avatar_url, city, community_onboarded, created_at FROM users WHERE id = ?',
      Number(payload.sub),
    );
    if (!user || user.status !== 'active') return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      username: user.username,
      bio: user.bio,
      avatar_url: user.avatar_url,
      city: user.city,
      community_onboarded: user.community_onboarded,
      created_at: user.created_at,
    };
  } catch {
    return null;
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const user = userFromRequest(req);
  if (user) req.user = user;
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const user = userFromRequest(req);
  if (!user) {
    res.status(401).json({ message: 'Please log in to continue' });
    return;
  }
  req.user = user;
  next();
}

/** Use after requireAuth. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new Error('requireAuth missing');
  return req.user;
}
