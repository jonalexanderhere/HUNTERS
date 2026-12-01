import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { app } from './app.js';

const distDir = path.resolve(process.cwd(), 'dist');

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const port = Number(process.env.PORT) || 3001;

app.listen(port, () => {
  console.log(`HUNTERS API server listening on http://localhost:${port}`);
});
