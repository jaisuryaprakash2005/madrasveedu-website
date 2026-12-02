import { Router } from 'express';
import { currentUser, requireAuth } from '../auth.js';
import { many, one, run } from '../db.js';
import { idParam } from '../http.js';

export const notificationsRouter = Router();

export function createNotification(input: {
  userId: number;
  actorUserId?: number;
  type: string;
  title: string;
  message?: string;
  imageUrl?: string;
  link?: string;
}) {
  try {
    run(
      `INSERT INTO notifications (user_id, actor_user_id, type, title, message, image_url, link)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      input.userId,
      input.actorUserId ?? null,
      input.type,
      input.title,
      input.message ?? '',
      input.imageUrl ?? '',
      input.link ?? '/community',
    );
  } catch {
    // Non-critical notification failure should not break primary actions
  }
}

function scopeFilter(scope: unknown): string {
  if (scope === 'community') {
    return "n.type IN ('comment', 'reply', 'like', 'callback')";
  }
  if (scope === 'website') {
    return "n.type IN ('enquiry', 'property_posted', 'property_approved', 'property_rejected')";
  }
  return '1 = 1';
}

notificationsRouter.get('/', requireAuth, (req, res) => {
  const user = currentUser(req);
  const filter = scopeFilter(req.query.scope);
  const items = many<{
    id: number;
    actor_user_id: number | null;
    actor_name: string | null;
    actor_username: string | null;
    actor_avatar: string | null;
    type: string;
    title: string;
    message: string;
    image_url: string | null;
    link: string;
    is_read: number;
    created_at: string;
  }>(
    `SELECT n.id, n.actor_user_id, u.name AS actor_name, u.username AS actor_username, u.avatar_url AS actor_avatar,
            n.type, n.title, n.message, n.image_url, n.link, n.is_read, n.created_at
       FROM notifications n
       LEFT JOIN users u ON u.id = n.actor_user_id
      WHERE n.user_id = ? AND ${filter}
      ORDER BY n.created_at DESC, n.id DESC
      LIMIT 30`,
    user.id,
  ).map((r) => ({
    id: r.id,
    actorUserId: r.actor_user_id ?? null,
    actorName: r.actor_name ?? '',
    actorUsername: r.actor_username ?? '',
    actorAvatar: r.actor_avatar ?? '',
    type: r.type,
    title: r.title,
    message: r.message,
    imageUrl: r.image_url ?? '',
    link: r.link,
    isRead: r.is_read === 1,
    createdAt: r.created_at,
  }));

  const unreadCount =
    one<{ n: number }>(`SELECT COUNT(*) AS n FROM notifications n WHERE n.user_id = ? AND n.is_read = 0 AND ${filter}`, user.id)?.n ?? 0;

  res.json({ items, unreadCount });
});

notificationsRouter.patch('/:id/read', requireAuth, (req, res) => {
  const id = idParam(req.params.id);
  const user = currentUser(req);
  run('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', id, user.id);
  res.json({ ok: true });
});

notificationsRouter.post('/read-all', requireAuth, (req, res) => {
  const user = currentUser(req);
  const filter = scopeFilter(req.query.scope).replace(/\bn\./g, '');
  run(`UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0 AND ${filter}`, user.id);
  res.json({ ok: true });
});
