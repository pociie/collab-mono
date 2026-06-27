#!/usr/bin/env node
/**
 * fixtures/*.collab.yaml 를 Obsidian vault로 복사합니다.
 *
 * 실행:
 *   VAULT_PATH=/path/to/vault node test/demo/cli/push-to-obsidian.mjs
 *
 *   # 팀별 디렉터리로 분리 (권장)
 *   VAULT_PATH=/path/to/vault ORGANIZE_BY_TEAM=1 node test/demo/cli/push-to-obsidian.mjs
 *
 * 결과 구조 (ORGANIZE_BY_TEAM=1):
 *   vault/
 *     teams.collab.yaml
 *     product/
 *       payment-module-prd.collab.yaml
 *       sprint-w22.collab.yaml
 *     platform/
 *       api-gateway-v2.collab.yaml
 *       microservice-migration.collab.yaml
 *     ...
 */

import { parse } from 'yaml';
import { readFileSync, readdirSync, mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';

const VAULT_PATH     = process.env.VAULT_PATH;
const ORGANIZE       = !!process.env.ORGANIZE_BY_TEAM;
const FIXTURES_PATH  = join(process.cwd(), 'test/demo/fixtures');

if (!VAULT_PATH) {
  console.error('❌  VAULT_PATH 환경변수가 필요합니다.');
  console.error('   예: VAULT_PATH=~/Documents/Obsidian/Collab node test/demo/cli/push-to-obsidian.mjs');
  process.exit(1);
}

// ── team 분류표 (fixture 파일명 → teamId) ─────────────────────────────────────
// YAML 내 doc.teamId 가 없을 때 파일명으로 추론
const FILE_TEAM_MAP = {
  'payment-module-prd':    'product',
  'sprint-w22':            'product',
  'mobile-checkout-ux':    'product',
  'auth-system-redesign':  'platform',
  'api-gateway-v2':        'platform',
  'microservice-migration':'platform',
  'security-audit-response':'platform',
  'notification-service':  'global',
  'search-relevance-v2':   'global',
  'performance-sprint':    'global',
  'tracking-history':      'product',
};

function resolveTeamId(filename, parsedYaml) {
  if (parsedYaml.doc?.teamId) return parsedYaml.doc.teamId;
  const stem = filename.replace('.collab.yaml', '');
  return FILE_TEAM_MAP[stem] ?? 'default';
}

function ensureDir(dir) {
  mkdirSync(dir, { recursive: true });
}

// ── 메인 ─────────────────────────────────────────────────────────────────────

console.log(`\n📂  fixtures → Obsidian vault (${VAULT_PATH})${ORGANIZE ? ' [팀별 분리]' : ''}\n`);

ensureDir(VAULT_PATH);

const files = readdirSync(FIXTURES_PATH).filter(f => f.endsWith('.collab.yaml'));

for (const file of files) {
  const srcPath = join(FIXTURES_PATH, file);
  const content = readFileSync(srcPath, 'utf-8');
  const parsed = parse(content);

  let destPath;

  // teams.collab.yaml → vault 루트에 직접
  if (parsed.kind === 'team-roster') {
    destPath = join(VAULT_PATH, file);
    copyFileSync(srcPath, destPath);
    console.log(`  ✅  ${file}  →  (루트)`);
    continue;
  }

  if (ORGANIZE && parsed.version === 1 && parsed.doc?.id) {
    const teamId = resolveTeamId(file, parsed);
    const teamDir = join(VAULT_PATH, teamId);
    ensureDir(teamDir);
    destPath = join(teamDir, file);
  } else {
    destPath = join(VAULT_PATH, file);
  }

  copyFileSync(srcPath, destPath);
  const location = ORGANIZE
    ? `${resolveTeamId(file, parsed)}/${file}`
    : file;
  console.log(`  ✅  ${file}  →  ${location}`);
}

console.log(`\n✨  완료! 서비스 시작 방법:\n`);
console.log(`  STORAGE_ADAPTER=obsidian VAULT_PATH=${VAULT_PATH} node apps/services/team-api/dist/main.js`);
console.log(`  STORAGE_ADAPTER=obsidian VAULT_PATH=${VAULT_PATH} node apps/services/workspace-api/dist/main.js\n`);
