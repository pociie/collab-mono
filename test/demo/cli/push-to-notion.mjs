#!/usr/bin/env node
/**
 * fixtures/*.collab.yaml 를 Notion 데이터베이스에 업로드합니다.
 *
 * 사전 조건:
 *   setup-notion-db.mjs 를 먼저 실행해 .env.notion 파일을 생성한다.
 *
 * 실행:
 *   node test/demo/cli/push-to-notion.mjs
 *   node test/demo/cli/push-to-notion.mjs --dry-run   # 실제 업로드 없이 확인
 *   node test/demo/cli/push-to-notion.mjs --clear     # 기존 페이지 삭제 후 재업로드
 */

import { Client } from '@notionhq/client';
import { parse } from 'yaml';
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

// ── 환경변수 로드 (.env.notion 우선, 그 다음 process.env) ───────────────────

function loadEnv() {
  const envPath = join(process.cwd(), '.env.notion');
  try {
    const raw = readFileSync(envPath, 'utf-8');
    for (const line of raw.split('\n')) {
      const [key, ...rest] = line.split('=');
      if (key && rest.length) process.env[key.trim()] = rest.join('=').trim();
    }
  } catch { /* .env.notion 없으면 process.env 사용 */ }
}

loadEnv();

const TOKEN          = process.env.NOTION_API_KEY;
const DOCUMENTS_DB   = process.env.NOTION_DOCUMENTS_DB_ID;
const TEAMS_DB       = process.env.NOTION_TEAMS_DB_ID;
const FIXTURES_PATH  = join(process.cwd(), 'test/demo/fixtures');
const DRY_RUN        = process.argv.includes('--dry-run');
const CLEAR          = process.argv.includes('--clear');

if (!TOKEN || !DOCUMENTS_DB || !TEAMS_DB) {
  console.error('❌  NOTION_API_KEY, NOTION_DOCUMENTS_DB_ID, NOTION_TEAMS_DB_ID 가 필요합니다.');
  console.error('   setup-notion-db.mjs 를 먼저 실행하세요.');
  process.exit(1);
}

const notion = new Client({ auth: TOKEN });

// ── Notion 블록 헬퍼 (2000자 제한 → 청크 분할) ────────────────────────────

const CHUNK_SIZE = 1900;

function yamlToCodeBlocks(yamlText) {
  const chunks = [];
  for (let i = 0; i < yamlText.length; i += CHUNK_SIZE) {
    chunks.push(yamlText.slice(i, i + CHUNK_SIZE));
  }
  return chunks.map((chunk, idx) => ({
    object: 'block',
    type: 'code',
    code: {
      language: 'yaml',
      rich_text: [{ type: 'text', text: { content: chunk } }],
      caption: idx === 0 ? [] : [{ type: 'text', text: { content: `(계속 ${idx + 1})` } }],
    },
  }));
}

// ── 기존 페이지 조회 ──────────────────────────────────────────────────────────

async function findExistingPage(dbId, docId) {
  const resp = await notion.databases.query({
    database_id: dbId,
    filter: { property: 'DocId', rich_text: { equals: docId } },
  });
  return resp.results[0] ?? null;
}

async function archivePage(pageId) {
  await notion.pages.update({ page_id: pageId, archived: true });
}

// ── Collab Documents DB 업로드 ────────────────────────────────────────────────

