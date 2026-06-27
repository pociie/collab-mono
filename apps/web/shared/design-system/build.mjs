// =============================================================
// Collab.AI — design-sync bundle builder
//
// 단일 진실 공급원(source of truth)은 apps/web/react 코드입니다.
// 이 스크립트는 그 코드의 디자인 시스템 표면을 design-sync 번들로 "생성"합니다:
//   1. ../styles/*.css(실제 토큰/킷)을 _assets/styles/ 로 복사
//      → Foundations·Kit 카드가 항상 실제 CSS를 링크하므로 코드와 끊기지 않음
//   2. 모든 *.html 카드의 첫 줄 <!-- @dsCard ... --> 마커를 스캔해
//      _ds_manifest.json(Design System 패널 카드 인덱스)을 생성
//
// 사용: node apps/web/shared/design-system/build.mjs
// =============================================================
import { readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));        // .../shared/design-system
const STYLES_SRC = join(ROOT, '..', 'styles');               // .../shared/styles  (실제 코드)
const ASSETS_DIR = join(ROOT, '_assets', 'styles');

// design-sync 번들이 의존하는 전역 CSS (코드의 실제 파일을 그대로 미러)
const SHARED_CSS = ['design-system.css', 'themes.css', 'kit.css', 'component-vars.css'];

// ---- 1. shared CSS → _assets/styles 복사 ----------------------------------
mkdirSync(ASSETS_DIR, { recursive: true });
for (const f of SHARED_CSS) {
  copyFileSync(join(STYLES_SRC, f), join(ASSETS_DIR, f));
}
console.log(`[build] copied ${SHARED_CSS.length} shared stylesheet(s) → _assets/styles/`);

// ---- 2. *.html 스캔 → @dsCard 마커 수집 → manifest ------------------------
const MARKER = /^<!--\s*@dsCard\s+(.*?)\s*-->/;

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith('_') || entry === 'node_modules') continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (entry.endsWith('.html')) out.push(p);
  }
  return out;
}

function parseAttrs(s) {
  const attrs = {};
  for (const m of s.matchAll(/(\w+)="([^"]*)"/g)) attrs[m[1]] = m[2];
  return attrs;
}

const cards = [];
for (const file of walk(ROOT)) {
  const firstLine = readFileSync(file, 'utf8').split('\n', 1)[0];
  const m = firstLine.match(MARKER);
  if (!m) {
    console.warn(`[build] WARN no @dsCard marker: ${relative(ROOT, file)}`);
    continue;
  }
  const a = parseAttrs(m[1]);
  cards.push({
    path: relative(ROOT, file).split('\\').join('/'),
    name: a.name ?? relative(ROOT, file),
    group: a.group ?? 'Components',
    subtitle: a.subtitle ?? '',
    width: a.width ? Number(a.width) : 420,
    height: a.height ? Number(a.height) : 280,
  });
}

cards.sort((x, y) => (x.group + x.name).localeCompare(y.group + y.name));
writeFileSync(join(ROOT, '_ds_manifest.json'), JSON.stringify({ version: 1, cards }, null, 2) + '\n');
console.log(`[build] wrote _ds_manifest.json with ${cards.length} card(s)`);
for (const c of cards) console.log(`         · [${c.group}] ${c.name}  (${c.path})`);
