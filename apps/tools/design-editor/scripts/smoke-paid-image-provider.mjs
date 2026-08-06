import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  evaluatePaidImagePreflight,
  publicPreflightReport,
} from './preflight-paid-image-provider.mjs';

export const PAID_IMAGE_E2E_SCHEMA_VERSION = 'tools-design-editor-paid-image-e2e/v1';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');

export function evaluatePaidImageEvidence({ operationArtifact, conceptSetArtifact, asset }) {
  const operations = Array.isArray(operationArtifact?.operations)
    ? operationArtifact.operations
    : [];
  const operation = operations.at(-1);
  const sets = Array.isArray(conceptSetArtifact?.sets) ? conceptSetArtifact.sets : [];
  const conceptSet = sets.at(-1);
  const imageConcepts = Array.isArray(conceptSet?.imageConcepts) ? conceptSet.imageConcepts : [];
  const successfulAttempts = Array.isArray(operation?.providerAttempts)
    ? operation.providerAttempts.filter(attempt => attempt?.outcome === 'succeeded')
    : [];
  const providerDispatchCount = operation?.generationMetrics?.providerCandidateDispatchCount ?? 0;
  const governance = operation?.governance;
  const checks = {
    operationTerminalSuccess: ['completed', 'partial'].includes(operation?.state),
    providerDispatched: Number.isSafeInteger(providerDispatchCount) && providerDispatchCount > 0,
    providerAttemptSucceeded: successfulAttempts.length > 0,
    providerAndModelPinned:
      isNonEmptyString(operation?.providerId) && isNonEmptyString(operation?.modelId),
    governanceSettled: governance?.status === 'settled',
    settlementMatchesObservedUnits:
      Number.isSafeInteger(governance?.consumedUnits) &&
      Number.isSafeInteger(governance?.unitCostMinor) &&
      Number.isSafeInteger(governance?.settledMinorUnits) &&
      governance.settledMinorUnits === governance.consumedUnits * governance.unitCostMinor,
    settlementWithinAuthorization:
      Number.isSafeInteger(governance?.settledMinorUnits) &&
      Number.isSafeInteger(governance?.authorizedMinorUnits) &&
      governance.settledMinorUnits <= governance.authorizedMinorUnits,
    providerConceptMaterialized:
      imageConcepts.length > 0 &&
      imageConcepts.some(
        concept =>
          concept?.origin?.kind === 'provider' &&
          isNonEmptyString(concept?.artifactRef) &&
          /^sha256:[a-f0-9]{64}$/u.test(concept?.contentHash ?? ''),
      ),
    galleryAssetResolved: asset?.srcPath === '/api/design-assets',
    galleryAssetDecoded:
      asset?.complete === true && Number.isFinite(asset?.naturalWidth) && asset.naturalWidth > 0,
    galleryAssetNonPlaceholder:
      isNonEmptyString(asset?.src) &&
      !asset.src.startsWith('data:') &&
      !asset.src.startsWith('blob:') &&
      !/placeholder|fixture/iu.test(asset.src),
    sourceApplyDisabled:
      operationArtifact?.sourceApplyAllowed === false &&
      imageConcepts.length > 0 &&
      imageConcepts.every(concept => concept?.sourceApplyAllowed === false),
  };
  const passed = Object.values(checks).every(Boolean);

  return {
    status: passed ? 'pass' : 'fail',
    checks,
    evidence: {
      operationState: safeOptionalString(operation?.state),
      providerId: safeOptionalString(operation?.providerId),
      modelId: safeOptionalString(operation?.modelId),
      providerCandidateDispatchCount: providerDispatchCount,
      successfulProviderAttemptCount: successfulAttempts.length,
      materializedImageConceptCount: imageConcepts.length,
      governance: governance
        ? {
            status: safeOptionalString(governance.status),
            unitCostMinor: safeInteger(governance.unitCostMinor),
            unitLimit: safeInteger(governance.unitLimit),
            consumedUnits: safeInteger(governance.consumedUnits),
            authorizedMinorUnits: safeInteger(governance.authorizedMinorUnits),
            settledMinorUnits: safeInteger(governance.settledMinorUnits),
          }
        : undefined,
      asset: {
        srcPath: safeOptionalString(asset?.srcPath),
        naturalWidth: safeInteger(asset?.naturalWidth),
        naturalHeight: safeInteger(asset?.naturalHeight),
        complete: asset?.complete === true,
      },
    },
  };
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  const runId = requiredText(
    args['run-id'] ?? `paid-image-e2e-${new Date().toISOString().slice(0, 10)}`,
    'run-id',
  );
  const adminApi = normalizeHttpOrigin(args['admin-api'] ?? 'http://127.0.0.1:3103');
  const reactUrl = normalizeHttpOrigin(args['react-url'] ?? 'http://127.0.0.1:5273');
  const toolOrigin = normalizeHttpOrigin(args['tool-origin'] ?? 'http://127.0.0.1:5280');
  const userId = requiredText(args['user-id'] ?? 'local.design', 'user-id');
  const observerUrl = normalizeHttpOrigin(args['observer-url'] ?? 'http://127.0.0.1:5176');
  const policy = {
    modelId: requiredText(args.model ?? 'gpt-image-2', 'model'),
    generatorUnitCostMinor: positiveInteger(args['generator-unit-cost-minor'] ?? '15'),
    generatorQuota: positiveInteger(args['generator-quota'] ?? '12'),
    maxCostMinor: positiveInteger(args['max-cost-minor'] ?? '180'),
    timeoutMs: positiveInteger(args['timeout-ms'] ?? '180000'),
    criticEnabled: false,
    quoteRevision: requiredText(
      args['quote-revision'] ?? 'openai-2026-08-05-gpt-image-2-medium-landscape-retry3',
      'quote-revision',
    ),
  };
  const prompt = requiredText(
    args.prompt ??
      '현재 상관관계 데이터와 레이블을 유지하면서 분포와 이상치를 더 명확하게 비교할 수 있는 이미지 시안을 만들어줘.',
    'prompt',
  );
  const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
  const reportPath = path.join(runDir, 'paid-image-provider-e2e.json');
  const screenshotPath = path.join(runDir, 'paid-image-provider-e2e.png');
  await mkdir(runDir, { recursive: true });

  const personalAgentSettings = await fetchJson(
    `${adminApi}/team/personal-agent-settings?userId=${encodeURIComponent(userId)}`,
    { headers: { cookie: `collab_user_id=${encodeURIComponent(userId)}` } },
  );
  const preflight = publicPreflightReport({
    adminOrigin: new URL(adminApi).origin,
    userId,
    connections: personalAgentSettings.modelAuth,
    policy,
    generatedAt: new Date().toISOString(),
  });
  if (preflight.status !== 'ready') {
    const report = {
      schemaVersion: PAID_IMAGE_E2E_SCHEMA_VERSION,
      generatedAt: new Date().toISOString(),
      runId,
      status: 'needs-configuration',
      browserLaunched: false,
      providerCallCount: 0,
      preflight: {
        status: preflight.status,
        checks: preflight.checks,
        proposedPolicy: preflight.proposedPolicy,
        nextActions: preflight.nextActions,
      },
      secretMaterialIncluded: false,
    };
    await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(
      JSON.stringify(
        {
          reportPath: path.relative(repoRoot, reportPath),
          status: report.status,
          browserLaunched: false,
          providerCallCount: 0,
        },
        null,
        2,
      ),
    );
    if (args['allow-needs-configuration'] !== 'true') process.exitCode = 2;
    return;
  }

  const { chromium } = await import('playwright');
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
      const fixture = fixtureResponse({
        pathname: url.pathname,
        method: request.method(),
        personalAgentSettings,
        userId,
      });
      if (fixture) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(fixture),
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
    await openToolsSettings(page);
    const card = page.locator('article.stm-tool-card').filter({ hasText: 'tools/design-editor' });
    const install = card.getByRole('button', { name: '도구 설치', exact: true });
    if (await install.isVisible().catch(() => false)) await install.click();
    await patchInstalledToolLaunchSettings(page, { runId, observerUrl });
    await page.reload({ waitUntil: 'networkidle' });
    await openToolsSettings(page);
    const installedCard = page
      .locator('article.stm-tool-card')
      .filter({ hasText: 'tools/design-editor' });
    await configureImagePolicyInReact(installedCard, policy);

    const popupPromise = page.waitForEvent('popup');
    await installedCard.getByRole('button', { name: '도구 열기', exact: true }).click();
    const popup = await popupPromise;
    await popup.waitForURL(url => url.origin === toolOrigin, { timeout: 30_000 });
    await popup.waitForSelector('.design-editor-app', { timeout: 30_000 });
    await popup.waitForFunction(
      () => !new URL(window.location.href).searchParams.has('toolSessionBinding'),
      null,
      { timeout: 15_000 },
    );
    const scrubbedPopupUrl = new URL(popup.url());
    assert(
      capturedGrantRequest?.imagePolicy?.generator?.modelId === policy.modelId,
      'React launch request did not contain the selected image model.',
    );
    assert(
      capturedGrantRequest?.imagePolicy?.generator?.quotaUnits === policy.generatorQuota,
      'React launch request did not contain generator quota 12.',
    );
    assert(
      capturedGrantRequest?.imagePolicy?.maxCostMinor === policy.maxCostMinor,
      'React launch request did not contain the selected max cost.',
    );
    assert(
      capturedGrantRequest?.imagePolicy?.critic?.enabled === false,
      'The first paid smoke unexpectedly enabled the critic.',
    );

    await selectCorrelationTarget(popup);
    const composer = popup.getByLabel('디자인 메시지', { exact: true });
    await composer.fill(prompt);
    await popup.getByRole('button', { name: '시안 만들기', exact: true }).click();
    const referenceImage = popup.locator('.design-concept-card[data-kind="reference"] img').first();
    await referenceImage.waitFor({ state: 'visible', timeout: policy.timeoutMs + 120_000 });
    await popup.waitForFunction(
      () => {
        const image = document.querySelector('.design-concept-card[data-kind="reference"] img');
        return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
      },
      null,
      { timeout: 60_000 },
    );
    const asset = await referenceImage.evaluate(image => {
      const src = image.getAttribute('src') ?? '';
      const url = new URL(src, window.location.href);
      return {
        src,
        srcPath: url.pathname,
        complete: image.complete,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight,
      };
    });
    await popup.screenshot({ path: screenshotPath, fullPage: true });

    const operationArtifact = await readJson(path.join(runDir, 'image-generation-operations.json'));
    const conceptSetArtifact = await readJson(path.join(runDir, 'design-concept-sets.json'));
    const evaluated = evaluatePaidImageEvidence({ operationArtifact, conceptSetArtifact, asset });
    const report = {
      schemaVersion: PAID_IMAGE_E2E_SCHEMA_VERSION,
      generatedAt: new Date().toISOString(),
      runId,
      status: evaluated.status,
      browserLaunched: true,
      providerCallCount: evaluated.evidence.providerCandidateDispatchCount,
      launch: {
        reactOrigin: new URL(reactUrl).origin,
        toolOrigin: new URL(toolOrigin).origin,
        dedicatedToolOrigin: new URL(reactUrl).origin !== new URL(toolOrigin).origin,
        imagePolicyPinned: true,
        sessionBindingScrubbedFromAddressBar:
          !scrubbedPopupUrl.searchParams.has('toolSessionBinding'),
        toolSettingsForwarded: scrubbedPopupUrl.searchParams.has('toolSettings'),
        provisioningTokenAbsentFromUrl: !scrubbedPopupUrl.toString().includes('provisioningToken'),
      },
      ...evaluated,
      unexpectedConsoleErrorCount: consoleErrors.filter(
        message =>
          !message.includes('favicon') &&
          !message.includes('ERR_CONNECTION_REFUSED') &&
          !message.includes('Failed to load resource'),
      ).length,
      screenshotPath: path.relative(repoRoot, screenshotPath),
      secretMaterialIncluded: false,
    };
    assert(report.status === 'pass', 'Paid image evidence did not satisfy every E2E check.');
    for (const [check, passed] of Object.entries(report.launch)) {
      if (typeof passed === 'boolean') {
        assert(passed, `Paid image launch assertion failed: ${check}`);
      }
    }
    assert(report.unexpectedConsoleErrorCount === 0, 'Paid image smoke emitted console errors.');
    await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.log(
      JSON.stringify(
        { reportPath: path.relative(repoRoot, reportPath), status: report.status },
        null,
        2,
      ),
    );
  } finally {
    await browser.close();
  }
}

