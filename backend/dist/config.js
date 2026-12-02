import path from 'node:path';
import { fileURLToPath } from 'node:url';
// src/ (or dist/) -> backend -> MV-Website -> MadrasVeedu
const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..', '..', '..');
export const config = {
    port: Number(process.env.PORT ?? 5000),
    jwtSecret: process.env.JWT_SECRET ?? 'mv-website-dev-secret-change-me',
    /** All three backends share one database so admin approvals show up everywhere. */
    dbPath: path.resolve(process.env.DB_PATH ?? path.join(projectRoot, 'data', 'madrasveedu.db')),
    uploadDir: path.resolve(process.env.UPLOAD_DIR ?? path.join(projectRoot, 'data', 'uploads')),
    corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173').split(',').map((s) => s.trim()),
    mongoUri: process.env.MONGODB_URI ?? '',
    /** Where a property posted through this backend came from. */
    source: 'website',
};
