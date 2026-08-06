import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const runId = process.argv[2] || 'react-authenticated-design-editor-launch';
const reactUrl = process.env.COLLAB_DESIGN_EDITOR_SMOKE_WEB_URL || 'http://127.0.0.1:5274';
const adminApi = process.env.COLLAB_DESIGN_EDITOR_SMOKE_ADMIN_API || 'http://127.0.0.1:3104';
const toolOrigin = process.env.COLLAB_DESIGN_EDITOR_SMOKE_TOOL_ORIGIN || 'http://127.0.0.1:5281';
const userId = process.env.COLLAB_DESIGN_EDITOR_SMOKE_USER_ID || 'local.design';
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const reportPath = path.join(runDir, 'react-authenticated-design-editor-launch-smoke.json');
const screenshotPath = path.join(runDir, 'react-authenticated-design-editor-launch-smoke.png');

await mkdir(runDir, { recursive: true });

const personalAgentSettings = await fetchJson(
  `${adminApi}/team/personal-agent-settings?userId=${encodeURIComponent(userId)}`,
  { headers: { cookie: `collab_user_id=${encodeURIComponent(userId)}` } },
);
const codexConnection = personalAgentSettings.modelAuth?.find(
  connection =>
    connection.providerId === 'codex' &&
    connection.credentialStatus === 'ready' &&
    connection.capabilities?.includes('text.generate'),
);
assert(codexConnection?.connectionRef, 'Admin did not expose a ready Codex connection reference.');
assert(codexConnection?.selectedModel, 'Admin did not expose an account-catalog Codex model.');

let capturedGrantRequest;
let capturedGrantResponse;
const consoleErrors = [];
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== new URL(reactUrl).origin) {
      await route.continue();
      return;
    }
    const response = fixtureResponse(url.pathname, request.method());
    if (response) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(response),
      });
      return;
    }
    if (url.pathname === '/team/tool-launch-sessions' && request.method() === 'POST') {
      capturedGrantRequest = request.postDataJSON();
      const upstream = await fetch(`${adminApi}/team/tool-launch-sessions`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: new URL(reactUrl).origin,
          cookie: `collab_user_id=${encodeURIComponent(userId)}`,
        },
        body: request.postData(),
      });
      capturedGrantResponse = await upstream.json();
      await route.fulfill({
        status: upstream.status,
        contentType: 'application/json',
        body: JSON.stringify(capturedGrantResponse),
      });
      return;
    }
    await route.continue();
  });

  await page.goto(`${reactUrl}/preset`, { waitUntil: 'networkidle' });
  await page.getByTitle('설정 열기').click();
  await page
    .locator('nav[aria-label="설정 카테고리"]')
    .waitFor({
      state: 'visible',
      timeout: 15_000,
    })
    .catch(async error => {
      throw new Error(
        `React preset did not render:\n${(await page.locator('body').innerText()).slice(0, 8_000)}`,
        { cause: error },
      );
    });
  await page.getByRole('button', { name: '도구', exact: true }).click();
  const card = page.locator('article.stm-tool-card').filter({ hasText: 'tools/design-editor' });
  await card.waitFor({ state: 'visible', timeout: 15_000 }).catch(async error => {
    throw new Error(
      `React tools category did not render:\n${(await page.locator('body').innerText()).slice(0, 12_000)}`,
      { cause: error },
    );
  });
  const install = card.getByRole('button', { name: '도구 설치', exact: true });
  if (await install.isVisible().catch(() => false)) await install.click();
  await card.getByText('AI 대화·프롬프트 모델', { exact: true }).waitFor({ state: 'visible' });
  const popupPromise = page.waitForEvent('popup');
  await card.getByRole('button', { name: '도구 열기', exact: true }).click();
  const popup = await popupPromise;
  await popup
    .waitForURL(url => url.origin === toolOrigin && url.searchParams.has('toolSessionBinding'), {
      timeout: 30_000,
    })
    .catch(async error => {
      throw new Error(
        `Design Editor popup did not activate. url=${popup.url()} body=${(
          await popup
            .locator('body')
            .innerText()
            .catch(() => '')
        ).slice(
          0,
          4_000,
        )} grant=${JSON.stringify({ capturedGrantRequest, capturedGrantResponse })}`,
        { cause: error },
      );
    });
  await popup.waitForSelector('.design-editor-app', { timeout: 30_000 });
  await popup.getByRole('button', { name: '도구 세션 종료', exact: true }).waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await popup.screenshot({ path: screenshotPath, fullPage: true });

  const popupUrl = new URL(popup.url());
  const sessionBindingStoredInTab = await popup.evaluate(() =>
    /^[A-Za-z0-9_-]{20,64}$/u.test(
      sessionStorage.getItem('collab.design-editor.tool-session-binding') ?? '',
    ),
  );
  const publicMaterial = JSON.stringify({
    grantRequest: capturedGrantRequest,
    grantResponse: capturedGrantResponse,
    popupUrl: popup.url(),
  });
  const result = {
    schemaVersion: 'tools-design-editor-react-authenticated-launch-smoke/v1',
    reactOrigin: new URL(reactUrl).origin,
    toolOrigin,
    authenticatedProviderId: codexConnection.providerId,
    authenticatedModelId: codexConnection.selectedModel,
    accountCatalogRevisionPinned:
      capturedGrantRequest?.textPolicy?.modelCatalogRevision ===
      codexConnection.modelCatalogRevision,
    opaqueConnectionRefPinned:
      capturedGrantRequest?.textPolicy?.connectionRef === codexConnection.connectionRef,
    textCapabilityReused: capturedGrantRequest?.textPolicy?.providerId === 'codex',
    dedicatedToolOrigin:
      new URL(capturedGrantResponse?.toolUrl).origin === toolOrigin &&
      new URL(capturedGrantResponse?.provisionEndpoint).origin === toolOrigin &&
      toolOrigin !== new URL(reactUrl).origin,
    sessionBindingScrubbedFromAddressBar: !popupUrl.searchParams.has('toolSessionBinding'),
    sessionBindingStoredInTab,
    launcherOriginPinned: popupUrl.searchParams.get('launcherOrigin') === new URL(reactUrl).origin,
    toolSettingsForwarded: popupUrl.searchParams.has('toolSettings'),
    provisioningTokenAbsentFromUrl: !popup.url().includes('provisioningToken'),
    credentialAbsentFromPublicMaterial:
      !/(?:api[_-]?key|authorization|bearer|secret)["'=:%]/iu.test(publicMaterial),
    authenticatedToolSessionVisible: true,
    unexpectedConsoleErrorCount: consoleErrors.filter(
      message =>
        !message.includes('favicon') &&
        !message.includes('ERR_CONNECTION_REFUSED') &&
        !message.includes('Failed to load resource'),
    ).length,
  };

  for (const [key, value] of Object.entries(result)) {
    if (typeof value === 'boolean')
      assert(value, `React authenticated launch assertion failed: ${key}`);
  }
  assert(
    result.unexpectedConsoleErrorCount === 0,
    `Unexpected console errors: ${consoleErrors.join('\n')}`,
  );
  await writeFile(reportPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ reportPath, result }, null, 2));
} finally {
  await browser.close();
}

