import { Router } from 'express';
import { many, one } from '../db.js';

export const metaRouter = Router();

/** Counts used on the home page (live listings, popular localities, by type). */
metaRouter.get('/stats', (_req, res) => {
  const live = one<{ n: number }>("SELECT COUNT(*) AS n FROM properties WHERE status = 'approved'")!.n;
  // True number of localities with live listings (`localities` below is only the top 12).
  const localityCount = one<{ n: number }>(
    "SELECT COUNT(DISTINCT locality) AS n FROM properties WHERE status = 'approved'",
  )!.n;
  const localities = many<{ locality: string; count: number }>(
    `SELECT locality, COUNT(*) AS count FROM properties WHERE status = 'approved'
      GROUP BY locality ORDER BY count DESC, locality LIMIT 12`,
  );
  const byListing = many<{ listingType: string; count: number }>(
    `SELECT listing_type AS listingType, COUNT(*) AS count FROM properties WHERE status = 'approved' GROUP BY listing_type`,
  );
  const byType = many<{ propertyType: string; count: number }>(
    `SELECT property_type AS propertyType, COUNT(*) AS count FROM properties WHERE status = 'approved' GROUP BY property_type`,
  );
  res.json({ liveListings: live, localityCount, localities, byListing, byType });
});

function getLiveBuilderCounts(): Map<string, { total: number; ongoing: number }> {
  const counts = new Map<string, { total: number; ongoing: number }>();
  const rows = many<{ extra_details: string | null }>(
    `SELECT extra_details FROM properties WHERE status = 'approved'`,
  );
  for (const row of rows) {
    if (!row.extra_details) continue;
    try {
      const parsed = JSON.parse(row.extra_details) as Record<string, unknown>;
      const rawName = typeof parsed.builderName === 'string' ? parsed.builderName.trim() : '';
      if (!rawName) continue;
      const key = rawName.toLowerCase();
      const entry = counts.get(key) ?? { total: 0, ongoing: 0 };
      entry.total += 1;
      if (parsed.propertyStatus === 'Under Construction') {
        entry.ongoing += 1;
      }
      counts.set(key, entry);
    } catch {
      // Ignore malformed JSON in extra_details
    }
  }
  return counts;
}

metaRouter.get('/builders', (_req, res) => {
  const rows = many<{
    id: number;
    name: string;
    logo: string;
    operatingAreas: string;
    link: string;
  }>(
    `SELECT id, name, logo, operating_areas AS operatingAreas, link
       FROM builders WHERE is_active = 1 ORDER BY id DESC`,
  );
  const counts = getLiveBuilderCounts();
  const items = rows.map((b) => {
    const match = counts.get(b.name.trim().toLowerCase()) ?? { total: 0, ongoing: 0 };
    return {
      ...b,
      totalProjects: match.total,
      ongoingProjects: match.ongoing,
    };
  });
  res.json({ items });
});

metaRouter.get('/youtube-links', (_req, res) => {
  const items = many<Record<string, unknown>>(
    `SELECT id, title, youtube_url AS youtubeUrl, description, category
       FROM youtube_links WHERE is_active = 1 ORDER BY id DESC`,
  );
  res.json({ items });
});

metaRouter.get('/content/:sectionKey', (req, res) => {
  const sectionKey = req.params.sectionKey;
  const items = many<Record<string, unknown>>(
    `SELECT id, section_key AS sectionKey, title, subtitle, image_url AS imageUrl, link, is_active AS isActive, sort_order AS sortOrder, created_at AS createdAt
       FROM site_content WHERE section_key = ? AND is_active = 1 ORDER BY sort_order ASC, created_at DESC`,
    sectionKey,
  );
  res.json({ items: items.map((x) => ({ ...x, active: x.isActive === 1, isActive: x.isActive === 1 })) });
});
