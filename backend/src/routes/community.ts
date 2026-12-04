import { Router } from 'express';
import { z } from 'zod';
import { currentUser, requireAuth } from '../auth.js';
import { many, one, run } from '../db.js';
import { HttpError, idParam, validate } from '../http.js';
import { saveUploadedImage, upload } from '../upload.js';
import { createNotification } from './notifications.js';

export const communityRouter = Router();

/* ── types ─────────────────────────────────────────────── */
interface CommunityPostRow {
  id: number;
  user_id: number;
  title: string;
  description: string;
  image_url: string;
  property_id: number | null;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

interface CommunityPostFull extends CommunityPostRow {
  author_name: string | null;
  author_username?: string | null;
  author_avatar?: string | null;
  author_city?: string | null;
  property_title: string | null;
  property_locality: string | null;
  property_city: string | null;
  property_type?: string | null;
  property_listing_type?: string | null;
  property_price?: number | null;
  enquiries_count?: number;
  likes_count?: number;
}

function toPost(r: CommunityPostFull) {
  return {
    id: r.id,
    userId: r.user_id,
    authorName: r.author_name ?? 'User',
    authorUsername: r.author_username ?? '',
    authorAvatar: r.author_avatar ?? '',
    authorCity: r.author_city ?? '',
    title: r.title,
    description: r.description,
    imageUrl: r.image_url,
    propertyId: r.property_id,
    propertyTitle: r.property_title,
    propertyLocality: r.property_locality,
    propertyCity: r.property_city,
    propertyType: r.property_type ?? null,
    propertyListingType: r.property_listing_type ?? null,
    propertyPrice: r.property_price ?? null,
    enquiriesCount: Number(r.enquiries_count ?? 0),
    likesCount: Number(r.likes_count ?? 0),
    status: r.status,
    rejectionReason: r.rejection_reason,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

const SELECT = `
  SELECT cp.*, u.name AS author_name, u.username AS author_username, u.avatar_url AS author_avatar, u.city AS author_city,
         p.title AS property_title, p.locality AS property_locality, p.city AS property_city,
         p.property_type, p.listing_type AS property_listing_type, p.price AS property_price,
         -- top-level comments only: owner replies (parent_id set) are not counted, matching the comments list
         (SELECT COUNT(*) FROM community_post_enquiries cpe WHERE cpe.post_id = cp.id AND cpe.parent_id IS NULL) AS enquiries_count,
         (SELECT COUNT(*) FROM liked_community_posts lcp WHERE lcp.post_id = cp.id) AS likes_count
    FROM community_posts cp
    LEFT JOIN users u ON u.id = cp.user_id
    LEFT JOIN properties p ON p.id = cp.property_id`;

/* ── GET /api/community/posts — approved posts (public) ── */
const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sort: z.enum(['newest', 'oldest']).default('newest'),
  hasProperty: z.enum(['true', 'false']).optional(),
  city: z.string().trim().optional(),
  locality: z.string().trim().optional(),
  listingType: z.string().trim().optional(),
  propertyType: z.string().trim().optional(),
  userId: z.coerce.number().int().positive().optional(),
  q: z.string().trim().optional(),
});

communityRouter.get('/posts', (req, res) => {
  const q = validate(listQuery, req.query);
  const where = ["cp.status = 'approved'"];
  const params: (string | number)[] = [];

  if (q.userId) {
    where.push('cp.user_id = ?');
    params.push(q.userId);
  }

  if (q.hasProperty === 'true') {
    where.push('cp.property_id IS NOT NULL');
  }

  if (q.city) {
    where.push('LOWER(p.city) = LOWER(?)');
    params.push(q.city);
  }

  if (q.locality) {
    where.push('LOWER(p.locality) = LOWER(?)');
    params.push(q.locality);
  }

  if (q.listingType) {
    where.push('p.listing_type = ?');
    params.push(q.listingType);
  }

  if (q.propertyType) {
    const types = q.propertyType.split(',').map((t) => t.trim()).filter(Boolean);
    if (types.length) {
      where.push(`p.property_type IN (${types.map(() => '?').join(',')})`);
      params.push(...types);
    }
  }

  if (q.q) {
    where.push('(cp.title LIKE ? OR cp.description LIKE ? OR p.title LIKE ? OR p.locality LIKE ?)');
    const term = `%${q.q}%`;
    params.push(term, term, term, term);
  }

  const whereClause = where.join(' AND ');
  const order = q.sort === 'oldest' ? 'cp.created_at ASC' : 'cp.created_at DESC';

  const countRow = one<{ n: number }>(
    `SELECT COUNT(*) AS n
       FROM community_posts cp
       LEFT JOIN properties p ON p.id = cp.property_id
      WHERE ${whereClause}`,
    ...params,
  );
  const total = countRow?.n ?? 0;

  const rows = many<CommunityPostFull>(
    `${SELECT} WHERE ${whereClause} ORDER BY ${order} LIMIT ? OFFSET ?`,
    ...params,
    q.limit,
    (q.page - 1) * q.limit,
  );

  res.json({
    items: rows.map(toPost),
    total,
    page: q.page,
    pages: Math.max(1, Math.ceil(total / q.limit)),
  });
});

/* ── GET /api/community/posts/my — user's own posts ────── */
communityRouter.get('/posts/my', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = many<CommunityPostFull>(
    `${SELECT} WHERE cp.user_id = ? ORDER BY cp.created_at DESC`,
    user.id,
  );
  res.json({ items: rows.map(toPost) });
});

