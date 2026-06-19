#!/usr/bin/env node
/**
 * Notion 데이터베이스 구조 초기화 스크립트
 *
 * 사전 조건:
 *   1. Notion에서 페이지(예: "Collab")를 생성한다
 *   2. 해당 페이지 우측 상단 ... → Connections → "Collab 저장소" integration을 추가한다
 *   3. 페이지 URL에서 ID를 복사한다 (32자리 hex)
 *
 * 실행:
 *   NOTION_API_KEY=<token> node test/demo/cli/setup-notion-db.mjs --parent-id <page-id>
 *
 * 결과:
 *   NOTION_DOCUMENTS_DB_ID=<id>  →  .env 에 기록
 *   NOTION_TEAMS_DB_ID=<id>      →  .env 에 기록
 */

import { Client } from '@notionhq/client';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const TOKEN = process.env.NOTION_API_KEY;
const args = process.argv.slice(2);
const parentFlagIdx = args.indexOf('--parent-id');
const PARENT_ID = parentFlagIdx !== -1 ? args[parentFlagIdx + 1] : null;

if (!TOKEN) {
  console.error('❌  NOTION_API_KEY 환경변수가 필요합니다.');
  process.exit(1);
}
if (!PARENT_ID) {
  console.error('❌  --parent-id <notion-page-id> 인자가 필요합니다.');
  console.error('   Notion 페이지 URL: https://www.notion.so/MyPage-<page-id>');
  process.exit(1);
}

const notion = new Client({ auth: TOKEN });
const ROOT = join(process.cwd(), '.env.notion');

// ── DB 속성 정의 ─────────────────────────────────────────────────────────────

const DOCUMENTS_PROPERTIES = {
  'DocId':      { rich_text: {} },
  'TeamId':     { select: { options: [
    { name: 'product', color: 'blue'   },
    { name: 'platform',color: 'green'  },
    { name: 'global',  color: 'purple' },
    { name: 'default', color: 'gray'   },
  ] } },
  'Status': { select: { options: [
    { name: 'active',   color: 'green'  },
    { name: 'deployed', color: 'blue'   },
    { name: 'pending',  color: 'yellow' },
  ] } },
  'Kind': { select: { options: [
    { name: 'workspace-doc', color: 'orange' },
    { name: 'team-roster',   color: 'pink'   },
  ] } },
  'Source':     { rich_text: {} },
  'SyncedAt':   { date: {} },
};

const TEAMS_PROPERTIES = {
  'TeamId':   { rich_text: {} },
  'Short':    { rich_text: {} },
  'Accent':   { rich_text: {} },
  'Language': { rich_text: {} },
  'Role':     { rich_text: {} },
};

// ── 헬퍼 ──────────────────────────────────────────────────────────────────────

async function createDatabase(title, parentId, properties) {
  console.log(`  📦  "${title}" 데이터베이스 생성 중...`);
  const response = await notion.databases.create({
    parent: { type: 'page_id', page_id: parentId },
    title: [{ type: 'text', text: { content: title } }],
    properties: {
      'Name': { title: {} },
      ...properties,
    },
  });
  console.log(`  ✅  ID: ${response.id}`);
  return response.id;
}

function writeEnvFile(documentDbId, teamsDbId) {
  const lines = [
    `NOTION_API_KEY=${TOKEN}`,
    `NOTION_DOCUMENTS_DB_ID=${documentDbId}`,
    `NOTION_TEAMS_DB_ID=${teamsDbId}`,
  ];
  writeFileSync(ROOT, lines.join('\n') + '\n', 'utf-8');
  console.log(`\n  📄  환경변수 저장됨: ${ROOT}`);
}

// ── 메인 ─────────────────────────────────────────────────────────────────────

console.log('\n🔧  Notion 데이터베이스 초기화\n');

try {
  // 부모 페이지 확인
  const page = await notion.pages.retrieve({ page_id: PARENT_ID });
  const pageTitle = page.properties?.title?.title?.[0]?.plain_text
    ?? page.properties?.Name?.title?.[0]?.plain_text
    ?? '(untitled)';
  console.log(`  📄  부모 페이지: "${pageTitle}" (${PARENT_ID})\n`);

  const documentDbId = await createDatabase('Collab Documents', PARENT_ID, DOCUMENTS_PROPERTIES);
  const teamsDbId    = await createDatabase('Collab Teams',     PARENT_ID, TEAMS_PROPERTIES);

  writeEnvFile(documentDbId, teamsDbId);

  console.log('\n✨  완료! 다음 스크립트로 데이터를 업로드하세요:\n');
  console.log('  # fixtures → Notion');
  console.log('  node test/demo/cli/push-to-notion.mjs\n');
} catch (err) {
  console.error('\n❌  오류:', err.message ?? err);
  if (err.code === 'object_not_found') {
    console.error('   페이지를 찾을 수 없습니다. Integration에 페이지가 공유되었는지 확인하세요.');
  }
  process.exit(1);
}
