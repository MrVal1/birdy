import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.PORT || 3001);
const DB_PATH = process.env.DB_PATH || '/data/faune.db';
const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5 Mo
const PROFILE_RE = /^[a-zA-Z0-9_-]{2,48}$/;

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    sync_code TEXT PRIMARY KEY,
    state_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
`);

const stmtGet = db.prepare('SELECT state_json, updated_at FROM profiles WHERE sync_code = ?');
const stmtUpsert = db.prepare(`
  INSERT INTO profiles (sync_code, state_json, updated_at)
  VALUES (?, ?, ?)
  ON CONFLICT(sync_code) DO UPDATE SET
    state_json = excluded.state_json,
    updated_at = excluded.updated_at
`);

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  const pathname = url.pathname;

  if (pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, {
      ok: true,
      engine: 'node:sqlite',
      dbPath: path.basename(DB_PATH),
      timestamp: Date.now(),
    });
    return;
  }

  if (pathname === '/api/state') {
    const rawProfile = (url.searchParams.get('profile') || 'default').trim();
    const profile = PROFILE_RE.test(rawProfile) ? rawProfile : 'default';

    if (req.method === 'GET') {
      const row = stmtGet.get(profile);
      if (!row) {
        sendJson(res, 200, { profile, state: null, updatedAt: 0 });
        return;
      }
      try {
        const parsed = JSON.parse(row.state_json);
        sendJson(res, 200, { profile, state: parsed, updatedAt: row.updated_at });
      } catch {
        sendJson(res, 200, { profile, state: null, updatedAt: 0 });
      }
      return;
    }

    if (req.method === 'PUT') {
      try {
        const raw = await readBody(req);
        const body = JSON.parse(raw || '{}');
        if (!body || typeof body !== 'object' || !body.state || typeof body.state !== 'object') {
          sendJson(res, 400, { error: 'Champ "state" requis.' });
          return;
        }
        const now = typeof body.updatedAt === 'number' && body.updatedAt > 0 ? body.updatedAt : Date.now();
        stmtUpsert.run(profile, JSON.stringify(body.state), now);
        sendJson(res, 200, { ok: true, profile, updatedAt: now });
      } catch (err) {
        if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
          sendJson(res, 413, { error: 'Payload trop volumineux (max 5 Mo).' });
        } else {
          sendJson(res, 400, { error: 'JSON invalide.' });
        }
      }
      return;
    }
  }

  sendJson(res, 404, { error: 'Endpoint introuvable' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[faune-api] Listening on http://0.0.0.0:${PORT} (DB: ${DB_PATH})`);
});

process.on('SIGTERM', () => {
  try {
    db.close();
  } catch {
    // ignore
  }
  server.close(() => process.exit(0));
});
