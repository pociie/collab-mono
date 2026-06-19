// Figma MCP OAuth 자동화 스크립트
// Usage: node figma-oauth.mjs
// 1. 클라이언트 동적 등록
// 2. PKCE 인증 코드 플로우
// 3. 브라우저에서 Figma 로그인
// 4. 토큰 획득 → Claude Code MCP 설정 자동 업데이트

import { createServer } from 'http';
import { createHash, randomBytes } from 'crypto';
import { exec } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const FIGMA_OAUTH = {
  authEndpoint:   'https://www.figma.com/oauth/mcp',
  tokenEndpoint:  'https://api.figma.com/v1/oauth/token',
  registerEndpoint: 'https://api.figma.com/v1/oauth/mcp/register',
  scope: 'mcp:connect',
  redirectUri: 'http://localhost:9988/callback',
};

// ── PKCE helpers ─────────────────────────────────────────────
function base64urlEncode(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}
function generateCodeVerifier() {
  return base64urlEncode(randomBytes(32));
}
function generateCodeChallenge(verifier) {
  return base64urlEncode(createHash('sha256').update(verifier).digest());
}
function generateState() {
  return randomBytes(16).toString('hex');
}

// ── Dynamic client registration ───────────────────────────────
async function registerClient() {
  const res = await fetch(FIGMA_OAUTH.registerEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_name: 'Claude Code (Local)',
      redirect_uris: [FIGMA_OAUTH.redirectUri],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: FIGMA_OAUTH.scope,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Client registration failed (${res.status}): ${err}`);
  }
  return res.json();
}

// ── Local callback server ─────────────────────────────────────
function waitForCallback(expectedState) {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url, 'http://localhost:9988');
      if (url.pathname !== '/callback') return;

      const code  = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const error = url.searchParams.get('error');

      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      if (error) {
        res.end(`<h2>❌ 인증 실패: ${error}</h2><p>이 창을 닫고 터미널을 확인하세요.</p>`);
        server.close();
        reject(new Error(`OAuth error: ${error}`));
        return;
      }
      if (state !== expectedState) {
        res.end('<h2>❌ State 불일치 — CSRF 공격 방어</h2>');
        server.close();
        reject(new Error('State mismatch'));
        return;
      }
      res.end(`
        <html><body style="font-family:system-ui;padding:40px;background:#1A1D24;color:#E2E5EA">
        <h2 style="color:#8B8BFF">✅ Figma 인증 완료!</h2>
        <p>이 창을 닫아도 됩니다. Claude Code에서 Figma MCP를 사용할 수 있습니다.</p>
        </body></html>
      `);
      server.close();
      resolve(code);
    });

    server.listen(9988, 'localhost');
    server.on('error', reject);
    setTimeout(() => { server.close(); reject(new Error('Timeout: 5분 내 인증 필요')); }, 300_000);
  });
}

// ── Token exchange ────────────────────────────────────────────
async function exchangeCode(clientId, clientSecret, code, codeVerifier) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: FIGMA_OAUTH.redirectUri,
    code_verifier: codeVerifier,
    client_id: clientId,
  });

  // If no secret (public client), omit; otherwise Basic auth
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (clientSecret) {
    headers['Authorization'] = 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  }

  const res = await fetch(FIGMA_OAUTH.tokenEndpoint, { method: 'POST', headers, body });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Token exchange failed (${res.status}): ${err}`);
  }
  return res.json();
}

// ── Update Claude Code MCP config ────────────────────────────
function updateClaudeConfig(accessToken) {
  const configPath = join(homedir(), '.claude.json');
  let config = {};
  try { config = JSON.parse(readFileSync(configPath, 'utf8')); } catch {}

  if (!config.mcpServers) config.mcpServers = {};
  config.mcpServers['figma'] = {
    type: 'http',
    url: 'https://mcp.figma.com/mcp',
    headers: { 'Authorization': `Bearer ${accessToken}` },
  };

  writeFileSync(configPath, JSON.stringify(config, null, 2));
  console.log('✅ ~/.claude.json 업데이트 완료');
}

// ── Open browser ──────────────────────────────────────────────
function openBrowser(url) {
  const cmd = process.platform === 'darwin' ? `open "${url}"`
    : process.platform === 'win32' ? `start "${url}"`
    : `xdg-open "${url}"`;
  exec(cmd);
}

// ── Main ──────────────────────────────────────────────────────
async function main() {
  console.log('\n🔐 Figma MCP OAuth 인증 시작\n');

  // 1. Client registration
  console.log('1. 클라이언트 동적 등록 중...');
  let clientId, clientSecret;
  try {
    const client = await registerClient();
    clientId     = client.client_id;
    clientSecret = client.client_secret; // may be undefined for public clients
    console.log(`   client_id: ${clientId}`);
  } catch (e) {
    console.warn(`   동적 등록 실패: ${e.message}`);
    // Fallback: use a fixed client_id if Figma requires pre-registered clients
    // The Claude Code figma plugin uses its own registered client.
    // We can't replicate that, but we try anyway.
    throw e;
  }

  // 2. PKCE
  const codeVerifier  = generateCodeVerifier();
  const codeChallenge = generateCodeChallenge(codeVerifier);
  const state         = generateState();

  // 3. Build auth URL
  const authUrl = new URL(FIGMA_OAUTH.authEndpoint);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', FIGMA_OAUTH.redirectUri);
  authUrl.searchParams.set('scope', FIGMA_OAUTH.scope);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('code_challenge', codeChallenge);
  authUrl.searchParams.set('code_challenge_method', 'S256');

  console.log('\n2. 브라우저에서 Figma 로그인 진행 중...');
  console.log(`   URL: ${authUrl.toString()}\n`);

  openBrowser(authUrl.toString());

  // 4. Wait for callback
  console.log('3. 인증 완료 대기 중 (localhost:9988)...');
  const code = await waitForCallback(state);
  console.log('   ✅ 인증 코드 수신');

  // 5. Token exchange
  console.log('\n4. 액세스 토큰 교환 중...');
  const tokens = await exchangeCode(clientId, clientSecret, code, codeVerifier);
  console.log('   ✅ 토큰 획득:', JSON.stringify(tokens, null, 2));

  // 6. Update config
  console.log('\n5. Claude Code MCP 설정 업데이트 중...');
  updateClaudeConfig(tokens.access_token);

  console.log('\n🎉 완료! Claude Code를 재시작하면 Figma MCP가 연결됩니다.\n');
}

main().catch(err => {
  console.error('\n❌ 오류:', err.message);
  process.exit(1);
});