async function openToolsSettings(page) {
  await page.getByTitle('설정 열기').click();
  await page.locator('nav[aria-label="설정 카테고리"]').waitFor({
    state: 'visible',
    timeout: 15_000,
  });
  await page.getByRole('button', { name: '도구', exact: true }).click();
}

async function patchInstalledToolLaunchSettings(page, { runId, observerUrl }) {
  await page.evaluate(
    ({ nextRunId, nextObserverUrl, nextWorkspaceRoot }) => {
      const key = 'collab:preset:tool-settings';
      const stored = JSON.parse(window.localStorage.getItem(key) ?? '{"settings":{}}');
      const snapshot = stored.settings?.['design-editor--agent-runtime-observer'];
      if (!snapshot) throw new Error('Installed Design Editor settings were not persisted.');
      const now = new Date().toISOString();
      snapshot.updatedAt = now;
      snapshot.launch = {
        ...snapshot.launch,
        runId: nextRunId,
        workspaceRoot: nextWorkspaceRoot,
        previewUrl: nextObserverUrl,
        diagnostics: true,
      };
      stored.settings['design-editor--agent-runtime-observer'] = snapshot;
      window.localStorage.setItem(key, JSON.stringify(stored));
    },
    { nextRunId: runId, nextObserverUrl: observerUrl, nextWorkspaceRoot: repoRoot },
  );
}

