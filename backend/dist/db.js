import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';
fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
fs.mkdirSync(config.uploadDir, { recursive: true });
export const db = new DatabaseSync(config.dbPath);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
  PRAGMA foreign_keys = ON;
`);
/**
 * Shared schema. The same statements live in MV-Admin and MV-App backends;
 * every one is idempotent, so whichever backend starts first creates the tables.
 */
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT UNIQUE COLLATE NOCASE,
    phone         TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'blocked')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS properties (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title            TEXT NOT NULL,
    description      TEXT NOT NULL DEFAULT '',
    listing_type     TEXT NOT NULL CHECK (listing_type IN ('sale', 'rent')),
    property_type    TEXT NOT NULL,
    bhk              INTEGER,
    bathrooms        INTEGER,
    area_sqft        INTEGER NOT NULL,
    price            INTEGER NOT NULL,
    locality         TEXT NOT NULL,
    city             TEXT NOT NULL DEFAULT 'Chennai',
    address          TEXT NOT NULL DEFAULT '',
    furnishing       TEXT NOT NULL DEFAULT 'unfurnished',
    amenities        TEXT NOT NULL DEFAULT '[]',
    images           TEXT NOT NULL DEFAULT '[]',
    contact_name     TEXT NOT NULL,
    contact_phone    TEXT NOT NULL,
    posted_by        TEXT NOT NULL DEFAULT 'owner' CHECK (posted_by IN ('owner', 'agent', 'builder')),
    status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    rejection_reason TEXT,
    is_featured      INTEGER NOT NULL DEFAULT 0,
    source           TEXT NOT NULL CHECK (source IN ('website', 'app', 'admin')),
    views            INTEGER NOT NULL DEFAULT 0,
    reviewed_by      INTEGER REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at      TEXT,
    extra_details    TEXT NOT NULL DEFAULT '{}',
    created_at       TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status, created_at);
  CREATE INDEX IF NOT EXISTS idx_properties_user ON properties(user_id);

  CREATE TABLE IF NOT EXISTS enquiries (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
    name        TEXT NOT NULL,
    email       TEXT NOT NULL DEFAULT '',
    phone       TEXT NOT NULL,
    message     TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS shortlists (
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    property_id INTEGER NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, property_id)
  );

  CREATE TABLE IF NOT EXISTS builders (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    name             TEXT NOT NULL,
    logo             TEXT NOT NULL DEFAULT '',
    operating_areas  TEXT NOT NULL DEFAULT '',
    total_projects   INTEGER NOT NULL DEFAULT 0,
    ongoing_projects INTEGER NOT NULL DEFAULT 0,
    link             TEXT NOT NULL DEFAULT '',
    is_active        INTEGER NOT NULL DEFAULT 1,
    created_at       TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS youtube_links (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    youtube_url TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category    TEXT NOT NULL DEFAULT 'Virtual Tours',
    is_active   INTEGER NOT NULL DEFAULT 1,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS site_content (
    id          TEXT PRIMARY KEY,
    section_key TEXT NOT NULL,
    title       TEXT NOT NULL,
    subtitle    TEXT NOT NULL DEFAULT '',
    link        TEXT NOT NULL DEFAULT '',
    is_active   INTEGER NOT NULL DEFAULT 1,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_site_content_section ON site_content(section_key, is_active);
`);
try {
    const cnt = one('SELECT COUNT(*) AS n FROM site_content');
    if (cnt && cnt.n === 0) {
        const defaultContent = [
            { id: 'g-1', section_key: 'guide', title: 'Homebuyer Legal Due Diligence Checklist', subtitle: 'EC, Patta, Chitta & TNRERA verification steps', link: '/contact-us' },
            { id: 'g-2', section_key: 'guide', title: 'First-Time Apartment Buyer Guide: Chennai Edition', subtitle: 'Carpet area vs super-builtup ratio & UDS calculations', link: '/contact-us' },
            { id: 'g-3', section_key: 'guide', title: 'NRI Property Investment & FEMA Tax Handbook', subtitle: 'NRE/NRO accounts, PoA execution & tax exemptions', link: '/contact-us' },
            { id: 'g-4', section_key: 'guide', title: 'Tamil Nadu Stamp Duty & Registration Guide (2025-2026)', subtitle: 'Registration charges & guideline values in Tamil Nadu', link: '/contact-us' },
            { id: 'bl-1', section_key: 'blogs', title: 'Chennai Real Estate Market Trends: OMR, Porur & ECR Price Growth', subtitle: 'Market Trends · MadrasVeedu Research', link: '/blogs/chennai-real-estate-trends-2026' },
            { id: 'bl-2', section_key: 'blogs', title: 'How to Verify CMDA & DTCP Approvals for Plots and Flats in Chennai', subtitle: 'Legal Due-Diligence · Legal Desk', link: '/blogs/cmda-approval-checklist' },
            { id: 'bl-3', section_key: 'blogs', title: 'Why UDS (Undivided Share of Land) is the Most Important Number in Chennai', subtitle: 'Buyer Education · Advisory Team', link: '/blogs/uds-undivided-share-importance' },
            { id: 'c-1', section_key: 'careers', title: 'Real Estate Portfolio Advisor', subtitle: 'Advisory & Sales · Chennai (Anna Nagar & OMR)', link: 'mailto:careers@madrasveedu.com' },
            { id: 'c-2', section_key: 'careers', title: 'Full Stack Web & Mobile Engineer', subtitle: 'Technology · Chennai / Hybrid', link: 'mailto:careers@madrasveedu.com' },
            { id: 'c-3', section_key: 'careers', title: 'Field Verification Specialist', subtitle: 'Operations & Legal · Chennai (South & Central)', link: 'mailto:careers@madrasveedu.com' },
            { id: 'c-4', section_key: 'careers', title: 'Digital Marketing & Content Lead', subtitle: 'Growth Marketing · Chennai', link: 'mailto:careers@madrasveedu.com' },
            { id: 'ad-1', section_key: 'ads', title: 'OMR Luxury Flats Festival', subtitle: 'Home Hero Banner · OMR', link: '/properties?locality=OMR' },
            { id: 'ad-2', section_key: 'ads', title: 'Zero Brokerage Owner Homes', subtitle: 'Search Top Strip · Chennai', link: '/properties?listingType=sale' },
        ];
        for (const item of defaultContent) {
            db.exec(`INSERT OR IGNORE INTO site_content (id, section_key, title, subtitle, link, is_active)
         VALUES ('${item.id}', '${item.section_key}', '${item.title.replace(/'/g, "''")}', '${item.subtitle.replace(/'/g, "''")}', '${item.link.replace(/'/g, "''")}', 1)`);
        }
    }
}
catch {
    // Ignore
}
try {
    db.exec("ALTER TABLE properties ADD COLUMN extra_details TEXT NOT NULL DEFAULT '{}'");
}
catch {
    // Column already exists
}
// Allow nullable email for mobile-OTP users on existing databases
const userCols = db.prepare('PRAGMA table_info(users)').all();
const emailCol = userCols.find((c) => c.name === 'email');
if (emailCol?.notnull === 1) {
    db.exec(`
    PRAGMA foreign_keys = OFF;
    BEGIN;
    CREATE TABLE users_new (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT NOT NULL,
      email         TEXT UNIQUE COLLATE NOCASE,
      phone         TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'user',
      status        TEXT NOT NULL DEFAULT 'active',
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );
    INSERT INTO users_new (id, name, email, phone, password_hash, role, status, created_at)
    SELECT id, name,
      CASE WHEN email LIKE '%@madrasveedu.local' THEN NULL ELSE email END,
      phone, password_hash, role, status, created_at
    FROM users;
    DROP TABLE users;
    ALTER TABLE users_new RENAME TO users;
    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
}
/** node:sqlite returns loosely typed rows; this narrows them to our row shapes. */
export function one(sql, ...params) {
    return db.prepare(sql).get(...params);
}
export function many(sql, ...params) {
    return db.prepare(sql).all(...params);
}
export function run(sql, ...params) {
    return db.prepare(sql).run(...params);
}
