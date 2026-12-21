import express from 'express';
import fs from 'fs';
import path from 'path';
import { PORT } from './server/config.ts';
import adminRoutes from './server/routes/adminRoutes.ts';
import authRoutes from './server/routes/authRoutes.ts';
import inpatientRoutes from './server/routes/inpatientRoutes.ts';
import operationsRoutes from './server/routes/operationsRoutes.ts';
import { ensureSeedData } from './server/services/seedData.ts';

// Initialize JSON data files with fictional demonstration records
ensureSeedData();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '5mb' }));

// Minimal security headers without blocking iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Mount modular API route blueprints
app.use('/api/auth', authRoutes);
app.use('/api', operationsRoutes);
app.use('/api', inpatientRoutes);
app.use('/api', adminRoutes);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MediCore Hospital Administration Simulator listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MediCore server:', err);
  process.exit(1);
});
