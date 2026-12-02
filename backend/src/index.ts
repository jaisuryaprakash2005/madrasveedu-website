import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import './db.js';
import { errorHandler } from './http.js';
import { connectMongo, isMongoConnected } from './mongo.js';
import { authRouter } from './routes/auth.js';
import { communityRouter } from './routes/community.js';
import { metaRouter } from './routes/meta.js';
import { myRouter } from './routes/my.js';
import { notificationsRouter } from './routes/notifications.js';
import { propertiesRouter } from './routes/properties.js';
import { shortlistRouter } from './routes/shortlist.js';

const app = express();

app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(config.uploadDir, { maxAge: '7d', fallthrough: false }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'mv-website-backend', mongodb: isMongoConnected() ? 'connected' : 'disconnected' });
});
app.use('/api/auth', authRouter);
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
  console.log(`MadrasVeedu Website API running on http://192.168.68.101:${config.port} (and http://localhost:${config.port})`);
  console.log(`Database: ${config.dbPath}`);
});
