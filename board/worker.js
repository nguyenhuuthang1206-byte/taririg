import { readReport } from './rules.js';

const PAGE = 'https://nguyenhuuthang1206-byte.github.io';
const LOCAL = /^http:\/\/localhost:\d+$/;
const REPORTS_PER_DAY = 6;
const COUNTS_PER_DAY = 20;

const today = () => new Date().toISOString().slice(0, 10);

// One-way, changes every day, and only used to limit repeats. The address itself is never stored.
async function visitor(req, env, day) {
  const text = `${env.SALT}|${day}|${req.headers.get('CF-Connecting-IP') || ''}`;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(hash)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function allowed(env, key, day, max) {
  const r = await env.DB.prepare(
    'INSERT INTO limits (key, day, n) VALUES (?1, ?2, 1) ON CONFLICT(key) DO UPDATE SET n = n + 1 RETURNING n',
  ).bind(key, day).first();
  return r.n <= max;
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const known = origin === PAGE || LOCAL.test(origin);
    const headers = {
      'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin',
      'Access-Control-Allow-Origin': known ? origin : PAGE,
      'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type',
    };
    const send = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });
    const { pathname } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });

    if (req.method === 'GET' && pathname === '/rigs') {
      const { results } = await env.DB.prepare(
        'SELECT algo, hardware, rate, watts, miner, day FROM rigs WHERE hidden = 0 ORDER BY id DESC LIMIT 500',
      ).all();
      return send({ rigs: results });
    }
    if (req.method === 'GET' && pathname === '/stats') {
      const [counts, rigs] = await env.DB.batch([
        env.DB.prepare('SELECT day, what, n FROM counts ORDER BY day DESC, what LIMIT 400'),
        env.DB.prepare('SELECT COUNT(*) AS n FROM rigs WHERE hidden = 0'),
      ]);
      return send({ counts: counts.results, rigs: rigs.results[0].n });
    }
    if (req.method !== 'POST') return send({ error: 'not found' }, 404);
    if (!known) return send({ error: 'origin' }, 403);

    const text = await req.text();
    let body;
    try { body = text.length < 1000 ? JSON.parse(text) : null; } catch { body = null; }
    const day = today();

    if (pathname === '/count') {
      if (!['open', 'estimate'].includes(body?.what)) return send({ error: 'what' }, 400);
      if (LOCAL.test(origin)) return send({ ok: true, counted: false });
      if (!(await allowed(env, `c:${await visitor(req, env, day)}`, day, COUNTS_PER_DAY))) return send({ error: 'limit' }, 429);
      await env.DB.prepare(
        'INSERT INTO counts (day, what, n) VALUES (?1, ?2, 1) ON CONFLICT(day, what) DO UPDATE SET n = n + 1',
      ).bind(day, body.what).run();
      return send({ ok: true, counted: true });
    }
    if (pathname === '/rigs') {
      const { report, error } = readReport(body);
      if (error) return send({ error }, 400);
      if (LOCAL.test(origin)) return send({ ok: true, saved: false });
      await env.DB.prepare('DELETE FROM limits WHERE day < ?1').bind(day).run();
      if (!(await allowed(env, `r:${await visitor(req, env, day)}`, day, REPORTS_PER_DAY))) return send({ error: 'limit' }, 429);
      // The same machine sent twice on one day is stored once.
      const saved = await env.DB.prepare('INSERT INTO rigs (algo, hardware, rate, watts, miner, day) SELECT ?1, ?2, ?3, ?4, ?5, ?6 '
        + 'WHERE NOT EXISTS (SELECT 1 FROM rigs WHERE algo = ?1 AND hardware = ?2 AND rate = ?3 AND day = ?6)')
        .bind(report.algo, report.hardware, report.rate, report.watts, report.miner, day).run();
      return send({ ok: true, saved: saved.meta.changes > 0 }, 201);
    }
    return send({ error: 'not found' }, 404);
  },
};