/* ── POST /api/community/posts — create post ───────────── */
communityRouter.post(
  '/posts',
  requireAuth,
  upload.single('image'),
  async (req, res) => {
    const user = currentUser(req);
    const file = req.file as Express.Multer.File | undefined;

    const bodySchema = z.object({
      title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
      description: z.string().trim().min(1, 'Description is required').max(5000),
      propertyId: z.coerce.number().int().positive().optional(),
    });

    let input;
    try {
      input = validate(bodySchema, req.body);
    } catch (err) {
      throw err;
    }

    // Verify user has at least one property listed on MadrasVeedu
    const propCount = one<{ n: number }>(
      `SELECT COUNT(*) AS n FROM properties WHERE user_id = ?`,
      user.id,
    );
    if (!propCount || propCount.n === 0) {
      throw new HttpError(403, 'You must have at least one property listed on MadrasVeedu to create a community post.');
    }

    // Verify property belongs to user if provided
    if (input.propertyId) {
      const prop = one<{ id: number }>(
        `SELECT id FROM properties WHERE id = ? AND user_id = ? AND status = 'approved'`,
        input.propertyId,
        user.id,
      );
      if (!prop) throw new HttpError(400, 'Property not found or not approved');
    }

    let imageUrl = '';
    if (file) {
      imageUrl = await saveUploadedImage(file, 'madrasveedu/community');
    }

    const result = run(
      `INSERT INTO community_posts (user_id, title, description, image_url, property_id, status)
       VALUES (?, ?, ?, ?, ?, 'pending')`,
      user.id,
      input.title,
      input.description,
      imageUrl,
      input.propertyId ?? null,
    );

    const post = one<CommunityPostFull>(
      `${SELECT} WHERE cp.id = ?`,
      Number(result.lastInsertRowid),
    );

    res.status(201).json({ post: post ? toPost(post) : null, message: 'Post submitted for review' });
  },
);

/* ── DELETE /api/community/posts/:id — delete user's own post ── */
communityRouter.delete('/posts/:id', requireAuth, (req, res) => {
  const user = currentUser(req);
  const id = idParam(req.params.id);
  const post = one<CommunityPostRow>('SELECT * FROM community_posts WHERE id = ? AND user_id = ?', id, user.id);
  if (!post) throw new HttpError(404, 'Post not found or unauthorized');
  run('DELETE FROM community_posts WHERE id = ?', id);
  res.json({ message: 'Community post deleted' });
});

/* ── GET /api/community/posts/saved — user's saved posts ── */
communityRouter.get('/posts/saved', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = many<CommunityPostFull>(
    `${SELECT} JOIN saved_community_posts s ON s.post_id = cp.id
     WHERE s.user_id = ? AND cp.status = 'approved'
     ORDER BY s.created_at DESC`,
    user.id,
  );
  res.json({ items: rows.map(toPost) });
});

/* ── GET /api/community/saved-ids — post IDs saved by current user ── */
communityRouter.get('/saved-ids', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = many<{ post_id: number }>(
    `SELECT post_id FROM saved_community_posts WHERE user_id = ?`,
    user.id,
  );
  res.json({ ids: rows.map(r => r.post_id) });
});

