import crypto from 'crypto';
import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// NOTE: Gift codes are stored in process memory for Phase B stabilization.
// A persistent database collection/table (Firestore or PostgreSQL) is required before production multi-instance deployment (see Phase C architecture).
export interface DevGiftCodeRecord {
  code: string;
  amount: number;
  note: string;
  maxUses: number;
  uses: number;
  claimedBy: Set<string>;
  createdAt: number;
}

const DEV_SESSION_COOKIE = 'spellbound_dev_session';

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

function generateGiftCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += chars[crypto.randomInt(0, chars.length)];
    part2 += chars[crypto.randomInt(0, chars.length)];
  }
  return `APEX-${part1}-${part2}`;
}

export interface ServerAppOptions {
  devAdminSecret?: string;
  productionMode?: boolean;
}

export function createApiApp(options?: ServerAppOptions) {
  const prod = options?.productionMode ?? isProduction;
  const configuredSecret = (options?.devAdminSecret ?? process.env.DEV_ADMIN_SECRET ?? '').trim();
  const ephemeralLocalSecret =
    !configuredSecret && !prod ? crypto.randomBytes(12).toString('hex') : '';
  const effectiveDevSecret = configuredSecret || ephemeralLocalSecret;
  const signingKey = crypto
    .createHash('sha256')
    .update(`spellbound-dev-signing:${effectiveDevSecret || crypto.randomBytes(16).toString('hex')}`)
    .digest();

  if (!configuredSecret && !prod) {
    console.log(
      `[Spellbound RNG] Local Dev Admin Secret (this session): ${ephemeralLocalSecret}`,
    );
  }

  const devGiftCodes = new Map<string, DevGiftCodeRecord>();
  const rateWindows = new Map<string, { count: number; resetAt: number }>();

  function isRateLimited(ip: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const entry = rateWindows.get(ip);
    if (!entry || now > entry.resetAt) {
      rateWindows.set(ip, { count: 1, resetAt: now + windowMs });
      return false;
    }
    entry.count += 1;
    return entry.count > limit;
  }

  function createSessionToken(): string {
    const exp = Date.now() + 1000 * 60 * 60 * 8; // 8 hours
    const payload = `${exp}`;
    const sig = crypto.createHmac('sha256', signingKey).update(payload).digest('hex');
    return `${payload}.${sig}`;
  }

  function verifySessionToken(token: string | undefined): boolean {
    if (!token || !effectiveDevSecret) return false;
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return false;
    const exp = Number(payload);
    if (!Number.isFinite(exp) || Date.now() > exp) return false;
    const expected = crypto.createHmac('sha256', signingKey).update(payload).digest('hex');
    return timingSafeMatch(sig, expected);
  }

  function isDevAuthorized(req: express.Request): boolean {
    if (!effectiveDevSecret) return false;
    const headerSecret = req.header('x-dev-admin-secret');
    if (typeof headerSecret === 'string' && headerSecret.length > 0) {
      return timingSafeMatch(headerSecret, effectiveDevSecret);
    }
    const cookies = parseCookies(req.headers.cookie);
    return verifySessionToken(cookies[DEV_SESSION_COOKIE]);
  }

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'spellbound-rng',
      version: '1.0.0',
      phase: 8,
      timestamp: Date.now(),
    });
  });

  app.get('/api/dev-auth/status', (req, res) => {
    res.json({
      authorized: isDevAuthorized(req),
      devToolsEnabled: !prod || Boolean(configuredSecret),
    });
  });

  app.post('/api/dev-auth/verify', (req, res) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(`auth:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'Too many authentication attempts. Try again shortly.' });
      return;
    }
    if (!effectiveDevSecret) {
      res.status(503).json({ error: 'Developer access is disabled in this environment.' });
      return;
    }
    const submitted = typeof req.body?.secret === 'string' ? req.body.secret.trim() : '';
    if (!submitted || !timingSafeMatch(submitted, effectiveDevSecret)) {
      res.status(403).json({ error: 'Invalid Developer Admin Secret.' });
      return;
    }

    const token = createSessionToken();
    res.cookie(DEV_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: prod,
      maxAge: 1000 * 60 * 60 * 8,
      path: '/',
    });
    res.json({ authorized: true });
  });

  app.post('/api/dev-auth/logout', (_req, res) => {
    res.clearCookie(DEV_SESSION_COOKIE, { path: '/' });
    res.json({ authorized: false });
  });

  // Only server-verified Developer sessions or valid X-Dev-Admin-Secret header can mint codes
  app.post('/api/dev-gifts', (req, res) => {
    if (!isDevAuthorized(req)) {
      res.status(403).json({ error: 'Developer authorization is required to mint gift codes.' });
      return;
    }

    const { amount, note, multiUse } = req.body ?? {};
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
      claimedBy: new Set<string>(),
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

  // Any player redeems an active Dev Gift Code once per player/client
  app.post('/api/dev-gifts/redeem', (req, res) => {
    const ip = req.ip || 'unknown';
    if (isRateLimited(`redeem:${ip}`, 30, 60_000)) {
      res.status(429).json({ error: 'Too many code redemption attempts. Please wait a moment.' });
      return;
    }

    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    if (!/^APEX-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(rawCode)) {
      res.status(400).json({ error: 'Enter a valid gift code (APEX-XXXX-YYYY).' });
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

    const rawClientId =
      typeof req.body?.clientId === 'string' && req.body.clientId.trim().length >= 8
        ? req.body.clientId.trim().slice(0, 64)
        : '';
    const redeemerKey = rawClientId || `ip:${ip}`;
    if (record.claimedBy.has(redeemerKey)) {
      res.status(409).json({ error: 'You have already claimed this gift code.' });
      return;
    }

    record.claimedBy.add(redeemerKey);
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

  return app;
}

async function startServer() {
  const app = createApiApp();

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

if (process.env.SPELLBOUND_NO_LISTEN !== '1') {
  startServer().catch((err) => {
    console.error('[Spellbound RNG] Failed to start server:', err);
    process.exit(1);
  });
}
