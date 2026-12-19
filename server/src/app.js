import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import { COMPUTER_BRANDS, HARAMAYA_DEPARTMENTS, STATUS_LABELS } from './utils/constants.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  // Required on Render / reverse proxies so rate-limiter and secure cookies see client IP & HTTPS
  if (env.isProd) {
    app.set('trust proxy', 1);
  }

  const configuredOrigins = env.clientOrigin
    ? env.clientOrigin
        .split(',')
        .map((o) => o.trim().replace(/\/+$/, ''))
        .filter(Boolean)
    : [];

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'", ...configuredOrigins],
        },
      },
    })
  );

  app.use((req, res, next) => {
    const host = req.get('host');
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalizedOrigin = origin.trim().replace(/\/+$/, '');
        let isSameHost = false;
        if (host) {
          try {
            isSameHost = new URL(normalizedOrigin).host.toLowerCase() === host.toLowerCase();
          } catch {
            isSameHost = false;
          }
        }
        const isVercelPreview =
          env.allowVercelPreviews && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalizedOrigin);

        if (
          isSameHost ||
          isVercelPreview ||
          configuredOrigins.includes(normalizedOrigin) ||
          env.nodeEnv === 'development'
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })(req, res, next);
  });
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));
  app.use(cookieParser());

  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      service: 'HU-PCReg API',
      status: 'healthy',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/meta', (req, res) => {
    res.json({
      success: true,
      departments: HARAMAYA_DEPARTMENTS,
      brands: COMPUTER_BRANDS,
      statuses: STATUS_LABELS,
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/registrations', registrationRoutes);
  app.use('/api/admin', adminRoutes);

  // Serve built React frontend if present; otherwise provide a clean API root status
  const clientDistDir = path.resolve(__dirname, '../../client/dist');
  const clientIndexHtml = path.join(clientDistDir, 'index.html');
  if (env.nodeEnv !== 'test' && fs.existsSync(clientIndexHtml)) {
    app.use(express.static(clientDistDir));
    app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
      res.sendFile(clientIndexHtml);
    });
  } else {
    app.get('/', (req, res) => {
      res.json({
        success: true,
        service: 'HU-PCReg API',
        status: 'running',
        health: '/api/health',
      });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