/* ── POST /api/community/posts/:id/save — save a post ───── */
communityRouter.post('/posts/:id/save', requireAuth, (req, res) => {
  const user = currentUser(req);
  const postId = idParam(req.params.id);
  const post = one('SELECT id FROM community_posts WHERE id = ?', postId);
  if (!post) throw new HttpError(404, 'Post not found');
  run('INSERT OR IGNORE INTO saved_community_posts (user_id, post_id) VALUES (?, ?)', user.id, postId);
  res.json({ saved: true });
});

/* ── DELETE /api/community/posts/:id/save — unsave a post ─ */
communityRouter.delete('/posts/:id/save', requireAuth, (req, res) => {
  const user = currentUser(req);
  const postId = idParam(req.params.id);
  run('DELETE FROM saved_community_posts WHERE user_id = ? AND post_id = ?', user.id, postId);
  res.json({ saved: false });
});

/* ── GET /api/community/posts/liked — user's liked posts ── */
communityRouter.get('/posts/liked', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = many<CommunityPostFull>(
    `${SELECT} JOIN liked_community_posts l ON l.post_id = cp.id
     WHERE l.user_id = ? AND cp.status = 'approved'
     ORDER BY l.created_at DESC`,
    user.id,
  );
  res.json({ items: rows.map(toPost) });
});

/* ── GET /api/community/liked-ids — post IDs liked by current user ── */
communityRouter.get('/liked-ids', requireAuth, (req, res) => {
  const user = currentUser(req);
  const rows = many<{ post_id: number }>(
    `SELECT post_id FROM liked_community_posts WHERE user_id = ?`,
    user.id,
  );
  res.json({ ids: rows.map(r => r.post_id) });
});

/* ── POST /api/community/posts/:id/like — like a post ───── */
communityRouter.post('/posts/:id/like', requireAuth, (req, res) => {
  const user = currentUser(req);
  const postId = idParam(req.params.id);
  const post = one<{ id: number; user_id: number; title: string; image_url: string }>(
    'SELECT id, user_id, title, image_url FROM community_posts WHERE id = ?',
    postId,
  );
  if (!post) throw new HttpError(404, 'Post not found');
  run('INSERT OR IGNORE INTO liked_community_posts (user_id, post_id) VALUES (?, ?)', user.id, postId);
  if (post.user_id !== user.id) {
    createNotification({
      userId: post.user_id,
      actorUserId: user.id,
      type: 'like',
      title: `liked your post`,
      message: post.title,
      imageUrl: post.image_url,
      link: '/community',
    });
  }
  res.json({ liked: true });
});

/* ── DELETE /api/community/posts/:id/like — unlike a post ─ */
communityRouter.delete('/posts/:id/like', requireAuth, (req, res) => {
  const user = currentUser(req);
  const postId = idParam(req.params.id);
  run('DELETE FROM liked_community_posts WHERE user_id = ? AND post_id = ?', user.id, postId);
  res.json({ liked: false });
});

/* ── GET /api/community/users — search community users by name or @username ── */
communityRouter.get('/users', (req, res) => {
  const q = String(req.query.q ?? '').trim().replace(/^@+/, '').toLowerCase();
  if (!q) {
    res.json({ items: [] });
    return;
  }

  const rows = many<{
    id: number;
    name: string;
    username: string;
    avatar_url: string;
    city: string;
    bio: string;
    post_count: number;
  }>(
    `SELECT u.id, u.name, u.username, u.avatar_url, u.city, u.bio,
            (SELECT COUNT(*) FROM community_posts cp WHERE cp.user_id = u.id AND cp.status = 'approved') AS post_count
       FROM users u
      WHERE u.status = 'active'
        AND (LOWER(u.name) LIKE ? OR LOWER(u.username) LIKE ?)
      ORDER BY post_count DESC, u.name ASC
      LIMIT 15`,
    `%${q}%`,
    `%${q}%`,
  );

  res.json({
    items: rows.map((u) => ({
      id: u.id,
      name: u.name,
      username: u.username ?? '',
      avatarUrl: u.avatar_url ?? '',
      city: u.city ?? 'Chennai',
      bio: u.bio ?? '',
      postCount: Number(u.post_count ?? 0),
    })),
  });
});