async function configureImagePolicyInReact(card, policy) {
  const summary = card.getByText('AI 이미지 실행 설정', { exact: true });
  await summary.click();
  await card.getByLabel('인증 연결', { exact: true }).waitFor({ state: 'visible' });
  await card.getByLabel('이미지 모델', { exact: true }).selectOption(policy.modelId);
  await card
    .getByLabel('후보 1개 예상 비용(USD minor unit)', { exact: true })
    .fill(String(policy.generatorUnitCostMinor));
  await card.getByLabel('견적 revision', { exact: true }).fill(policy.quoteRevision);
  await card
    .getByLabel('세션 최대 비용(USD minor unit)', { exact: true })
    .fill(String(policy.maxCostMinor));
  const critic = card.getByLabel('생성 이미지 Vision critic 사용', { exact: true });
  if (await critic.isChecked()) await critic.uncheck();
  await card.getByRole('button', { name: '이미지 실행 설정 저장', exact: true }).click();
  await card.locator('[data-runtime-readiness="ready"]').waitFor({
    state: 'visible',
    timeout: 10_000,
  });
}

async function selectCorrelationTarget(popup) {
  await popup.waitForSelector('.preview-frame-shell iframe', { timeout: 30_000 });
  await popup.getByRole('button', { name: /Select elements|요소 선택/ }).click();
  const frame = popup.frameLocator('.preview-frame-shell iframe');
  const target = frame.locator("[data-component='runtime-static-correlation']");
  await target.waitFor({ state: 'visible', timeout: 30_000 });
  await target.evaluate(element => {
    element.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        composed: true,
        button: 0,
        view: window,
      }),
    );
  });
  await popup.waitForFunction(
    () =>
      /런타임.*정적 상관|runtime.*static correlation/iu.test(
        document.querySelector('.design-conversation-panel__target')?.textContent ?? '',
      ),
    null,
    { timeout: 15_000 },
  );
}

