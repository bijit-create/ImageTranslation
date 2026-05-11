import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import translateHandler from './api/translate.js';
import analyzeHandler from './api/analyze.js';
import editHandler from './api/edit.js';
import generateHandler from './api/generate.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = parseInt(process.env.PORT || '10000', 10);

const app = express();
app.use(express.json({ limit: '10mb' }));

app.all('/api/translate', (req, res) => translateHandler(req as any, res as any));
app.all('/api/analyze', (req, res) => analyzeHandler(req as any, res as any));
app.all('/api/edit', (req, res) => editHandler(req as any, res as any));
app.all('/api/generate', (req, res) => generateHandler(req as any, res as any));

const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));
app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));

app.listen(PORT, '0.0.0.0', () => console.log(`Server running on port ${PORT}`));
