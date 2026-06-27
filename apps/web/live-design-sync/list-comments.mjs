// =============================================================
// list-comments — .design-comments/comments.jsonl 의 코멘트를 보기 좋게 출력.
// CLI(Claude) 가 "디자인 코멘트 반영해줘" 시 이 파일을 읽어 반영하지만, 사람도
// 빠르게 확인할 수 있게 합니다.  사용: node list-comments.mjs [--all]
// =============================================================
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const FILE = join(HERE, '.design-comments', 'comments.jsonl');
const showAll = process.argv.includes('--all');

if (!existsSync(FILE)) {
  console.log('아직 코멘트가 없습니다 (.design-comments/comments.jsonl 없음). comment-sink 를 켜고 캔버스에서 코멘트를 남기세요.');
  process.exit(0);
}

const items = readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const open = showAll ? items : items.filter(c => c.status === 'open');

if (!open.length) { console.log(showAll ? '코멘트 없음.' : '열린 코멘트 없음. (--all 로 전체 보기)'); process.exit(0); }

const byRoute = new Map();
for (const c of open) (byRoute.get(c.route) ?? byRoute.set(c.route, []).get(c.route)).push(c);

for (const [route, list] of byRoute) {
  console.log(`\n## ${route || '(route 미상)'}`);
  for (const c of list) {
    const tag = c.status === 'open' ? '[ ]' : '[x]';
    console.log(`  ${tag} ${c.id}  ${c.module ? '«' + c.module + '» ' : ''}${c.view ? c.view + ' · ' : ''}${c.text ? '"' + c.text.slice(0, 40) + '" ' : ''}`);
    console.log(`        → ${c.comment}`);
    console.log(`        selector: ${c.selector}`);
  }
}
console.log(`\n${open.length}건${showAll ? '' : ' (열림)'}.`);
