#!/usr/bin/env node
/**
 * Notion과 Obsidian에 각 5세트씩 풍부한 마크다운 문서를 생성합니다.
 *
 * 실행: node test/demo/cli/create-rich-documents.mjs
 */

import { Client } from '/Users/judangs/project/personal/Collab/apps/services/workspace-api/node_modules/@notionhq/client/build/src/index.js';
import { parse, stringify } from '/Users/judangs/project/personal/Collab/node_modules/yaml/dist/index.js';
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// ── 환경 설정 ─────────────────────────────────────────────────────────────────

function loadEnv() {
  const envPath = join(process.cwd(), '.env.notion');
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, 'utf-8').split('\n')) {
      const [key, ...rest] = line.split('=');
      if (key && rest.length) process.env[key.trim()] = rest.join('=').trim();
    }
  }
}
loadEnv();

const TOKEN        = process.env.NOTION_API_KEY;
const DOCS_DB      = process.env.NOTION_DOCUMENTS_DB_ID;
const TEAMS_DB     = process.env.NOTION_TEAMS_DB_ID;
const VAULT_PATH   = process.env.VAULT_PATH ?? '/tmp/collab-rich-vault';
const NOTION       = new Client({ auth: TOKEN });
const FIXTURES_DIR = join(process.cwd(), 'test/demo/fixtures');

mkdirSync(VAULT_PATH, { recursive: true });

// ── Notion 블록 헬퍼 ───────────────────────────────────────────────────────────

const h = (level, content) => ({
  object: 'block', type: `heading_${level}`,
  [`heading_${level}`]: { rich_text: [{ type: 'text', text: { content } }] },
});
const p = (content) => ({
  object: 'block', type: 'paragraph',
  paragraph: { rich_text: [{ type: 'text', text: { content } }] },
});
const bullet = (content, color = 'default') => ({
  object: 'block', type: 'bulleted_list_item',
  bulleted_list_item: { rich_text: [{ type: 'text', text: { content } }], color },
});
const numbered = (content) => ({
  object: 'block', type: 'numbered_list_item',
  numbered_list_item: { rich_text: [{ type: 'text', text: { content } }] },
});
const code = (content, language = 'typescript') => ({
  object: 'block', type: 'code',
  code: { language, rich_text: [{ type: 'text', text: { content } }] },
});
const quote = (content) => ({
  object: 'block', type: 'quote',
  quote: { rich_text: [{ type: 'text', text: { content } }] },
});
const callout = (content, emoji = '💡') => ({
  object: 'block', type: 'callout',
  callout: { icon: { type: 'emoji', emoji }, rich_text: [{ type: 'text', text: { content } }] },
});
const divider = () => ({ object: 'block', type: 'divider', divider: {} });
const todo = (content, checked = false) => ({
  object: 'block', type: 'to_do',
  to_do: { checked, rich_text: [{ type: 'text', text: { content } }] },
});
const table = (rows) => ({
  object: 'block', type: 'table',
  table: {
    table_width: rows[0].length,
    has_column_header: true,
    has_row_header: false,
    children: rows.map(row => ({
      object: 'block', type: 'table_row',
      table_row: {
        cells: row.map(cell => [{ type: 'text', text: { content: cell } }]),
      },
    })),
  },
});
const yamlBlock = (content) => code(content, 'yaml');

// ── Notion 업로드 헬퍼 ────────────────────────────────────────────────────────

const CHUNK_SIZE = 1900;
function chunkYaml(yamlText) {
  const chunks = [];
  for (let i = 0; i < yamlText.length; i += CHUNK_SIZE) {
    chunks.push(code(yamlText.slice(i, i + CHUNK_SIZE), 'yaml'));
  }
  return chunks;
}

async function createNotionPage(dbId, props, blocks) {
  // 100개 블록 제한 → 배치 처리
  const page = await NOTION.pages.create({
    parent: { database_id: dbId },
    properties: props,
    children: blocks.slice(0, 100),
  });
  if (blocks.length > 100) {
    for (let i = 100; i < blocks.length; i += 100) {
      await NOTION.blocks.children.append({
        block_id: page.id,
        children: blocks.slice(i, i + 100),
      });
    }
  }
  return page;
}

// ════════════════════════════════════════════════════════════════════════════════
// NOTION 문서 5세트 정의
// ════════════════════════════════════════════════════════════════════════════════

