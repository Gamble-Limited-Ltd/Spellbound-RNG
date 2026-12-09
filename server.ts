import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

interface DevGiftCodeRecord {
  code: string;
  amount: number;
  note: string;
  maxUses: number;
  uses: number;
  createdAt: number;
}

const devGiftCodes = new Map<string, DevGiftCodeRecord>();

function generateGiftCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += chars[Math.floor(Math.random() * chars.length)];
    part2 += chars[Math.floor(Math.random() * chars.length)];
  }
  return `APEX-${part1}-${part2}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health & architecture metadata endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'spellbound-rng',
      phase: 4,
      timestamp: Date.now(),
    });
  });

  // Dev Account mints a shareable Apex Token gift code
  app.post('/api/dev-gifts', (req, res) => {
    const { isDevAccount, amount, note, multiUse } = req.body ?? {};
    if (isDevAccount !== true) {
      res.status(403).json({ error: 'Only the Dev Account can mint Apex Token gift codes.' });
      return;
    }
    const cleanAmount = Math.floor(Number(amount));
    if (!Number.isFinite(cleanAmount) || cleanAmount < 1 || cleanAmount > 100_000) {
      res.status(400).json({ error: 'Gift amount must be between 1 and 100,000 Apex Tokens.' });
      return;
    }

    let code = generateGiftCode();
    while (devGiftCodes.has(code)) {
      code = generateGiftCode();
    }

    const record: DevGiftCodeRecord = {
      code,
      amount: cleanAmount,
      note: typeof note === 'string' && note.trim() ? note.trim().slice(0, 60) : 'Dev Blessing',
      maxUses: multiUse ? 25 : 1,
      uses: 0,
      createdAt: Date.now(),
    };
    devGiftCodes.set(code, record);

    res.json({
      code: record.code,
      amount: record.amount,
      note: record.note,
      maxUses: record.maxUses,
    });
  });

  // Any player redeems an active Dev Gift Code to receive Apex Tokens
  app.post('/api/dev-gifts/redeem', (req, res) => {
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    if (!rawCode) {
      res.status(400).json({ error: 'Enter a valid gift code.' });
      return;
    }

    const record = devGiftCodes.get(rawCode);
    if (!record) {
      res.status(404).json({ error: 'Gift code not found or already expired.' });
      return;
    }
    if (record.uses >= record.maxUses) {
      devGiftCodes.delete(rawCode);
      res.status(410).json({ error: 'This gift code has already been fully claimed.' });
      return;
    }

    record.uses += 1;
    if (record.uses >= record.maxUses) {
      devGiftCodes.delete(rawCode);
    }

    res.json({
      amount: record.amount,
      note: record.note,
      remainingUses: Math.max(0, record.maxUses - record.uses),
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Spellbound RNG] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Spellbound RNG] Failed to start server:', err);
  process.exit(1);
});