function fixtureResponse({ pathname, method, personalAgentSettings, userId }) {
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
  if (pathname === '/workspace/project-snapshot') return workspaceSnapshot(userId);
  if (pathname === '/workspace/revision') return { revision: 'paid-image-e2e/v1' };
  if (pathname === '/team/agent-settings') {
    const codex = personalAgentSettings.modelAuth?.find(entry => entry.providerId === 'codex');
    return {
      defaultModel: codex?.selectedModel ?? '',
      modelProviders: [],
      entries: [],
      declarations: [],
    };
  }
  if (pathname === '/team/personal-agent-settings') return personalAgentSettings;
  if (method === 'GET' && pathname.endsWith('.rsc')) return {};
  return undefined;
}

function workspaceSnapshot(userId) {
  return {
    revision: 'paid-image-e2e/v1',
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

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function fetchJson(url, init) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  const payload = await response.json().catch(() => undefined);
  if (!response.ok) throw new Error(`Request failed with HTTP ${response.status}: ${url}`);
  return payload;
}

function parseArguments(values) {
  return Object.fromEntries(
    values.map(value => {
      if (!value.startsWith('--')) throw new Error(`Unsupported positional argument: ${value}`);
      const separator = value.indexOf('=');
      if (separator < 0) return [value.slice(2), 'true'];
      return [value.slice(2, separator), value.slice(separator + 1)];
    }),
  );
}

function normalizeHttpOrigin(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL must use HTTP(S).');
  url.pathname = '';
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/$/u, '');
}

function positiveInteger(value) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`Expected a positive integer: ${value}`);
  }
  return parsed;
}

function requiredText(value, label) {
  if (!isNonEmptyString(value)) throw new Error(`${label} must be a non-empty string.`);
  return value.trim();
}

function safeOptionalString(value) {
  return isNonEmptyString(value) ? value.trim() : undefined;
}

function safeInteger(value) {
  return Number.isSafeInteger(value) ? value : undefined;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
