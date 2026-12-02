import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { one } from './db.js';
export function signToken(userId) {
    return jwt.sign({}, config.jwtSecret, { subject: String(userId), expiresIn: '7d' });
}
function userFromRequest(req) {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer '))
        return null;
    try {
        const payload = jwt.verify(header.slice(7), config.jwtSecret);
        const user = one('SELECT id, name, email, phone, role, status, created_at FROM users WHERE id = ?', Number(payload.sub));
        if (!user || user.status !== 'active')
            return null;
        return { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, created_at: user.created_at };
    }
    catch {
        return null;
    }
}
export function optionalAuth(req, _res, next) {
    const user = userFromRequest(req);
    if (user)
        req.user = user;
    next();
}
export function requireAuth(req, res, next) {
    const user = userFromRequest(req);
    if (!user) {
        res.status(401).json({ message: 'Please log in to continue' });
        return;
    }
    req.user = user;
    next();
}
/** Use after requireAuth. */
export function currentUser(req) {
    if (!req.user)
        throw new Error('requireAuth missing');
    return req.user;
}
