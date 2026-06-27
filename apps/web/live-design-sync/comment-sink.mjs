// =============================================================
// comment-sink — claude.ai/design 캔버스의 라이브 앱 프리뷰에서 보낸 "부분별
// 코멘트"를 받아 로컬 파일(.design-comments/comments.jsonl)에 적는 작은 서버.
//
// 캔버스(https) → http://localhost:13099 POST 는 라이브 백엔드와 동일한 경로라
// 도달 가능(localhost 신뢰 예외 + CORS). CLI(Claude)는 jsonl 을 직접 Read 합니다.
//
// 의존성 0 (node:http). 사용: node comment-sink.mjs   (또는 npm run comment-sink)
//   PORT 기본 13099, COMMENT_SINK_PORT 로 변경.
// =============================================================
import { createServer } from 'node:http';
import { appendFileSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIR = join(HERE, '.design-comments');
const FILE = join(DIR, 'comments.jsonl');
const PORT = Number(process.env.COMMENT_SINK_PORT ?? 13099);

if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
if (!existsSync(FILE)) writeFileSync(FILE, '');

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Max-Age': '86400',
};

function readAll() {
  return readFileSync(FILE, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(l => { try { return JSON.parse(l); } catch { return null; } })
    .filter(Boolean);
}

function send(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json', ...cors });
  res.end(body == null ? '' : JSON.stringify(body));
}

function body(req) {
  return new Promise(resolve => {
    let buf = '';
    req.on('data', c => (buf += c));
    req.on('end', () => { try { resolve(JSON.parse(buf || '{}')); } catch { resolve({}); } });
  });
}

const server = createServer(async (req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  // GET /comments[?route=&status=]
  if (req.method === 'GET' && url.pathname === '/comments') {
    let items = readAll();
    const route = url.searchParams.get('route');
    const status = url.searchParams.get('status');
    if (route) items = items.filter(c => c.route === route);
    if (status) items = items.filter(c => c.status === status);
    return send(res, 200, items);
  }

  // POST /comments  → append
  if (req.method === 'POST' && url.pathname === '/comments') {
    const c = await body(req);
    const rec = {
      id: 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ts: new Date().toISOString(),
      route: c.route ?? '',
      view: c.view ?? '',
      selector: c.selector ?? '',
      module: c.module ?? '',
      text: c.text ?? '',
      rect: c.rect ?? null,
      comment: String(c.comment ?? '').slice(0, 4000),
      status: 'open',
    };
    appendFileSync(FILE, JSON.stringify(rec) + '\n');
    // eslint-disable-next-line no-console
    console.log(`[comment-sink] + ${rec.id}  ${rec.route}  «${rec.comment.slice(0, 50)}»`);
    return send(res, 201, rec);
  }

  // PATCH /comments/:id  → { status }
  if (req.method === 'PATCH' && url.pathname.startsWith('/comments/')) {
    const id = url.pathname.slice('/comments/'.length);
    const patch = await body(req);
    const all = readAll();
    const idx = all.findIndex(c => c.id === id);
    if (idx < 0) return send(res, 404, { error: 'not found' });
    all[idx] = { ...all[idx], ...patch, id };
    writeFileSync(FILE, all.map(c => JSON.stringify(c)).join('\n') + '\n');
    return send(res, 200, all[idx]);
  }

  // health
  if (req.method === 'GET' && url.pathname === '/') return send(res, 200, { ok: true, count: readAll().length });

  return send(res, 404, { error: 'not found' });
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`[comment-sink] listening on http://localhost:${PORT}  → ${FILE}`);
});