/* ── GET /api/community/creators/:userId — public creator details ── */
communityRouter.get('/creators/:userId', (req, res) => {
  const userId = idParam(req.params.userId);
  const creator = one<{
    id: number;
    name: string;
    username: string;
    email: string | null;
    bio: string;
    avatar_url: string;
    city: string;
    created_at: string;
  }>(
    `SELECT id, name, username, email, bio, avatar_url, city, created_at
       FROM users
      WHERE id = ? AND status = 'active'`,
    userId,
  );
  if (!creator) throw new HttpError(404, 'Creator not found');

  const postsCount = one<{ n: number }>(
    `SELECT COUNT(*) AS n FROM community_posts WHERE user_id = ? AND status = 'approved'`,
    userId,
  )?.n ?? 0;

  const propertiesCount = one<{ n: number }>(
    `SELECT COUNT(*) AS n FROM properties WHERE user_id = ? AND status = 'approved'`,
    userId,
  )?.n ?? 0;

  const cleanEmail =
    creator.email && !creator.email.endsWith('@madrasveedu.local') ? creator.email : '';

  res.json({
    creator: {
      id: creator.id,
      name: creator.name,
      username: creator.username ?? '',
      email: cleanEmail,
      bio: creator.bio ?? '',
      avatarUrl: creator.avatar_url ?? '',
      city: creator.city ?? 'Chennai',
      createdAt: creator.created_at,
      postsCount,
      propertiesCount,
    },
  });
});

/* ── POST /api/community/creators/:userId/callback — send callback enquiry to creator ── */
communityRouter.post('/creators/:userId/callback', requireAuth, (req, res) => {
  const targetUserId = idParam(req.params.userId);
  const me = currentUser(req);

  const target = one<{ id: number; name: string }>(
    `SELECT id, name FROM users WHERE id = ? AND status = 'active'`,
    targetUserId,
  );
  if (!target) throw new HttpError(404, 'Creator not found');

  const schema = z.object({
    phone: z.string().trim().max(20).optional(),
    message: z.string().trim().max(500).optional(),
  });
  const input = validate(schema, req.body);

  const phone = (input.phone || me.phone || '').trim();
  const email = me.email && !me.email.endsWith('@madrasveedu.local') ? me.email : '';
  if (!phone && !email) {
    throw new HttpError(400, 'Please enter a phone number or link your email so the creator can reach you.');
  }

  run(
    `INSERT INTO enquiries (property_id, user_id, target_user_id, name, email, phone, message, source)
     VALUES (NULL, ?, ?, ?, ?, ?, ?, 'community')`,
    me.id,
    targetUserId,
    me.name,
    email,
    phone || 'Via Email',
    input.message || 'Callback requested from Community profile',
  );

  if (targetUserId !== me.id) {
    createNotification({
      userId: targetUserId,
      actorUserId: me.id,
      type: 'callback',
      title: `requested a callback`,
      message: phone || email,
      link: '/my-listings',
    });
  }

  res.status(201).json({ message: `Callback request sent to ${target.name}!` });
});

/* ── Community Post Enquiries (Public Comments & Owner Replies) ── */
interface PostEnquiryRow {
  id: number;
  post_id: number;
  user_id: number;
  parent_id: number | null;
  message: string;
  created_at: string;
  author_name: string | null;
  author_username: string | null;
  author_avatar: string | null;
}

function toPostEnquiry(r: PostEnquiryRow) {
  return {
    id: r.id,
    postId: r.post_id,
    userId: r.user_id,
    parentId: r.parent_id ?? null,
    authorName: r.author_name ?? 'User',
    authorUsername: r.author_username ?? '',
    authorAvatar: r.author_avatar ?? '',
    message: r.message,
    createdAt: r.created_at,
  };
}

/* ── GET /api/community/posts/:id/enquiries — all comments & replies on a post ── */
communityRouter.get('/posts/:id/enquiries', (req, res) => {
  const postId = idParam(req.params.id);
  const post = one<{ id: number }>('SELECT id FROM community_posts WHERE id = ?', postId);
  if (!post) throw new HttpError(404, 'Post not found');

  const rows = many<PostEnquiryRow>(
    `SELECT cpe.*, u.name AS author_name, u.username AS author_username, u.avatar_url AS author_avatar
       FROM community_post_enquiries cpe
       LEFT JOIN users u ON u.id = cpe.user_id
      WHERE cpe.post_id = ?
      ORDER BY cpe.created_at DESC, cpe.id DESC`,
    postId,
  );
  res.json({ items: rows.map(toPostEnquiry) });
});

