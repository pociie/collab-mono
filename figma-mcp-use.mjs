// Figma MCP 직접 호출 스크립트
// use_figma 도구를 통해 Figma 플러그인 API를 실행
// Usage: node figma-mcp-use.mjs

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dir = dirname(fileURLToPath(import.meta.url));
const TOKEN = 'figu_GzYvLvKU6w6nPAzrvr2xGiVKmll99tGJuJOO7E9h';
const FILE_KEY = 'a0Pr8Hak9vVWHsS6DOyrgq';
const MCP_URL = 'https://mcp.figma.com/mcp';

// ── SSE 응답 파서 ─────────────────────────────────────────────
function parseSSE(text) {
  const events = [];
  const lines = text.split('\n');
  let currentEvent = {};

  for (const line of lines) {
    if (line.startsWith('event: ')) {
      currentEvent.event = line.slice(7).trim();
    } else if (line.startsWith('data: ')) {
      const dataStr = line.slice(6).trim();
      try {
        currentEvent.data = JSON.parse(dataStr);
      } catch {
        currentEvent.data = dataStr;
      }
    } else if (line === '' && Object.keys(currentEvent).length > 0) {
      events.push(currentEvent);
      currentEvent = {};
    }
  }
  if (Object.keys(currentEvent).length > 0) events.push(currentEvent);
  return events;
}

// ── MCP 호출 ─────────────────────────────────────────────────
async function mcpCall(method, params, sessionId = null) {
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json, text/event-stream',
    'Authorization': `Bearer ${TOKEN}`,
  };
  if (sessionId) headers['mcp-session-id'] = sessionId;

  const body = JSON.stringify({
    jsonrpc: '2.0',
    method,
    id: Date.now(),
    params,
  });

  const res = await fetch(MCP_URL, { method: 'POST', headers, body });
  const text = await res.text();

  console.log(`\n[${method}] Status: ${res.status}`);

  // Extract session ID from response headers
  const newSessionId = res.headers.get('mcp-session-id') || sessionId;

  // Parse SSE or JSON
  let data;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('event-stream') || text.startsWith('event:') || text.startsWith('data:')) {
    const events = parseSSE(text);
    data = events.map(e => e.data).filter(Boolean);
    if (data.length === 1) data = data[0];
  } else {
    try { data = JSON.parse(text); } catch { data = text; }
  }

  return { data, sessionId: newSessionId, status: res.status };
}

// ── Plugin コード読み込み ─────────────────────────────────────
function loadPluginCode() {
  const code = readFileSync(join(__dir, 'apps/web/workspace/Collab/figma-export-plugin.js'), 'utf8');
  // figma プラグイン API コード として実行可能な形式に変換
  // run() 함수가 이미 마지막에 호출됨
  return code;
}

// ── Main ─────────────────────────────────────────────────────
async function main() {
  console.log('🔌 Figma MCP use_figma 호출 시작\n');

  // 1. Initialize
  console.log('1. MCP 세션 초기화...');
  const initRes = await mcpCall('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: { roots: { listChanged: false }, sampling: {} },
    clientInfo: { name: 'claude-code-local', version: '1.0.0' },
  });

  const sessionId = initRes.sessionId;
  console.log('   Session ID:', sessionId || '(없음 - stateless)');
  console.log('   Result:', JSON.stringify(initRes.data?.result?.serverInfo || initRes.data, null, 2).slice(0, 200));

  // 2. notifications/initialized
  if (sessionId) {
    await mcpCall('notifications/initialized', {}, sessionId);
  }

  // 3. Load plugin code
  console.log('\n2. 플러그인 코드 로딩...');
  const pluginCode = loadPluginCode();
  console.log(`   코드 길이: ${pluginCode.length} chars`);

  if (pluginCode.length > 50000) {
    console.error('❌ 코드가 50,000자 제한을 초과합니다. 코드를 분할해야 합니다.');
    process.exit(1);
  }

  // 4. Call use_figma
  console.log('\n3. use_figma 호출 중...');
  console.log(`   File Key: ${FILE_KEY}`);
  console.log(`   Description: Create Collab.AI Components + Screens`);

  const useRes = await mcpCall('tools/call', {
    name: 'use_figma',
    arguments: {
      fileKey: FILE_KEY,
      code: pluginCode,
      description: 'Collab.AI 디자인 시스템 구축: Components 페이지에 Button/Badge/Avatar/NavItem/ChatMessage 컴포넌트 생성, Screens 페이지에 Dashboard + Workspace 화면 생성 (dark theme, #8B8BFF primary)',
    },
  }, sessionId);

  console.log('\n4. 결과:');
  if (useRes.status >= 400) {
    console.error('❌ 오류 응답:', JSON.stringify(useRes.data, null, 2));
  } else {
    console.log(JSON.stringify(useRes.data, null, 2));
  }
}

main().catch(err => {
  console.error('\n❌ 오류:', err.message);
  process.exit(1);
});
