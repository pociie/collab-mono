// =============================================================
// Drift guard — backend-routes.ts (복제본) 가 react vite.config.ts 의
// server.proxy 와 어긋나지 않는지 textual 비교로 확인합니다.
//
// ZERO-TOUCH 정책상 라우트 표를 복제했기 때문에, 원본 proxy 가 바뀌면 빌드가
// 조용히 잘못된 곳으로 요청을 보낼 수 있습니다. 이 스크립트가 build 전에 그걸 잡습니다.
//
// 사용: node check-routes.mjs   (npm run build 가 자동 실행)
// =============================================================
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const viteConfig = readFileSync(join(HERE, '..', 'react', 'vite.config.ts'), 'utf8');
const routesTs = readFileSync(join(HERE, 'src', 'backend-routes.ts'), 'utf8');

// ---- vite.config.ts server.proxy → [prefix, port] (정의 순서) ----
const proxyBlock = viteConfig.slice(viteConfig.indexOf('proxy:'));
const prefixes = [...proxyBlock.matchAll(/'(\/[^']+)':\s*\{/g)].map(m => m[1]);
const ports = [...proxyBlock.matchAll(/target:\s*'https?:\/\/localhost:(\d+)'/g)].map(m => Number(m[1]));
if (prefixes.length !== ports.length) {
  console.error(`[check:routes] vite.config 파싱 불일치: prefix ${prefixes.length} vs target ${ports.length}개`);
  process.exit(2);
}
const source = prefixes.map((p, i) => `${p}=${ports[i]}`);

// ---- backend-routes.ts BACKEND_ROUTES → [prefix, port] (정의 순서) ----
const mine = [...routesTs.matchAll(/\{\s*prefix:\s*'(\/[^']+)',\s*port:\s*(\d+)/g)]
  .map(m => `${m[1]}=${Number(m[2])}`);

// ---- 비교 ----
const sourceSet = new Set(source);
const mineSet = new Set(mine);
const missing = source.filter(x => !mineSet.has(x)); // proxy 에 있는데 복제본에 없음
const extra = mine.filter(x => !sourceSet.has(x));   // 복제본에만 있음

if (missing.length || extra.length) {
  console.error('[check:routes] ❌ 라우트 표가 react vite.config.ts proxy 와 어긋납니다 (zero-touch 복제본 drift).');
  if (missing.length) console.error('  proxy 에 있으나 backend-routes.ts 에 없음:\n   - ' + missing.join('\n   - '));
  if (extra.length)   console.error('  backend-routes.ts 에만 있음(고아):\n   - ' + extra.join('\n   - '));
  console.error('  → src/backend-routes.ts 를 vite.config.ts proxy 에 맞춰 갱신하세요.');
  process.exit(1);
}

console.log(`[check:routes] ✅ ${source.length}개 라우트 일치 (react vite.config.ts proxy ↔ backend-routes.ts)`);