/* ── POST /api/community/posts/:id/enquiries — add comment or owner reply ── */
communityRouter.post('/posts/:id/enquiries', requireAuth, (req, res) => {
  const postId = idParam(req.params.id);
  const user = currentUser(req);

  const post = one<{ id: number; user_id: number; title: string; image_url: string }>(
    'SELECT id, user_id, title, image_url FROM community_posts WHERE id = ?',
    postId,
  );
  if (!post) throw new HttpError(404, 'Post not found');

  const schema = z.object({
    message: z.string().trim().min(1, 'Please enter a comment or enquiry').max(1000),
    parentId: z.coerce.number().int().positive().optional(),
  });
  const input = validate(schema, req.body);

  let parentComment: { id: number; user_id: number } | undefined;
  if (input.parentId) {
    if (post.user_id !== user.id) {
      throw new HttpError(403, 'Only the content owner can reply to comments');
    }
    parentComment = one<{ id: number; user_id: number }>(
      'SELECT id, user_id FROM community_post_enquiries WHERE id = ? AND post_id = ?',
      input.parentId,
      postId,
    );
    if (!parentComment) {
      throw new HttpError(404, 'Parent comment not found');
    }
  }

  const result = run(
    'INSERT INTO community_post_enquiries (post_id, user_id, parent_id, message) VALUES (?, ?, ?, ?)',
    postId,
    user.id,
    input.parentId ?? null,
    input.message,
  );

  if (parentComment && parentComment.user_id !== user.id) {
    createNotification({
      userId: parentComment.user_id,
      actorUserId: user.id,
      type: 'reply',
      title: `replied to your comment : `,
      message: input.message.slice(0, 120),
      imageUrl: post.image_url,
      link: '/community',
    });
  } else if (!input.parentId && post.user_id !== user.id) {
    createNotification({
      userId: post.user_id,
      actorUserId: user.id,
      type: 'comment',
      title: `commented on your post:`,
      message: input.message.slice(0, 120),
      imageUrl: post.image_url,
      link: '/community',
    });
  }

  const created = one<PostEnquiryRow>(
    `SELECT cpe.*, u.name AS author_name, u.username AS author_username, u.avatar_url AS author_avatar
       FROM community_post_enquiries cpe
       LEFT JOIN users u ON u.id = cpe.user_id
      WHERE cpe.id = ?`,
    Number(result.lastInsertRowid),
  );

  res.status(201).json({ item: created ? toPostEnquiry(created) : null });
});

/* ── DELETE /api/community/posts/:id/enquiries/:enquiryId — commenter or creator deletes one ── */
communityRouter.delete('/posts/:id/enquiries/:enquiryId', requireAuth, (req, res) => {
  const postId = idParam(req.params.id);
  const enquiryId = idParam(req.params.enquiryId);
  const user = currentUser(req);

  const post = one<{ id: number; user_id: number }>(
    'SELECT id, user_id FROM community_posts WHERE id = ?',
    postId,
  );
  if (!post) throw new HttpError(404, 'Post not found');

  const enquiry = one<{ id: number; user_id: number }>(
    'SELECT id, user_id FROM community_post_enquiries WHERE id = ? AND post_id = ?',
    enquiryId,
    postId,
  );
  if (!enquiry) throw new HttpError(404, 'Comment not found');

  if (enquiry.user_id !== user.id && post.user_id !== user.id) {
    throw new HttpError(403, 'You can only delete your own comment');
  }

  run('DELETE FROM community_post_enquiries WHERE id = ?', enquiryId);
  res.json({ deleted: true });
});

/* ── DELETE /api/community/posts/:id/enquiries — content creator ONLY deletes ALL enquiries ── */
communityRouter.delete('/posts/:id/enquiries', requireAuth, (req, res) => {
  const postId = idParam(req.params.id);
  const user = currentUser(req);

  const post = one<{ id: number; user_id: number }>(
    'SELECT id, user_id FROM community_posts WHERE id = ?',
    postId,
  );
  if (!post) throw new HttpError(404, 'Post not found');
  if (post.user_id !== user.id) {
    throw new HttpError(403, 'Only the content creator can delete all enquiries on this post');
  }

  run('DELETE FROM community_post_enquiries WHERE post_id = ?', postId);
  res.json({ deletedAll: true });
});

