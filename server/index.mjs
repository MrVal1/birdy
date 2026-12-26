import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.PORT || 3001);
const DB_PATH = process.env.DB_PATH || '/data/faune.db';
const MAX_BODY_BYTES = 10 * 1024 * 1024; // 10 Mo
const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 Mo binaire
const PROFILE_RE = /^[a-zA-Z0-9_-]{2,48}$/;
const PHOTO_ID_RE = /^[a-f0-9]{12,32}$/;

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec(`
  CREATE TABLE IF NOT EXISTS profiles (
    sync_code TEXT PRIMARY KEY,
    state_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS profile_auth (
    sync_code TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    pin_hash TEXT,
    pin_salt TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY,
    sync_code TEXT NOT NULL,
    mime TEXT NOT NULL,
    data_blob BLOB NOT NULL,
    created_at INTEGER NOT NULL
  );
`);

const stmtGetState = db.prepare('SELECT state_json, updated_at FROM profiles WHERE sync_code = ?');
const stmtUpsertState = db.prepare(`
  INSERT INTO profiles (sync_code, state_json, updated_at)
  VALUES (?, ?, ?)
  ON CONFLICT(sync_code) DO UPDATE SET
    state_json = excluded.state_json,
    updated_at = excluded.updated_at
`);
const stmtGetAuth = db.prepare(
  'SELECT sync_code, display_name, pin_hash, pin_salt, created_at FROM profile_auth WHERE sync_code = ?'
);
const stmtUpsertAuth = db.prepare(`
  INSERT INTO profile_auth (sync_code, display_name, pin_hash, pin_salt, created_at)
  VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(sync_code) DO UPDATE SET
    display_name = excluded.display_name,
    pin_hash = excluded.pin_hash,
    pin_salt = excluded.pin_salt
`);
const stmtListProfiles = db.prepare(`
  SELECT
    c.sync_code AS code,
    COALESCE(a.display_name, c.sync_code) AS display_name,
    CASE WHEN a.pin_hash IS NOT NULL AND a.pin_hash <> '' THEN 1 ELSE 0 END AS has_pin,
    COALESCE(p.updated_at, a.created_at, 0) AS updated_at
  FROM (
    SELECT sync_code FROM profiles
    UNION
    SELECT sync_code FROM profile_auth
  ) c
  LEFT JOIN profiles p ON p.sync_code = c.sync_code
  LEFT JOIN profile_auth a ON a.sync_code = c.sync_code
  ORDER BY updated_at DESC
`);
const stmtInsertPhoto = db.prepare(`
  INSERT INTO photos (id, sync_code, mime, data_blob, created_at)
  VALUES (?, ?, ?, ?, ?)
`);
const stmtGetPhoto = db.prepare('SELECT id, sync_code, mime, data_blob FROM photos WHERE id = ?');
const stmtDeletePhoto = db.prepare('DELETE FROM photos WHERE id = ? AND sync_code = ?');

function hashPin(pin, saltHex) {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(String(pin), salt, 32);
  return {
    hashHex: derived.toString('hex'),
    saltHex: salt.toString('hex'),
  };
}