const NOTION_DOCS = [

  // ── 1. 디자인 시스템 v2 ──────────────────────────────────────────────────────
  {
    yaml: {
      version: 1,
      doc: { id: 'doc-design-system-v2', source: 'design-system-v2.md', title: '디자인 시스템 v2 마이그레이션', bodyFormat: 'markdown', syncedAt: '2026-06-10 09:00', teamId: 'product' },
      missions: [
        {
          id: 'mission-ds-audit', title: '기존 컴포넌트 감사', status: 'deployed', sourceAnchor: 'audit',
          goals: [
            { id: 'goal-ds-inventory', title: '컴포넌트 인벤토리 구축', category: 'Spec', dod: '전체 컴포넌트 목록과 사용처 매핑 완료', order: 1, agentWorkflow: { workflowId: 'wf-ds-inventory' } },
            { id: 'goal-ds-token', title: 'Design Token 정의', category: 'Design', dod: '색상·타이포·간격 토큰 확정 및 Figma 반영', order: 2, agentWorkflow: { workflowId: 'wf-ds-token' } },
          ],
        },
        {
          id: 'mission-ds-migrate', title: 'v2 컴포넌트 마이그레이션', status: 'active', sourceAnchor: 'migrate',
          goals: [
            { id: 'goal-ds-primitives', title: '기본 Primitive 컴포넌트 이식', category: 'Code', dod: 'Button·Input·Badge Storybook 스냅샷 100% 통과', order: 1, agentWorkflow: { workflowId: 'wf-ds-primitives' } },
            { id: 'goal-ds-composite', title: '복합 컴포넌트 이식', category: 'Code', dod: 'Form·Modal·Table 컴포넌트 QA 완료', order: 2, agentWorkflow: { workflowId: 'wf-ds-composite' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-ds-inventory', goalId: 'goal-ds-inventory', missionId: 'mission-ds-audit', status: 'done', primaryAgent: 'spec', steps: [{ id: 'step-scan', agent: 'spec', status: 'done' }, { id: 'step-map', agent: 'spec', status: 'done' }] },
        { id: 'wf-ds-token', goalId: 'goal-ds-token', missionId: 'mission-ds-audit', status: 'done', primaryAgent: 'design', steps: [{ id: 'step-palette', agent: 'design', status: 'done' }, { id: 'step-figma', agent: 'design', status: 'done' }] },
        { id: 'wf-ds-primitives', goalId: 'goal-ds-primitives', missionId: 'mission-ds-migrate', status: 'active', primaryAgent: 'code', steps: [{ id: 'step-button', agent: 'code', status: 'done' }, { id: 'step-input', agent: 'code', status: 'active' }, { id: 'step-badge', agent: 'code', status: 'pending' }] },
        { id: 'wf-ds-composite', goalId: 'goal-ds-composite', missionId: 'mission-ds-migrate', status: 'pending', primaryAgent: 'code', steps: [{ id: 'step-form', agent: 'code', status: 'pending' }, { id: 'step-modal', agent: 'code', status: 'pending' }] },
      ],
    },
    blocks: [
      h(1, '디자인 시스템 v2 마이그레이션'),
      callout('v1 컴포넌트와 v2 사이의 호환성 단절을 최소화하며 점진적으로 전환합니다.', '🎨'),
      divider(),
      h(2, '1. 배경 및 목적'),
      p('현재 디자인 시스템(v1)은 CSS-in-JS 기반으로 구성되어 번들 크기와 서버 렌더링 성능에 부담을 주고 있습니다. v2에서는 CSS Custom Properties와 Design Token을 기반으로 재설계합니다.'),
      h(3, '주요 문제점'),
      bullet('런타임 스타일 주입으로 인한 LCP 지연 (평균 +340ms)'),
      bullet('Figma 소스와 코드 토큰 간 불일치 (38개 항목)'),
      bullet('컴포넌트별 독립 스타일 → 일관성 유지 어려움'),
      divider(),
      h(2, '2. Design Token 체계'),
      table([
        ['카테고리', '토큰 예시', '값', '용도'],
        ['Color', 'color-brand-500', '#6366F1', '주요 액션 색상'],
        ['Typography', 'font-size-body-md', '14px / 1.5', '본문 기본 크기'],
        ['Spacing', 'space-4', '16px', '컴포넌트 내부 여백'],
        ['Radius', 'radius-md', '8px', '카드·버튼 모서리'],
        ['Shadow', 'shadow-md', '0 4px 12px rgba(0,0,0,.12)', '카드 엘리베이션'],
      ]),
      divider(),
      h(2, '3. 컴포넌트 마이그레이션 가이드'),
      h(3, 'Button 컴포넌트'),
      code(`// v1 (deprecated)
import { Button } from '@ds/components';
<Button variant="primary" size="md">저장</Button>

// v2 (권장)
import { Button } from '@ds/v2/components';
<Button intent="primary" scale="md">저장</Button>`, 'typescript'),
      h(3, '변경 사항 요약'),
      numbered('variant → intent (primary | danger | ghost)'),
      numbered('size → scale (xs | sm | md | lg)'),
      numbered('disabled → aria-disabled + CSS pointer-events'),
      divider(),
      h(2, '4. 마이그레이션 체크리스트'),
      todo('Design Token Figma 라이브러리 퍼블리시', true),
      todo('Button, Input, Badge Primitive 구현', true),
      todo('Form, Modal, Table Composite 구현', false),
      todo('Storybook 스냅샷 자동화 (CI 연동)'),
      todo('프로덕션 번들 크기 비교 (목표: -15%)'),
      divider(),
      quote('디자인 시스템은 제품이다. 사용자가 개발자이므로 API와 문서가 가장 중요한 기능이다.'),
    ],
  },

  // ── 2. 데이터 파이프라인 아키텍처 ────────────────────────────────────────────
  {
    yaml: {
      version: 1,
      doc: { id: 'doc-data-pipeline', source: 'data-pipeline-arch.md', title: '실시간 이벤트 파이프라인 아키텍처', bodyFormat: 'markdown', syncedAt: '2026-06-10 10:00', teamId: 'platform' },
      missions: [
        {
          id: 'mission-pipeline-design', title: '파이프라인 설계', status: 'deployed', sourceAnchor: 'design',
          goals: [
            { id: 'goal-topology', title: '토폴로지 설계', category: 'Spec', dod: 'Producer-Consumer 토폴로지 확정 및 ERD 작성', order: 1, agentWorkflow: { workflowId: 'wf-topology' } },
            { id: 'goal-schema', title: 'Avro 스키마 정의', category: 'Spec', dod: '이벤트 스키마 Registry 등록 완료', order: 2, agentWorkflow: { workflowId: 'wf-schema' } },
          ],
        },
        {
          id: 'mission-pipeline-impl', title: '파이프라인 구현', status: 'active', sourceAnchor: 'impl',
          goals: [
            { id: 'goal-producer', title: 'Event Producer 구현', category: 'Code', dod: 'Kafka producer 처리량 50k msg/s 달성', order: 1, agentWorkflow: { workflowId: 'wf-producer' } },
            { id: 'goal-consumer', title: 'Stream Processor 구현', category: 'Code', dod: 'Flink job 지연 p99 < 200ms', order: 2, agentWorkflow: { workflowId: 'wf-consumer' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-topology', goalId: 'goal-topology', missionId: 'mission-pipeline-design', status: 'done', primaryAgent: 'arch', steps: [{ id: 's1', agent: 'arch', status: 'done' }] },
        { id: 'wf-schema', goalId: 'goal-schema', missionId: 'mission-pipeline-design', status: 'done', primaryAgent: 'spec', steps: [{ id: 's2', agent: 'spec', status: 'done' }] },
        { id: 'wf-producer', goalId: 'goal-producer', missionId: 'mission-pipeline-impl', status: 'active', primaryAgent: 'code', steps: [{ id: 's3', agent: 'code', status: 'done' }, { id: 's4', agent: 'code', status: 'active' }] },
        { id: 'wf-consumer', goalId: 'goal-consumer', missionId: 'mission-pipeline-impl', status: 'pending', primaryAgent: 'code', steps: [{ id: 's5', agent: 'code', status: 'pending' }] },
      ],
    },
    blocks: [
      h(1, '실시간 이벤트 파이프라인 아키텍처'),
      callout('목표 처리량: 50,000 msg/s | 지연 p99 < 200ms | 가용성 99.9%', '⚡'),
      divider(),
      h(2, '1. 아키텍처 개요'),
      code(`[서비스 A] ──► [Kafka Topic: user-events]
[서비스 B] ──►       │
                     ▼
              [Flink Stream Job]
                     │
         ┌───────────┼───────────┐
         ▼           ▼           ▼
   [ClickHouse]  [Redis]   [S3 Parquet]
   (분석 쿼리)  (실시간 집계) (콜드 스토리지)`, 'plain text'),
      divider(),
      h(2, '2. Kafka 토픽 설계'),
      table([
        ['토픽명', '파티션', '레플리카', '보존 기간', '용도'],
        ['user-events', '32', '3', '7일', '사용자 행동 이벤트'],
        ['payment-events', '16', '3', '30일', '결제 트랜잭션'],
        ['system-metrics', '8', '2', '1일', '서비스 메트릭'],
        ['audit-log', '4', '3', '90일', '감사 로그'],
      ]),
      divider(),
      h(2, '3. Avro 이벤트 스키마'),
      code(`{
  "namespace": "com.collab.events",
  "type": "record",
  "name": "UserEvent",
  "fields": [
    { "name": "eventId",   "type": "string" },
    { "name": "userId",    "type": "string" },
    { "name": "eventType", "type": { "type": "enum", "symbols": ["PAGE_VIEW","CLICK","SUBMIT"] } },
    { "name": "timestamp", "type": "long",   "logicalType": "timestamp-millis" },
    { "name": "payload",   "type": { "type": "map", "values": "string" } }
  ]
}`, 'json'),
      divider(),
      h(2, '4. Flink Job 구현'),
      code(`val env = StreamExecutionEnvironment.getExecutionEnvironment()
val stream = env
  .fromSource(kafkaSource, WatermarkStrategy.noWatermarks(), "Kafka")
  .keyBy(event => event.userId)
  .window(TumblingEventTimeWindows.of(Time.seconds(10)))
  .aggregate(new EventCountAggregator())

stream.addSink(clickHouseSink)
stream.addSink(redisSink)
env.execute("UserEventProcessor")`, 'scala'),
      divider(),
      h(2, '5. SLO / 알림 정책'),
      bullet('처리 지연 p99 > 500ms → PagerDuty P2'),
      bullet('Consumer lag > 100k → PagerDuty P1'),
      bullet('DLQ 적재율 > 0.1% → Slack 경보'),
      quote('파이프라인 장애는 데이터 유실이 아닌 지연으로 처리한다. Exactly-once 보장이 최우선이다.'),
    ],
  },

  // ── 3. OAuth PKCE 인증 구현 ──────────────────────────────────────────────────
  {
    yaml: {
      version: 1,
      doc: { id: 'doc-oauth-pkce', source: 'oauth-pkce-impl.md', title: 'OAuth 2.0 PKCE 인증 구현 가이드', bodyFormat: 'markdown', syncedAt: '2026-06-10 11:00', teamId: 'platform' },
      missions: [
        {
          id: 'mission-oauth-spec', title: 'PKCE 플로우 설계', status: 'deployed', sourceAnchor: 'spec',
          goals: [
            { id: 'goal-flow-design', title: '인증 플로우 다이어그램', category: 'Spec', dod: 'PKCE 시퀀스 다이어그램 및 엣지 케이스 정의', order: 1, agentWorkflow: { workflowId: 'wf-flow' } },
          ],
        },
        {
          id: 'mission-oauth-impl', title: 'PKCE 구현 및 테스트', status: 'active', sourceAnchor: 'impl',
          goals: [
            { id: 'goal-backend', title: '백엔드 Authorization Server 구현', category: 'Code', dod: 'RFC 7636 준수, 90% 코드 커버리지', order: 1, agentWorkflow: { workflowId: 'wf-backend' } },
            { id: 'goal-frontend', title: '프론트엔드 PKCE 클라이언트', category: 'Code', dod: 'Chromium + Safari PKCE E2E 통과', order: 2, agentWorkflow: { workflowId: 'wf-frontend' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-flow', goalId: 'goal-flow-design', missionId: 'mission-oauth-spec', status: 'done', primaryAgent: 'arch', steps: [{ id: 's1', agent: 'arch', status: 'done' }] },
        { id: 'wf-backend', goalId: 'goal-backend', missionId: 'mission-oauth-impl', status: 'active', primaryAgent: 'code', steps: [{ id: 's2', agent: 'code', status: 'done' }, { id: 's3', agent: 'code', status: 'active' }] },
        { id: 'wf-frontend', goalId: 'goal-frontend', missionId: 'mission-oauth-impl', status: 'pending', primaryAgent: 'code', steps: [{ id: 's4', agent: 'code', status: 'pending' }] },
      ],
    },
    blocks: [
      h(1, 'OAuth 2.0 PKCE 인증 구현 가이드'),
      callout('RFC 7636 준수 · Code Verifier 최소 43자 · S256 챌린지 방식', '🔐'),
      divider(),
      h(2, '1. PKCE 플로우 다이어그램'),
      code(`클라이언트                    Authorization Server
   │                                   │
   │── (1) code_verifier 생성 ──────────┤
   │   code_challenge = SHA256(verifier)│
   │                                   │
   │── (2) /authorize 요청 ───────────►│
   │   ?code_challenge=xxx             │
   │   &code_challenge_method=S256     │
   │                                   │
   │◄─ (3) authorization_code ─────────│
   │                                   │
   │── (4) /token 요청 ──────────────►│
   │   code=xxx                        │
   │   &code_verifier=yyy              │
   │                                   │
   │◄─ (5) access_token + refresh_token│`, 'plain text'),
      divider(),
      h(2, '2. Code Verifier / Challenge 생성'),
      code(`// 브라우저 Web Crypto API 사용
async function generatePKCE() {
  // 1. Random bytes (32 octets = 43~128자 base64url)
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  const verifier = base64urlEncode(array);

  // 2. SHA-256 해시
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);

  const challenge = base64urlEncode(new Uint8Array(digest));
  return { verifier, challenge };
}

function base64urlEncode(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=/g, '');
}`, 'typescript'),
      divider(),
      h(2, '3. 보안 고려사항'),
      table([
        ['항목', '요구사항', '구현 방법'],
        ['Code Verifier 저장', 'sessionStorage (XSS 주의)', 'HttpOnly Cookie + SameSite=Strict'],
        ['State 파라미터', 'CSRF 방어 필수', 'crypto.randomUUID() 생성'],
        ['Redirect URI', '정확한 일치 검증', '화이트리스트 DB 비교'],
        ['Token 수명', 'AT: 15분 / RT: 7일', 'Refresh Rotation 적용'],
      ]),
      divider(),
      h(2, '4. 구현 체크리스트'),
      todo('Authorization Endpoint PKCE 파라미터 수신', true),
      todo('code_challenge 검증 (SHA-256)', true),
      todo('Token Endpoint verifier 검증', false),
      todo('Refresh Token Rotation', false),
      todo('Revocation Endpoint 구현'),
      todo('E2E 테스트 (Chrome, Safari, Firefox)'),
    ],
  },

  // ── 4. API Rate Limiting ──────────────────────────────────────────────────────
  {
    yaml: {
      version: 1,
      doc: { id: 'doc-rate-limiting', source: 'api-rate-limiting.md', title: 'API Rate Limiting 전략', bodyFormat: 'markdown', syncedAt: '2026-06-10 12:00', teamId: 'platform' },
      missions: [
        {
          id: 'mission-rl-design', title: 'Rate Limiting 정책 설계', status: 'active', sourceAnchor: 'design',
          goals: [
            { id: 'goal-algorithm', title: '알고리즘 선택', category: 'Spec', dod: 'Token Bucket vs Sliding Window 비교 및 선택 확정', order: 1, agentWorkflow: { workflowId: 'wf-algo' } },
            { id: 'goal-tiers', title: '요금제별 한도 정의', category: 'Spec', dod: 'Free/Pro/Enterprise 플랜 한도 및 초과 정책 확정', order: 2, agentWorkflow: { workflowId: 'wf-tiers' } },
            { id: 'goal-impl', title: 'Redis 기반 구현', category: 'Code', dod: '분산 환경에서 카운터 정확성 99.99% 달성', order: 3, agentWorkflow: { workflowId: 'wf-rl-impl' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-algo', goalId: 'goal-algorithm', missionId: 'mission-rl-design', status: 'done', primaryAgent: 'arch', steps: [{ id: 's1', agent: 'arch', status: 'done' }] },
        { id: 'wf-tiers', goalId: 'goal-tiers', missionId: 'mission-rl-design', status: 'active', primaryAgent: 'spec', steps: [{ id: 's2', agent: 'spec', status: 'done' }, { id: 's3', agent: 'spec', status: 'active' }] },
        { id: 'wf-rl-impl', goalId: 'goal-impl', missionId: 'mission-rl-design', status: 'pending', primaryAgent: 'code', steps: [{ id: 's4', agent: 'code', status: 'pending' }] },
      ],
    },
    blocks: [
      h(1, 'API Rate Limiting 전략'),
      callout('알고리즘: Sliding Window Counter | 저장소: Redis Cluster | 헤더: RateLimit-Policy', '🚦'),
      divider(),
      h(2, '1. 알고리즘 비교'),
      table([
        ['알고리즘', '정밀도', '메모리', '구현 복잡도', '권장 용도'],
        ['Fixed Window', '낮음 (버스트 허용)', 'O(1)', '단순', '내부 서비스'],
        ['Sliding Window Log', '높음', 'O(n)', '복잡', '과금 API'],
        ['Token Bucket', '중간', 'O(1)', '중간', '일반 API'],
        ['Sliding Window Counter', '높음', 'O(1)', '중간', '권장 ✓'],
      ]),
      divider(),
      h(2, '2. 요금제별 한도'),
      table([
        ['플랜', '분당 요청', '일일 토큰', '버스트', '초과 정책'],
        ['Free', '60', '10,000', '×1.5', '429 응답'],
        ['Pro', '600', '100,000', '×2', 'Retry-After 헤더'],
        ['Enterprise', '6,000', '무제한', '×5', '알림 후 지연'],
      ]),
      divider(),
      h(2, '3. Redis Lua 스크립트'),
      code(`-- Sliding Window Counter (Redis Lua)
local key = KEYS[1]
local window = tonumber(ARGV[1])   -- 초 단위 윈도우
local limit  = tonumber(ARGV[2])   -- 최대 요청 수
local now    = tonumber(ARGV[3])   -- 현재 타임스탬프 (ms)

local window_start = now - window * 1000

-- 만료된 요청 제거
redis.call('ZREMRANGEBYSCORE', key, '-inf', window_start)

-- 현재 카운트 확인
local count = redis.call('ZCARD', key)

if count < limit then
  -- 요청 허용
  redis.call('ZADD', key, now, now .. '-' .. math.random(1000000))
  redis.call('EXPIRE', key, window + 1)
  return { 1, limit - count - 1 }
else
  -- 요청 거절
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')[2]
  local reset  = math.ceil((tonumber(oldest) + window * 1000 - now) / 1000)
  return { 0, reset }
end`, 'lua'),
      divider(),
      h(2, '4. 응답 헤더'),
      code(`HTTP/1.1 429 Too Many Requests
RateLimit-Limit: 60
RateLimit-Remaining: 0
RateLimit-Reset: 1749600000
Retry-After: 42
RateLimit-Policy: 60;w=60;comment="free-tier"`, 'plain text'),
      quote('Rate limiting은 서비스 보호이기도 하지만, 사용자에게 명확한 피드백을 제공하는 API 품질의 문제이기도 하다.'),
    ],
  },

  // ── 5. 모바일 결제 UX v3 ─────────────────────────────────────────────────────
  {
    yaml: {
      version: 1,
      doc: { id: 'doc-mobile-pay-v3', source: 'mobile-payment-ux-v3.md', title: '모바일 결제 UX v3 리서치', bodyFormat: 'markdown', syncedAt: '2026-06-10 13:00', teamId: 'product' },
      missions: [
        {
          id: 'mission-pay-research', title: '결제 경험 리서치', status: 'deployed', sourceAnchor: 'research',
          goals: [
            { id: 'goal-user-interview', title: '사용자 인터뷰 (20명)', category: 'Spec', dod: '결제 이탈 원인 top-5 확정', order: 1, agentWorkflow: { workflowId: 'wf-interview' } },
          ],
        },
        {
          id: 'mission-pay-redesign', title: '결제 플로우 재설계', status: 'active', sourceAnchor: 'redesign',
          goals: [
            { id: 'goal-wireframe', title: '와이어프레임 설계', category: 'Design', dod: '모바일 결제 5단계 플로우 확정', order: 1, agentWorkflow: { workflowId: 'wf-wire' } },
            { id: 'goal-prototype', title: '프로토타입 검증', category: 'QA', dod: 'A/B 테스트 CVR 개선 +12% 달성', order: 2, agentWorkflow: { workflowId: 'wf-proto' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-interview', goalId: 'goal-user-interview', missionId: 'mission-pay-research', status: 'done', primaryAgent: 'spec', steps: [{ id: 's1', agent: 'spec', status: 'done' }] },
        { id: 'wf-wire', goalId: 'goal-wireframe', missionId: 'mission-pay-redesign', status: 'active', primaryAgent: 'design', steps: [{ id: 's2', agent: 'design', status: 'done' }, { id: 's3', agent: 'design', status: 'active' }] },
        { id: 'wf-proto', goalId: 'goal-prototype', missionId: 'mission-pay-redesign', status: 'pending', primaryAgent: 'qa', steps: [{ id: 's4', agent: 'qa', status: 'pending' }] },
      ],
    },
    blocks: [
      h(1, '모바일 결제 UX v3 리서치'),
      callout('핵심 지표: 결제 전환율 CVR +12% | 결제 시간 단축 -30% | 오류 발생률 -60%', '📱'),
      divider(),
      h(2, '1. 리서치 인사이트'),
      h(3, '주요 이탈 원인 Top 5'),
      numbered('카드 정보 입력 단계에서 키보드 레이아웃 전환 불편 (38%)'),
      numbered('결제 실패 후 재시도 경로 불명확 (29%)'),
      numbered('주소 자동완성 오작동 (18%)'),
      numbered('금액 확인 화면 정보 과부하 (10%)'),
      numbered('생체인증 설정 미유도 (5%)'),
      divider(),
      h(2, '2. 개선 플로우 설계'),
      table([
        ['단계', 'v2 현재', 'v3 개선안', '예상 효과'],
        ['1. 상품 확인', '스크롤 필요', '접힌 요약 카드', '-2초'],
        ['2. 배송지', '수동 입력', '저장 주소 원탭', '-15초'],
        ['3. 결제수단', '목록 스크롤', '최근 수단 우선', '-8초'],
        ['4. 최종 확인', '풀 페이지', '바텀시트 모달', '-3초'],
        ['5. 완료', '정적 화면', '애니메이션 + 공유', '+만족도'],
      ]),
      divider(),
      h(2, '3. 접근성 요구사항'),
      bullet('터치 타겟 최소 44×44pt (WCAG 2.5.5)'),
      bullet('색상만으로 상태 구분 금지 — 아이콘·텍스트 병행'),
      bullet('동적 콘텐츠 aria-live 영역 적용'),
      bullet('화면 확대 200% 기준 레이아웃 깨짐 없음'),
      divider(),
      h(2, '4. A/B 테스트 계획'),
      code(`실험 ID: exp-mobile-pay-v3
기간: 2026-06-15 ~ 2026-06-29 (2주)
대상: 신규 결제 시도 사용자 100%
분배: Control 50% / Treatment 50%

주요 지표:
  Primary:   결제 완료율 (CVR)
  Secondary: 결제 소요 시간, 오류율, 재시도율
  Guardrail: 결제 성공률 (Baseline 대비 -1% 초과 시 중단)

통계 방법:
  검정: 단측 z-test (α=0.05, Power=0.80)
  최소 샘플: 4,200명 per arm`, 'yaml'),
      quote('좋은 결제 경험은 사용자가 결제 과정을 인식하지 못할 때 달성된다.'),
    ],
  },

];

// ════════════════════════════════════════════════════════════════════════════════
// OBSIDIAN 문서 5세트 정의
// ════════════════════════════════════════════════════════════════════════════════

const OBSIDIAN_DOCS = [

  {
    id: 'doc-recommendation-engine',
    team: 'platform',
    yaml: {
      version: 1,
      doc: { id: 'doc-recommendation-engine', source: 'recommendation-engine.md', title: 'ML 추천 엔진 설계', bodyFormat: 'markdown', syncedAt: '2026-06-10 09:30', teamId: 'platform' },
      missions: [
        {
          id: 'mission-rec-model', title: '추천 모델 개발', status: 'active', sourceAnchor: 'model',
          goals: [
            { id: 'goal-collab-filter', title: '협업 필터링 베이스라인', category: 'Code', dod: 'NDCG@10 ≥ 0.35 달성', order: 1, agentWorkflow: { workflowId: 'wf-cf' } },
            { id: 'goal-llm-rerank', title: 'LLM 리랭킹 레이어', category: 'Code', dod: 'GPT-4o 리랭킹 지연 < 100ms', order: 2, agentWorkflow: { workflowId: 'wf-rerank' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-cf', goalId: 'goal-collab-filter', missionId: 'mission-rec-model', status: 'active', primaryAgent: 'code', steps: [{ id: 's1', agent: 'code', status: 'done' }, { id: 's2', agent: 'code', status: 'active' }] },
        { id: 'wf-rerank', goalId: 'goal-llm-rerank', missionId: 'mission-rec-model', status: 'pending', primaryAgent: 'code', steps: [{ id: 's3', agent: 'code', status: 'pending' }] },
      ],
    },
    md: `# ML 추천 엔진 설계

> **상태:** 개발 중 | **팀:** Platform API | **최종 수정:** 2026-06-10

---

## 목차

1. [개요](#1-개요)
2. [시스템 아키텍처](#2-시스템-아키텍처)
3. [모델 설계](#3-모델-설계)
4. [평가 지표](#4-평가-지표)
5. [인프라 요구사항](#5-인프라-요구사항)

---

## 1. 개요

추천 엔진은 사용자별 **협업 필터링(CF)** 기반 후보 생성과 **LLM 리랭킹**을 결합한 2단계 아키텍처로 설계합니다.

> [!NOTE]
> 콜드스타트 문제 해결을 위해 신규 사용자(< 5개 인터랙션)는 인기도 기반 Fallback을 적용합니다.

---

## 2. 시스템 아키텍처

\`\`\`mermaid
graph TD
  U[User Request] --> C[Candidate Generator]
  C --> |Top-200| R[LLM Reranker]
  R --> |Top-20| F[Feature Fetcher]
  F --> |Hydrated| API[Response]

  CF[Matrix Factorization] --> C
  POP[Popularity Fallback] --> C
  HIST[User History] --> R
\`\`\`

### 컴포넌트별 역할

| 컴포넌트 | 기술 스택 | SLA |
|---|---|---|
| Candidate Generator | ALS (Apache Spark) | 50ms p99 |
| LLM Reranker | GPT-4o (4k context) | 100ms p99 |
| Feature Store | Redis + Feast | 5ms p99 |
| Model Registry | MLflow | - |

---

## 3. 모델 설계

### 3.1 Matrix Factorization (ALS)

\`\`\`python
from pyspark.ml.recommendation import ALS

als = ALS(
    maxIter=15,
    regParam=0.01,
    rank=128,
    userCol="userId",
    itemCol="itemId",
    ratingCol="implicitScore",
    implicitPrefs=True,
    coldStartStrategy="drop"
)

model = als.fit(interaction_df)
candidates = model.recommendForAllUsers(200)
\`\`\`

### 3.2 LLM 리랭킹 프롬프트

\`\`\`
시스템: 너는 개인화 추천 전문가이다.
사용자 최근 활동: {recent_actions}
후보 항목 목록: {candidates_json}

다음 기준으로 Top-20을 선별하라:
- 사용자 관심사와의 의미적 연관성
- 최신성 (가중치 0.3)
- 다양성 (동일 카테고리 최대 3개)
\`\`\`

---

## 4. 평가 지표

| 지표 | 목표 | 현재 | 측정 방법 |
|---|---|---|---|
| NDCG@10 | ≥ 0.35 | 0.29 | Offline eval |
| Hit Rate@5 | ≥ 0.45 | 0.38 | A/B test |
| Coverage | ≥ 0.30 | 0.41 | Catalog % |
| Latency p99 | < 150ms | 180ms | APM |

---

## 5. 인프라 요구사항

- [ ] Spark Cluster: 16 core × 4 노드 (학습 전용)
- [ ] Redis: 32GB RAM (Feature Store)
- [ ] GPT-4o API: 분당 50만 토큰 할당
- [x] MLflow Tracking Server 구축
- [x] Feature Store (Feast) 배포

---

*추천 모델 성능 향상에는 데이터 품질이 알고리즘보다 3배 더 중요하다.*
`,
  },

  {
    id: 'doc-realtime-collab',
    team: 'product',
    yaml: {
      version: 1,
      doc: { id: 'doc-realtime-collab', source: 'realtime-collaboration.md', title: '실시간 협업 기능 설계', bodyFormat: 'markdown', syncedAt: '2026-06-10 10:30', teamId: 'product' },
      missions: [
        {
          id: 'mission-crdt', title: 'CRDT 기반 동시 편집', status: 'active', sourceAnchor: 'crdt',
          goals: [
            { id: 'goal-ot', title: 'Yjs CRDT 통합', category: 'Code', dod: '3인 동시 편집 충돌 없음, undo 지원', order: 1, agentWorkflow: { workflowId: 'wf-yjs' } },
            { id: 'goal-presence', title: '실시간 커서 공유', category: 'Code', dod: '커서 위치 지연 < 50ms', order: 2, agentWorkflow: { workflowId: 'wf-cursor' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-yjs', goalId: 'goal-ot', missionId: 'mission-crdt', status: 'active', primaryAgent: 'code', steps: [{ id: 's1', agent: 'code', status: 'done' }, { id: 's2', agent: 'code', status: 'active' }] },
        { id: 'wf-cursor', goalId: 'goal-presence', missionId: 'mission-crdt', status: 'pending', primaryAgent: 'code', steps: [{ id: 's3', agent: 'code', status: 'pending' }] },
      ],
    },
    md: `# 실시간 협업 기능 설계

> [!WARNING]
> 이 문서는 진행 중인 설계입니다. 구현 전 아키텍처 검토 미팅 필수.

## 기술 선택: CRDT vs OT

| 기준 | CRDT (Yjs) | OT (ShareDB) |
|------|-----------|--------------|
| 오프라인 지원 | ✅ 기본 | ❌ 서버 의존 |
| 충돌 해결 | 자동 (수렴 보장) | 서버 중재 |
| 성능 | 클라이언트 부하 | 서버 부하 |
| 선택 | **✅ 채택** | ❌ |

## Yjs 통합 구현

\`\`\`typescript
import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { QuillBinding } from 'y-quill';

const ydoc = new Y.Doc();
const provider = new WebsocketProvider(
  'wss://collab.example.com/ws',
  'room-' + documentId,
  ydoc,
  { connect: true }
);

// 텍스트 공유
const ytext = ydoc.getText('content');
const binding = new QuillBinding(ytext, quill, provider.awareness);

// 커서 위치 공유
provider.awareness.setLocalStateField('cursor', {
  anchor: quill.getSelection()?.index,
  head: quill.getSelection()?.index,
  color: userColor,
  name: userName,
});
\`\`\`

## 오프라인 지원 전략

1. **로컬 우선 저장** — IndexedDB에 Y.Doc 영속화
2. **재연결 시 자동 동기화** — CRDT 수렴 알고리즘
3. **충돌 시각화** — 오프라인 편집 내용 하이라이트

\`\`\`typescript
import { IndexeddbPersistence } from 'y-indexeddb';

const persistence = new IndexeddbPersistence('doc-' + documentId, ydoc);
persistence.on('synced', () => {
  console.log('오프라인 변경사항 복원 완료');
});
\`\`\`

## 성능 요구사항

- [ ] 동시 편집자 최대 50명
- [ ] 커서 업데이트 지연 < 50ms (p99)
- [ ] 문서 상태 머지 < 100ms
- [x] WebSocket 연결 유지 (ping/pong 30초)
- [x] 자동 재연결 (exponential backoff)

---

> CRDT는 "항상 옳은 답은 없지만, 모두가 같은 답을 본다"는 원칙으로 작동한다.
`,
  },

  {
    id: 'doc-search-indexing',
    team: 'platform',
    yaml: {
      version: 1,
      doc: { id: 'doc-search-indexing', source: 'search-indexing.md', title: '전문 검색 인덱싱 최적화', bodyFormat: 'markdown', syncedAt: '2026-06-10 11:30', teamId: 'platform' },
      missions: [
        {
          id: 'mission-search-perf', title: '검색 성능 최적화', status: 'active', sourceAnchor: 'perf',
          goals: [
            { id: 'goal-index-design', title: '인덱스 설계 최적화', category: 'Spec', dod: '쿼리 지연 p99 < 50ms, 인덱스 크기 -30%', order: 1, agentWorkflow: { workflowId: 'wf-index' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-index', goalId: 'goal-index-design', missionId: 'mission-search-perf', status: 'active', primaryAgent: 'code', steps: [{ id: 's1', agent: 'code', status: 'done' }, { id: 's2', agent: 'code', status: 'active' }] },
      ],
    },
    md: `# 전문 검색 인덱싱 최적화

## 현황 분석

\`\`\`
검색 쿼리 지연 (Elasticsearch 7.x):
  p50:  28ms  ✅
  p95:  87ms  ⚠️
  p99: 340ms  ❌ (목표: 50ms)

인덱스 크기: 2.4TB (샤드당 240GB)
\`\`\`

## 최적화 전략

### 1. 매핑 최적화

\`\`\`json
{
  "mappings": {
    "properties": {
      "title": {
        "type": "text",
        "analyzer": "korean_analyzer",
        "fields": {
          "keyword": { "type": "keyword", "ignore_above": 256 },
          "suggest": { "type": "completion" }
        }
      },
      "body": {
        "type": "text",
        "analyzer": "korean_analyzer",
        "index_options": "offsets",
        "term_vector": "with_positions_offsets"
      },
      "created_at": { "type": "date", "format": "epoch_millis" },
      "team_id":    { "type": "keyword" }
    }
  }
}
\`\`\`

### 2. 한국어 분석기

\`\`\`json
{
  "analysis": {
    "analyzer": {
      "korean_analyzer": {
        "type": "custom",
        "tokenizer": "nori_tokenizer",
        "filter": ["nori_readingform", "lowercase", "nori_number"]
      }
    },
    "tokenizer": {
      "nori_tokenizer": {
        "type": "nori_tokenizer",
        "decompound_mode": "mixed",
        "discard_punctuation": true
      }
    }
  }
}
\`\`\`

### 3. 검색 쿼리 최적화

| 기법 | 전 | 후 | 효과 |
|------|----|----|------|
| filter → bool query | 340ms | 180ms | -47% |
| Doc values 비활성화 (비정렬 필드) | 180ms | 95ms | -47% |
| Shard 개수 최적화 (20→10) | 95ms | 48ms | -49% |
| 쿼리 캐시 활성화 | 48ms | 12ms | -75% |

## 모니터링 설정

- [ ] Elastic APM 슬로우 쿼리 임계값 50ms 설정
- [ ] 인덱스 크기 알림 (샤드 80GB 초과 시)
- [x] Hot-Warm 티어링 구성
- [x] ILM 정책 적용 (30일 후 cold tier)
`,
  },

  {
    id: 'doc-payment-webhook',
    team: 'product',
    yaml: {
      version: 1,
      doc: { id: 'doc-payment-webhook', source: 'payment-webhook.md', title: '결제 Webhook 처리 아키텍처', bodyFormat: 'markdown', syncedAt: '2026-06-10 12:30', teamId: 'product' },
      missions: [
        {
          id: 'mission-webhook-reliable', title: '신뢰성 있는 Webhook 처리', status: 'active', sourceAnchor: 'reliable',
          goals: [
            { id: 'goal-idempotent', title: '멱등성 보장 구현', category: 'Code', dod: '중복 이벤트 처리 0건, Redis 기반 dedup', order: 1, agentWorkflow: { workflowId: 'wf-idem' } },
            { id: 'goal-retry', title: 'Retry 정책 구현', category: 'Code', dod: '실패 이벤트 최대 5회 재시도, DLQ 구성', order: 2, agentWorkflow: { workflowId: 'wf-retry' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-idem', goalId: 'goal-idempotent', missionId: 'mission-webhook-reliable', status: 'active', primaryAgent: 'code', steps: [{ id: 's1', agent: 'code', status: 'done' }, { id: 's2', agent: 'code', status: 'active' }] },
        { id: 'wf-retry', goalId: 'goal-retry', missionId: 'mission-webhook-reliable', status: 'pending', primaryAgent: 'code', steps: [{ id: 's3', agent: 'code', status: 'pending' }] },
      ],
    },
    md: `# 결제 Webhook 처리 아키텍처

> [!IMPORTANT]
> 결제 이벤트는 **Exactly-once** 처리가 보장되어야 합니다.
> 중복 처리 시 이중 결제 또는 이중 환불이 발생할 수 있습니다.

## Webhook 수신 플로우

\`\`\`
PG사 → [Webhook Endpoint] → [Signature 검증] → [Kafka 발행]
                                                      ↓
                                              [Consumer Group]
                                            ┌──────┴──────┐
                                      [멱등성 체크]   [DLQ]
                                            ↓
                                      [Order Service]
\`\`\`

## 서명 검증

\`\`\`typescript
import * as crypto from 'node:crypto';

function verifyTossSignature(
  rawBody: Buffer,
  signature: string,
  secret: string
): boolean {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('base64');

  // 타이밍 공격 방지 — timingSafeEqual 사용
  return crypto.timingSafeEqual(
    Buffer.from(signature, 'base64'),
    Buffer.from(expected, 'base64')
  );
}
\`\`\`

## 멱등성 보장 (Redis)

\`\`\`typescript
async function processWebhookIdempotent(
  eventId: string,
  handler: () => Promise<void>
): Promise<'processed' | 'duplicate'> {
  const key = \`webhook:processed:\${eventId}\`;
  const ttl = 60 * 60 * 24 * 7; // 7일

  // NX: 존재하지 않을 때만 SET
  const set = await redis.set(key, '1', 'EX', ttl, 'NX');

  if (!set) return 'duplicate';

  await handler();
  return 'processed';
}
\`\`\`

## Retry 정책

| 시도 | 대기 시간 | 누적 대기 |
|------|-----------|-----------|
| 1차 | 즉시 | 0초 |
| 2차 | 30초 | 30초 |
| 3차 | 5분 | 5.5분 |
| 4차 | 30분 | 35.5분 |
| 5차 | 2시간 | 2.6시간 |
| DLQ | 수동 처리 | - |

## 체크리스트

- [x] HTTPS 전용 수신 엔드포인트
- [x] 서명 검증 (HMAC-SHA256)
- [x] 응답 200 즉시 반환 (비동기 처리)
- [ ] 멱등성 키 저장 (Redis NX)
- [ ] Exponential backoff retry
- [ ] DLQ 알림 (Slack + PagerDuty)
`,
  },

  {
    id: 'doc-notification-hub',
    team: 'global',
    yaml: {
      version: 1,
      doc: { id: 'doc-notification-hub', source: 'notification-hub.md', title: '알림 허브 아키텍처', bodyFormat: 'markdown', syncedAt: '2026-06-10 13:30', teamId: 'global' },
      missions: [
        {
          id: 'mission-notif-infra', title: '알림 인프라 구축', status: 'active', sourceAnchor: 'infra',
          goals: [
            { id: 'goal-fanout', title: 'Fan-out 파이프라인 구현', category: 'Code', dod: '100만 수신자 fanout < 30초', order: 1, agentWorkflow: { workflowId: 'wf-fanout' } },
            { id: 'goal-template', title: '다국어 템플릿 시스템', category: 'Code', dod: 'KO/EN/JA 템플릿 i18n 지원', order: 2, agentWorkflow: { workflowId: 'wf-template' } },
          ],
        },
      ],
      workflows: [
        { id: 'wf-fanout', goalId: 'goal-fanout', missionId: 'mission-notif-infra', status: 'active', primaryAgent: 'code', steps: [{ id: 's1', agent: 'code', status: 'done' }, { id: 's2', agent: 'code', status: 'active' }] },
        { id: 'wf-template', goalId: 'goal-template', missionId: 'mission-notif-infra', status: 'pending', primaryAgent: 'code', steps: [{ id: 's3', agent: 'code', status: 'pending' }] },
      ],
    },
    md: `# 알림 허브 아키텍처

## 지원 채널

| 채널 | 제공자 | 지연 목표 | 우선순위 |
|------|--------|-----------|---------|
| Push (iOS/Android) | Firebase FCM | < 2초 | P1 |
| Email | SendGrid | < 30초 | P2 |
| SMS | Twilio | < 10초 | P1 |
| In-App | WebSocket | < 500ms | P0 |
| Slack | Slack API | < 5초 | P3 |

## Fan-out 아키텍처

\`\`\`
[알림 트리거] → [Notification Service]
                        ↓
               [수신자 조회 + 선호도 필터]
                        ↓
              [Kafka: notification-fanout]
          ┌──────────┼──────────┬──────────┐
     [FCM Worker] [Email]  [SMS]    [WS Broadcaster]
\`\`\`

## 템플릿 엔진

\`\`\`typescript
// Handlebars 기반 다국어 템플릿
const templates = {
  'payment.success': {
    ko: {
      title: '결제가 완료되었습니다 ✅',
      body: '{{amount}}원 결제가 {{merchant}}에서 승인되었습니다.',
    },
    en: {
      title: 'Payment Successful ✅',
      body: '{{amount}} has been charged at {{merchant}}.',
    },
    ja: {
      title: 'お支払いが完了しました ✅',
      body: '{{merchant}}にて{{amount}}円が決済されました。',
    },
  },
};

function renderTemplate(
  templateId: string,
  locale: 'ko' | 'en' | 'ja',
  variables: Record<string, string>
): { title: string; body: string } {
  const template = templates[templateId]?.[locale] ?? templates[templateId]?.ko;
  return {
    title: Handlebars.compile(template.title)(variables),
    body:  Handlebars.compile(template.body)(variables),
  };
}
\`\`\`

## 수신 거부 정책

- **글로벌 수신 거부** — 모든 마케팅 알림 즉시 차단
- **채널별 수신 거부** — Push만 끄고 Email은 유지 가능
- **시간대 조용한 시간** — 오전 10시~저녁 9시 범위 외 Push 지연

\`\`\`typescript
async function shouldDeliver(
  userId: string,
  channel: Channel,
  type: NotificationType
): Promise<boolean> {
  const prefs = await getUserPreferences(userId);

  if (prefs.globalOptOut) return false;
  if (!prefs.channels[channel]) return false;
  if (type === 'marketing' && isQuietHours(prefs.timezone)) return false;

  return true;
}
\`\`\`

## 모니터링

- [ ] 채널별 전달 성공률 대시보드
- [ ] DLQ 크기 알림 (> 1000건)
- [x] FCM 토큰 갱신 파이프라인
- [x] Unsubscribe 처리 자동화
`,
  },

];

// ════════════════════════════════════════════════════════════════════════════════
// NOTION 업로드
// ════════════════════════════════════════════════════════════════════════════════

const SKIP_FIRST = process.argv.includes('--skip-first');
console.log('\n📤  Notion 업로드 시작\n');

for (const doc of (SKIP_FIRST ? NOTION_DOCS.slice(1) : NOTION_DOCS)) {
  const yamlText = stringify(doc.yaml);

  const props = {
    'Name':     { title: [{ text: { content: doc.yaml.doc.title } }] },
    'DocId':    { rich_text: [{ text: { content: doc.yaml.doc.id } }] },
    'TeamId':   doc.yaml.doc.teamId ? { select: { name: doc.yaml.doc.teamId } } : { select: null },
    'Status':   { select: { name: doc.yaml.missions?.[0]?.status ?? 'pending' } },
    'Kind':     { select: { name: 'workspace-doc' } },
    'Source':   { rich_text: [{ text: { content: doc.yaml.doc.source } }] },
    'SyncedAt': { date: { start: doc.yaml.doc.syncedAt.replace(' ', 'T') } },
  };

  const blocks = [
    ...chunkYaml(yamlText),
    divider(),
    ...doc.blocks,
  ];

  await createNotionPage(DOCS_DB, props, blocks);
  console.log(`  ✅  ${doc.yaml.doc.id}`);
}

// teams.collab.yaml도 업로드
const teamsYamlPath = join(FIXTURES_DIR, 'teams.collab.yaml');
const teamsContent  = readFileSync(teamsYamlPath, 'utf-8');
const teamsData     = parse(teamsContent);
for (const team of teamsData.teams) {
  await NOTION.pages.create({
    parent: { database_id: TEAMS_DB },
    properties: {
      'Name':     { title: [{ text: { content: `${team.name} (${team.id})` } }] },
      'TeamId':   { rich_text: [{ text: { content: team.id } }] },
      'Short':    { rich_text: [{ text: { content: team.short } }] },
      'Accent':   { rich_text: [{ text: { content: team.accent } }] },
      'Language': { rich_text: [{ text: { content: team.language } }] },
      'Role':     { rich_text: [{ text: { content: team.role } }] },
    },
    children: chunkYaml(teamsContent),
  });
  console.log(`  ✅  team-roster: ${team.id}`);
}

// ════════════════════════════════════════════════════════════════════════════════
// OBSIDIAN 저장
// ════════════════════════════════════════════════════════════════════════════════

console.log('\n📂  Obsidian vault 저장 시작\n');

for (const doc of OBSIDIAN_DOCS) {
  const teamDir = join(VAULT_PATH, doc.team);
  mkdirSync(teamDir, { recursive: true });

  // .collab.yaml
  const yamlText = stringify(doc.yaml);
  const yamlPath = join(teamDir, `${doc.id}.collab.yaml`);
  writeFileSync(yamlPath, yamlText, 'utf-8');

  // .md
  const mdPath = join(teamDir, `${doc.id}.md`);
  writeFileSync(mdPath, doc.md.trim() + '\n', 'utf-8');

  console.log(`  ✅  ${doc.team}/${doc.id}.{collab.yaml,md}`);
}

// teams.collab.yaml도 vault 루트에 복사
writeFileSync(join(VAULT_PATH, 'teams.collab.yaml'), teamsContent, 'utf-8');
console.log(`  ✅  teams.collab.yaml (루트)`);

console.log(`\n✨  완료!`);
console.log(`\n  Obsidian vault: ${VAULT_PATH}`);
console.log(`  Notion page:    https://notion.so/${DOCS_DB.replace(/-/g,'')}`)
