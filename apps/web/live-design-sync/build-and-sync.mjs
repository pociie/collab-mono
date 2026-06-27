// =============================================================
// build-and-sync — 실제 react 앱을 라이브 프리뷰로 빌드하고, claude.ai/design
// 프로젝트로 보낼 수 있도록 디자인 시스템 번들의 app/ 폴더에 스테이징합니다.
//
//   1. (드리프트 가드 +) vite build  → dist/client/  (정적 SPA, 고정 파일명)
//   2. dist/client/ → ../shared/design-system/app/  로 복사 + @dsCard 마커 주입
//   3. 직전 push 매니페스트(.last-push.json)와 SHA 비교 → "바뀐 파일만" 산출
//      → push-plan.json { writes:[{path,localPath}], deletes:[...] } 생성
//
// 고정 파일명이라 보통 writes 는 바뀐 청크 1~3개뿐, deletes 는 거의 0.
// 실제 업로드는 Claude 의 DesignSync 가 push-plan.json 대로 수행:
//   localDir = apps/web/shared/design-system
//
// 사용: node build-and-sync.mjs       (SKIP_BUILD=1 로 빌드 생략)
// =============================================================
import { execSync } from 'node:child_process';
import { cpSync, rmSync, readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = join(HERE, 'dist', 'client');
const DS_ROOT = join(HERE, '..', 'shared', 'design-system');   // DesignSync localDir
const APP_STAGE = join(DS_ROOT, 'app');
const MANIFEST = join(HERE, '.last-push.json');                  // 직전 push 상태 (gitignore)
const PLAN = join(HERE, 'push-plan.json');                       // 이번 push 계획 (gitignore)

const MARKER =
  '<!-- @dsCard group="App" name="Live app" subtitle="real apps/web/react build · live backend (localhost)" width="1400" height="900" -->';

// ---- 1. build ----------------------------------------------------------
if (!process.env.SKIP_BUILD) {
  console.log('[sync] building preview (vite build)…');
  execSync('npm run build', { cwd: HERE, stdio: 'inherit' });
}
if (!existsSync(join(CLIENT_DIST, 'index.html'))) {
  console.error(`[sync] ❌ ${CLIENT_DIST}/index.html 없음 — 빌드를 먼저 실행하세요.`);
  process.exit(1);
}

// ---- 2. stage + marker ----
rmSync(APP_STAGE, { recursive: true, force: true });
mkdirSync(APP_STAGE, { recursive: true });
cpSync(CLIENT_DIST, APP_STAGE, { recursive: true });
const indexPath = join(APP_STAGE, 'index.html');
let html = readFileSync(indexPath, 'utf8');
if (!html.startsWith('<!-- @dsCard')) writeFileSync(indexPath, `${MARKER}\n${html}`);

// ---- 3. SHA 비교 → 변경분만 ----
function walk(dir) {
  const out = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}
const cur = {};                                   // projectPath -> sha
for (const abs of walk(APP_STAGE)) {
  const projPath = relative(DS_ROOT, abs).split('\\').join('/');   // "app/…"
  cur[projPath] = createHash('sha256').update(readFileSync(abs)).digest('hex');
}
const prev = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};

const writes = Object.keys(cur)
  .filter(p => cur[p] !== prev[p])
  .map(p => ({ path: p, localPath: p }));          // localPath = DS_ROOT 기준 = projectPath
const deletes = Object.keys(prev).filter(p => !(p in cur));

writeFileSync(PLAN, JSON.stringify({ writes, deletes }, null, 2) + '\n');
writeFileSync(MANIFEST, JSON.stringify(cur, null, 2) + '\n');     // optimistic: 다음 비교 기준

// ---- 요약 한 줄(토큰 절약) ----
console.log(`[sync] ✅ staged. push-plan: writes ${writes.length}, deletes ${deletes.length}`);
if (writes.length) console.log('       writes: ' + writes.map(w => w.path.replace('app/assets/', '')).join(', '));
if (deletes.length) console.log('       deletes: ' + deletes.map(d => d.replace('app/assets/', '')).join(', '));
console.log('       → Claude: push-plan.json 대로 DesignSync 업로드 (localDir=apps/web/shared/design-system)');