function fixtureResponse(pathname, method) {
  if (pathname === '/auth/session') {
    return {
      authenticated: true,
      user: { userId, displayName: 'Local Design', activeTeamIds: ['team-local'] },
    };
  }
  if (pathname === '/team/personal-settings') {
    return {
      userId,
      activeTeamId: 'team-local',
      activeProjectId: 'project-local',
      assignedWorkAreaIds: [],
      slotPluginMap: {},
    };
  }
  if (pathname === '/team/navigation') {
    return {
      activeTeamId: 'team-local',
      teams: [
        {
          id: 'team-local',
          name: 'Local Team',
          short: 'LT',
          accent: '#5BA85A',
          language: 'ko',
          role: 'owner',
        },
      ],
      members: [
        {
          userId,
          displayName: 'Local Design',
          initials: 'LD',
          color: '#5BA85A',
          presence: 'online',
        },
      ],
    };
  }
  if (pathname === '/workspace/project-snapshot') return workspaceSnapshot();
  if (pathname === '/workspace/revision') return { revision: 'react-launch-smoke/v1' };
  if (pathname === '/team/agent-settings') {
    return {
      defaultModel: codexConnection.selectedModel,
      modelProviders: [],
      entries: [],
      declarations: [],
    };
  }
  if (pathname === '/team/personal-agent-settings') return personalAgentSettings;
  if (method === 'GET' && pathname.endsWith('.rsc')) return {};
  return undefined;
}

function workspaceSnapshot() {
  return {
    revision: 'react-launch-smoke/v1',
    source: 'obsidian',
    syncedAt: new Date().toISOString(),
    documents: [],
    missions: [],
    users: [{ userId, displayName: 'Local Design' }],
    teams: [
      {
        teamId: 'team-local',
        name: 'Local Team',
        short: 'LT',
        accent: '#5BA85A',
        language: 'ko',
        status: 'active',
      },
    ],
    memberships: [{ teamId: 'team-local', userId, role: 'owner' }],
    projects: [
      {
        projectId: 'project-local',
        teamId: 'team-local',
        name: 'Local Project',
        status: 'active',
        activeWorkAreaIds: [],
      },
    ],
    workAreas: [],
    personalContext: {
      userId,
      activeTeamId: 'team-local',
      activeProjectId: 'project-local',
      assignedWorkAreaIds: [],
      slotPluginMap: {},
    },
  };
}

async function fetchJson(url, init) {
  const response = await fetch(url, init);
  const payload = await response.json();
  if (!response.ok) throw new Error(`Request failed with HTTP ${response.status}: ${url}`);
  return payload;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
