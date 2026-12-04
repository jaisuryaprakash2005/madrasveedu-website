import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import './db.js';
import { errorHandler } from './http.js';
import { connectMongo, isMongoConnected } from './mongo.js';
import { authRouter } from './routes/auth.js';
import { communityRouter } from './routes/community.js';
import { contactRouter } from './routes/contact.js';
import { metaRouter } from './routes/meta.js';
import { myRouter } from './routes/my.js';
import { notificationsRouter } from './routes/notifications.js';
import { propertiesRouter } from './routes/properties.js';
import { shortlistRouter } from './routes/shortlist.js';
import { authLimiter, securityHeaders } from './security.js';

const app = express();

app.disable('x-powered-by');
// Behind a reverse proxy (nginx, Render, Railway…) set TRUST_PROXY=1 so rate limits see the real client IP.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.use(securityHeaders);
app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d', fallthrough: false }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'mv-website-backend', mongodb: isMongoConnected() ? 'connected' : 'disconnected' });
});
for (const p of ['/api/auth/login', '/api/auth/register', '/api/auth/send-otp', '/api/auth/verify-otp', '/api/auth/firebase-phone-login', '/api/auth/firebase-google-login']) {
  app.use(p, authLimiter);
}
app.use('/api/auth', authRouter);
app.use('/api/enquiries', contactRouter);
app.use('/api/community', communityRouter);
app.use('/api/properties', propertiesRouter);
app.use('/api/my', myRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/shortlist', shortlistRouter);
app.use('/api/meta', metaRouter);

app.use((_req, res) => {
  res.status(404).json({ message: 'Not found' });
});
app.use(errorHandler);

void connectMongo();

app.listen(config.port, '0.0.0.0', () => {
  console.log(`MadrasVeedu Website API running on http://localhost:${config.port}`);
  console.log(`Database: ${config.dbPath}`);
});