function verifyPin(syncCode, reqPin) {
  const auth = stmtGetAuth.get(syncCode);
  if (!auth || !auth.pin_hash || !auth.pin_salt) return true;
  if (!reqPin || typeof reqPin !== 'string') return false;
  try {
    const { hashHex } = hashPin(reqPin.trim(), auth.pin_salt);
    const a = Buffer.from(hashHex, 'hex');
    const b = Buffer.from(auth.pin_hash, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Profile-Pin',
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

function getHeaderPin(req) {
  const h = req.headers['x-profile-pin'];
  return Array.isArray(h) ? h[0] : h || '';
}

function sanitizeProfile(raw) {
  const s = String(raw || 'default').trim();
  return PROFILE_RE.test(s) ? s : 'default';
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Profile-Pin',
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
      features: ['pin-auth', 'photos-webp', 'profiles'],
      timestamp: Date.now(),
    });
    return;
  }

  // Liste des profils (sans exposer ni données ni hash PIN)
  if (pathname === '/api/profiles' && req.method === 'GET') {
    const rows = stmtListProfiles.all();
    sendJson(res, 200, {
      profiles: rows.map((r) => ({
        code: r.code,
        displayName: r.display_name,
        hasPin: Boolean(r.has_pin),
        updatedAt: Number(r.updated_at || 0),
      })),
    });
    return;
  }

  // Créer / mettre à jour le nom ou le PIN d'un profil
  if (pathname === '/api/profiles/pin' && req.method === 'POST') {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || '{}');
      const rawCode = String(body.profile || '').trim();
      if (!PROFILE_RE.test(rawCode)) {
        sendJson(res, 400, { error: 'Code profil invalide (2–48 caractères a-z, 0-9, - ou _).' });
        return;
      }

      const existing = stmtGetAuth.get(rawCode);
      const currentPin = String(body.currentPin || getHeaderPin(req) || '').trim();
      if (existing?.pin_hash && !verifyPin(rawCode, currentPin)) {
        sendJson(res, 401, { error: 'PIN_REQUIRED', hasPin: true });
        return;
      }

      const displayName = String(body.displayName || existing?.display_name || rawCode)
        .trim()
        .slice(0, 48);
      const newPin = typeof body.pin === 'string' ? body.pin.trim() : undefined;

      let pinHash = existing?.pin_hash ?? null;
      let pinSalt = existing?.pin_salt ?? null;

      if (newPin !== undefined) {
        if (newPin === '') {
          pinHash = null;
          pinSalt = null;
        } else if (newPin.length < 4 || newPin.length > 8) {
          sendJson(res, 400, { error: 'Le code PIN doit contenir entre 4 et 8 caractères.' });
          return;
        } else {
          const hashed = hashPin(newPin);
          pinHash = hashed.hashHex;
          pinSalt = hashed.saltHex;
        }
      }

      const createdAt = existing?.created_at || Date.now();
      stmtUpsertAuth.run(rawCode, displayName || rawCode, pinHash, pinSalt, createdAt);
      sendJson(res, 200, {
        ok: true,
        profile: rawCode,
        displayName: displayName || rawCode,
        hasPin: Boolean(pinHash),
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        sendJson(res, 413, { error: 'Payload trop volumineux.' });
      } else {
        sendJson(res, 400, { error: 'JSON invalide.' });
      }
    }
    return;
  }

  // Synchronisation d'état par profil (protégé par PIN si défini)
  if (pathname === '/api/state') {
    const profile = sanitizeProfile(url.searchParams.get('profile'));
    const pin = getHeaderPin(req);

    if (!verifyPin(profile, pin)) {
      sendJson(res, 401, { error: 'PIN_REQUIRED', hasPin: true, profile });
      return;
    }

    if (req.method === 'GET') {
      const row = stmtGetState.get(profile);
      const auth = stmtGetAuth.get(profile);
      if (!row) {
        sendJson(res, 200, {
          profile,
          state: null,
          updatedAt: 0,
          hasPin: Boolean(auth?.pin_hash),
          displayName: auth?.display_name || profile,
        });
        return;
      }
      try {
        const parsed = JSON.parse(row.state_json);
        sendJson(res, 200, {
          profile,
          state: parsed,
          updatedAt: row.updated_at,
          hasPin: Boolean(auth?.pin_hash),
          displayName: auth?.display_name || profile,
        });
      } catch {
        sendJson(res, 200, { profile, state: null, updatedAt: 0, hasPin: Boolean(auth?.pin_hash) });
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
        stmtUpsertState.run(profile, JSON.stringify(body.state), now);
        sendJson(res, 200, { ok: true, profile, updatedAt: now });
      } catch (err) {
        if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
          sendJson(res, 413, { error: 'Payload trop volumineux (max 10 Mo).' });
        } else {
          sendJson(res, 400, { error: 'JSON invalide.' });
        }
      }
      return;
    }
  }

  // Upload photo WebP/JPEG/PNG compressée
  if (pathname === '/api/photos' && req.method === 'POST') {
    const profile = sanitizeProfile(url.searchParams.get('profile'));
    if (!verifyPin(profile, getHeaderPin(req))) {
      sendJson(res, 401, { error: 'PIN_REQUIRED', hasPin: true });
      return;
    }
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw || '{}');
      const dataUrl = String(body.dataUrl || '');
      const match = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        sendJson(res, 400, { error: 'Format image invalide (webp, jpeg ou png requis).' });
        return;
      }
      const mime = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.byteLength === 0 || buffer.byteLength > MAX_PHOTO_BYTES) {
        sendJson(res, 413, { error: 'Photo trop volumineuse (max 2 Mo après compression).' });
        return;
      }
      const id = crypto.randomBytes(8).toString('hex');
      stmtInsertPhoto.run(id, profile, mime, new Uint8Array(buffer), Date.now());
      sendJson(res, 201, {
        ok: true,
        id,
        mime,
        sizeBytes: buffer.byteLength,
        url: `/api/photos/${id}`,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        sendJson(res, 413, { error: 'Photo trop volumineuse.' });
      } else {
        sendJson(res, 400, { error: 'JSON invalide.' });
      }
    }
    return;
  }

  // Lecture / suppression d'une photo par ID
  if (pathname.startsWith('/api/photos/')) {
    const photoId = pathname.slice('/api/photos/'.length).trim();
    if (!PHOTO_ID_RE.test(photoId)) {
      sendJson(res, 400, { error: 'Identifiant photo invalide.' });
      return;
    }

    if (req.method === 'GET') {
      const row = stmtGetPhoto.get(photoId);
      if (!row) {
        sendJson(res, 404, { error: 'Photo introuvable.' });
        return;
      }
      const blob = Buffer.from(row.data_blob);
      res.writeHead(200, {
        'Content-Type': row.mime || 'image/webp',
        'Content-Length': blob.byteLength,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(blob);
      return;
    }

    if (req.method === 'DELETE') {
      const profile = sanitizeProfile(url.searchParams.get('profile'));
      if (!verifyPin(profile, getHeaderPin(req))) {
        sendJson(res, 401, { error: 'PIN_REQUIRED', hasPin: true });
        return;
      }
      stmtDeletePhoto.run(photoId, profile);
      sendJson(res, 200, { ok: true, id: photoId });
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
