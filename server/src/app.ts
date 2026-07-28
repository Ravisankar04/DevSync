import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { env, isAiConfigured, isDbConfigured, isSupabaseConfigured } from './config/env.js';
import { errorHandler, ok } from './lib/http.js';
import { apiLimiter, csrfProtection } from './middleware/security.js';
import { projectsRouter } from './routes/projects.js';
import { filesRouter } from './routes/files.js';
import { messagesRouter } from './routes/messages.js';
import { commentsRouter } from './routes/comments.js';
import { invitesRouter, inviteActionsRouter } from './routes/invites.js';
import { notificationsRouter } from './routes/notifications.js';
import { usersRouter } from './routes/users.js';
import { aiRouter } from './routes/ai.js';
import { executeRouter } from './routes/execute.js';
import { searchRouter } from './routes/search.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    }),
  );
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  app.use('/api', apiLimiter);
  app.use('/api', csrfProtection);

  app.get('/health', (_req, res) => {
    ok(res, {
      status: 'ok',
      service: 'devsync-api',
      timestamp: new Date().toISOString(),
      features: {
        database: isDbConfigured,
        supabase: isSupabaseConfigured,
        ai: isAiConfigured,
      },
    });
  });

  app.use('/api/projects', projectsRouter);
  app.use('/api/projects/:projectId/files', filesRouter);
  app.use('/api/projects/:projectId/messages', messagesRouter);
  app.use('/api/projects/:projectId/comments', commentsRouter);
  app.use('/api/projects/:projectId/invites', invitesRouter);
  app.use('/api/invites', inviteActionsRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/execute', executeRouter);
  app.use('/api/search', searchRouter);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  app.use(errorHandler);
  return app;
}