async function pushWorkspaceDoc(file) {
  const content = readFileSync(file, 'utf-8');
  const doc = parse(content);
  if (doc.version !== 1 || !doc.doc?.id) return null;

  const { id, title, teamId, source, syncedAt } = doc.doc;
  const firstMission = doc.missions?.[0];
  const status = firstMission?.status ?? 'pending';

  if (DRY_RUN) {
    console.log(`  [dry] workspace-doc  ${id}  →  ${title}  (team: ${teamId ?? '-'})`);
    return id;
  }

  const existing = await findExistingPage(DOCUMENTS_DB, id);
  if (existing) {
    if (CLEAR) {
      await archivePage(existing.id);
    } else {
      console.log(`  ⏭   skip (이미 존재): ${id}`);
      return id;
    }
  }

  await notion.pages.create({
    parent: { database_id: DOCUMENTS_DB },
    properties: {
      'Name':     { title: [{ text: { content: title } }] },
      'DocId':    { rich_text: [{ text: { content: id } }] },
      'TeamId':   teamId ? { select: { name: teamId } } : { select: null },
      'Status':   { select: { name: status } },
      'Kind':     { select: { name: 'workspace-doc' } },
      'Source':   source ? { rich_text: [{ text: { content: source } }] } : { rich_text: [] },
      'SyncedAt': syncedAt ? { date: { start: syncedAt.replace(' ', 'T') } } : { date: null },
    },
    children: yamlToCodeBlocks(content),
  });

  console.log(`  ✅  workspace-doc   ${id}  →  ${title}`);
  return id;
}

// ── Collab Teams DB 업로드 ────────────────────────────────────────────────────

async function pushTeamRoster(file) {
  const content = readFileSync(file, 'utf-8');
  const roster = parse(content);
  if (roster.kind !== 'team-roster' || !Array.isArray(roster.teams)) return;

  for (const team of roster.teams) {
    const pageTitle = `${team.name} (${team.id})`;

    if (DRY_RUN) {
      console.log(`  [dry] team-roster    ${team.id}  →  ${team.name}`);
      continue;
    }

    const existing = await findExistingPage(TEAMS_DB, team.id);
    if (existing) {
      if (CLEAR) {
        await archivePage(existing.id);
      } else {
        console.log(`  ⏭   skip (이미 존재): ${team.id}`);
        continue;
      }
    }

    await notion.pages.create({
      parent: { database_id: TEAMS_DB },
      properties: {
        'Name':     { title: [{ text: { content: pageTitle } }] },
        'TeamId':   { rich_text: [{ text: { content: team.id } }] },
        'Short':    { rich_text: [{ text: { content: team.short } }] },
        'Accent':   { rich_text: [{ text: { content: team.accent } }] },
        'Language': { rich_text: [{ text: { content: team.language } }] },
        'Role':     { rich_text: [{ text: { content: team.role } }] },
      },
      children: yamlToCodeBlocks(content),
    });

    console.log(`  ✅  team-roster      ${team.id}  →  ${team.name}`);
  }
}

// ── 메인 ─────────────────────────────────────────────────────────────────────

console.log(`\n📤  fixtures → Notion${DRY_RUN ? ' (dry-run)' : ''}${CLEAR ? ' (clear)' : ''}\n`);

const files = readdirSync(FIXTURES_PATH)
  .filter(f => f.endsWith('.collab.yaml'))
  .map(f => join(FIXTURES_PATH, f));

console.log(`  Collab Documents (${DOCUMENTS_DB})`);
for (const file of files) {
  const content = readFileSync(file, 'utf-8');
  const parsed = parse(content);
  if (parsed.version === 1 && parsed.doc?.id) {
    await pushWorkspaceDoc(file);
  }
}

console.log(`\n  Collab Teams (${TEAMS_DB})`);
for (const file of files) {
  const content = readFileSync(file, 'utf-8');
  const parsed = parse(content);
  if (parsed.kind === 'team-roster') {
    await pushTeamRoster(file);
  }
}

console.log(`\n✨  완료!`);
if (!DRY_RUN) {
  console.log('\n  서비스 시작 방법:');
  console.log('  STORAGE_ADAPTER=notion \\');
  console.log('  NOTION_API_KEY=$NOTION_API_KEY \\');
  console.log('  NOTION_DOCUMENTS_DB_ID=$NOTION_DOCUMENTS_DB_ID \\');
  console.log('  NOTION_TEAMS_DB_ID=$NOTION_TEAMS_DB_ID \\');
  console.log('  node apps/services/team-api/dist/main.js\n');
}
