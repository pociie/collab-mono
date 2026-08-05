import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--') && !arg.startsWith('http')) ||
  '2026-07-09-module-priority-preview-scaffold';
const reportRunId =
  args
    .find(arg => arg.startsWith('--report-run-id='))
    ?.slice('--report-run-id='.length)
    .trim() || runId;
const rawUrl =
  args.find(arg => arg.startsWith('http')) ||
  process.env.DESIGN_EDITOR_TOOL_URL ||
  'http://127.0.0.1:5180/';
const url = withSearchParam(withSearchParam(rawUrl, 'diagnostics', '1'), 'runId', runId);
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', reportRunId);
const artifactRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const reportPath = path.join(runDir, 'tools-design-editor-edit-mode-smoke.json');
const screenshotPath = path.join(runDir, 'tools-design-editor-edit-mode-smoke.png');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function withSearchParam(value, key, nextValue) {
  const parsed = new URL(value);
  parsed.searchParams.set(key, nextValue);
  return parsed.toString();
}

async function waitForLocatorPredicate(locator, predicate, message, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  let lastValue;

  while (Date.now() < deadline) {
    lastValue = await locator
      .evaluate(predicate)
      .catch(error => `evaluate failed: ${error.message}`);
    if (lastValue === true) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  throw new Error(`${message} Last value: ${String(lastValue)}`);
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function provisionAuthenticatedToolUrl(page, requestedUrl) {
  const adminApi = process.env.COLLAB_DESIGN_EDITOR_SMOKE_ADMIN_API?.trim();
  if (!adminApi) return requestedUrl;
  const webOrigin =
    process.env.COLLAB_DESIGN_EDITOR_SMOKE_WEB_ORIGIN?.trim() || 'http://127.0.0.1:5273';
  const userId = process.env.COLLAB_DESIGN_EDITOR_SMOKE_USER_ID?.trim() || 'local.design';
  const grantResponse = await fetch(`${adminApi.replace(/\/$/u, '')}/team/tool-launch-sessions`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: webOrigin,
      cookie: `collab_user_id=${encodeURIComponent(userId)}`,
    },
    body: JSON.stringify({
      toolId: 'design-editor',
      surfaceId: 'edit-mode-smoke',
      scope: { appId: 'agent-runtime-observer' },
      settingsRevision: 'edit-mode-smoke/v1',
      idempotencyKey: `${runId}-${Date.now()}`,
    }),
  });
  const grant = await grantResponse.json();
  if (!grantResponse.ok || typeof grant.provisionEndpoint !== 'string') {
    throw new Error(`Design Editor smoke launch grant failed with HTTP ${grantResponse.status}.`);
  }
  if (new URL(grant.toolUrl).origin !== new URL(requestedUrl).origin) {
    throw new Error('Design Editor smoke launch grant targeted a different tool origin.');
  }
  const provisionResponse = await page.request.post(grant.provisionEndpoint, {
    headers: { origin: webOrigin },
    data: { provisioningToken: grant.provisioningToken },
  });
  const provisioned = await provisionResponse.json();
  const binding = provisioned?.session?.binding;
  if (!provisionResponse.ok() || typeof binding !== 'string' || !binding.trim()) {
    throw new Error(
      `Design Editor smoke session provision failed with HTTP ${provisionResponse.status()}.`,
    );
  }
  const authenticatedUrl = new URL(grant.toolUrl);
  const requested = new URL(requestedUrl);
  for (const [key, value] of requested.searchParams) authenticatedUrl.searchParams.set(key, value);
  authenticatedUrl.searchParams.set('toolSessionBinding', binding);
  return authenticatedUrl.toString();
}

async function exportEditSourceArtifacts(page) {
  const diagnosticsDrawer = page.locator('details.diagnostics-drawer').first();
  const isOpen = await diagnosticsDrawer.evaluate(element => element.open).catch(() => false);
  if (!isOpen) {
    await diagnosticsDrawer.locator(':scope > summary').click();
  }

  await page.getByRole('button', { name: '후보 내보내기' }).click();
  await page.waitForFunction(
    () => /소스 후보 \d+개를 내보냈습니다/.test(document.body.textContent || ''),
    null,
    { timeout: 10000 },
  );
  await page.getByRole('button', { name: '소스 계획 초안 내보내기' }).click();
  await page.waitForFunction(
    () => /소스 계획 초안을 내보냈습니다/.test(document.body.textContent || ''),
    null,
    { timeout: 10000 },
  );
  await page.getByRole('button', { name: '작업 패킷 초안 내보내기' }).click();
  await page.waitForFunction(
    () => /작업 패킷 초안을 내보냈습니다/.test(document.body.textContent || ''),
    null,
    { timeout: 10000 },
  );
}

await mkdir(runDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  const authenticatedUrl = await provisionAuthenticatedToolUrl(page, url);
  await page.goto(authenticatedUrl, { waitUntil: 'networkidle' });
  await page.waitForSelector('.design-editor-app', { timeout: 15000 });
  await page.waitForSelector('.preview-frame-shell iframe', { timeout: 15000 });
  await page.waitForFunction(
    () =>
      /Loaded \d+ editable nodes|편집 가능한 노드 \d+개를 불러왔습니다|편집 가능 노드 \d+개/.test(
        document.body.textContent || '',
      ),
    null,
    { timeout: 25000 },
  );

  const observerFrame = page.frameLocator('.preview-frame-shell iframe');
  await observerFrame
    .locator("[data-component='runtime-risk-overview']")
    .waitFor({ timeout: 15000 });
  await page.getByRole('button', { name: /Select elements|요소 선택/ }).click();
  await observerFrame.locator("[data-component='runtime-risk-overview']").evaluate(element => {
    element.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window }),
    );
  });
  await page.waitForSelector('.preview-selection-overlay', { timeout: 10000 });

  await page.getByRole('button', { name: /요소 편집|Edit elements/ }).click();
  await page.waitForSelector('.preview-edit-overlay', { timeout: 10000 });
  await page.waitForSelector('.preview-edit-event-shield', { timeout: 10000 });
  const editModeActive = await page
    .getByRole('button', { name: /요소 편집|Edit elements/ })
    .evaluate(button => button.getAttribute('aria-pressed') === 'true');
  const editEventShieldVisible = await page
    .locator('.preview-edit-event-shield')
    .evaluate(element => {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.pointerEvents === 'auto';
    });
  await page.evaluate(() => {
    window.postMessage(
      {
        channel: 'collab.display-system',
        version: 1,
        type: 'display.preferences.changed',
        preferences: {
          theme: 'light',
          colorTheme: 'rose',
          fontFamily: 'suit',
          fontScale: 'comfortable',
          sidebarCollapsed: false,
        },
      },
      window.location.origin,
    );
  });
  await page.waitForFunction(
    () =>
      document.documentElement.dataset.theme === 'light' &&
      document.documentElement.dataset.colorTheme === 'rose' &&
      document.documentElement.dataset.fontFamily === 'suit' &&
      document.documentElement.dataset.fontScale === 'comfortable',
    null,
    { timeout: 10000 },
  );
  await observerFrame
    .locator(
      'html[data-theme="light"][data-color-theme="rose"][data-font-family="suit"][data-font-scale="comfortable"]',
    )
    .waitFor({ timeout: 10000 });
  const displayPreferencesSyncedAfterEditMode =
    (await page.evaluate(
      () =>
        document.documentElement.dataset.theme === 'light' &&
        document.documentElement.dataset.colorTheme === 'rose' &&
        document.documentElement.dataset.fontFamily === 'suit' &&
        document.documentElement.dataset.fontScale === 'comfortable',
    )) &&
    (await observerFrame
      .locator('html')
      .evaluate(
        frameRoot =>
          frameRoot.dataset.theme === 'light' &&
          frameRoot.dataset.colorTheme === 'rose' &&
          frameRoot.dataset.fontFamily === 'suit' &&
          frameRoot.dataset.fontScale === 'comfortable',
      ));

  const overlayBox = await page.locator('.preview-edit-overlay').boundingBox();
  assert(overlayBox, 'Edit overlay box did not render.');
  await page.mouse.move(overlayBox.x + overlayBox.width / 2, overlayBox.y + overlayBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    overlayBox.x + overlayBox.width / 2 + 36,
    overlayBox.y + overlayBox.height / 2 + 18,
    { steps: 5 },
  );
  await page.mouse.up();
  await page.waitForFunction(
    () =>
      /요소 편집 미리보기 적용됨|위치 이동|strategy:|layout-edit/.test(
        document.body.textContent || '',
      ),
    null,
    { timeout: 10000 },
  );
  const dragMoveApplied = await observerFrame
    .locator("[data-component='runtime-risk-overview']")
    .evaluate(element => window.getComputedStyle(element).transform !== 'none');

  const resizeHandle = page.locator('.preview-edit-resize-handle-corner');
  let resizeApplied = false;
  for (let attempt = 0; attempt < 3 && !resizeApplied; attempt += 1) {
    const resizeBox = await resizeHandle.boundingBox();
    assert(resizeBox, 'Edit resize handle did not render.');
    await page.mouse.move(resizeBox.x + resizeBox.width / 2, resizeBox.y + resizeBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      resizeBox.x + resizeBox.width / 2 + 30 + attempt * 10,
      resizeBox.y + resizeBox.height / 2 + 20 + attempt * 10,
      { steps: 8 },
    );
    await page.mouse.up();
    await page.waitForTimeout(250);
    resizeApplied = await observerFrame
      .locator("[data-component='runtime-risk-overview']")
      .evaluate(element => {
        const inlineStyle = element.getAttribute('style') || '';
        return inlineStyle.includes('width') || inlineStyle.includes('height');
      });
  }
  if (!resizeApplied) {
    await resizeHandle.evaluate(element => {
      const rect = element.getBoundingClientRect();
      const clientX = rect.left + rect.width / 2;
      const clientY = rect.top + rect.height / 2;
      element.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          pointerId: 1,
          pointerType: 'mouse',
        }),
      );
      window.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          clientX: clientX + 48,
          clientY: clientY + 36,
          pointerId: 1,
          pointerType: 'mouse',
        }),
      );
      window.dispatchEvent(
        new PointerEvent('pointerup', {
          bubbles: true,
          clientX: clientX + 48,
          clientY: clientY + 36,
          pointerId: 1,
          pointerType: 'mouse',
        }),
      );
    });
    await waitForLocatorPredicate(
      observerFrame.locator("[data-component='runtime-risk-overview']"),
      element => {
        const inlineStyle = element.getAttribute('style') || '';
        return inlineStyle.includes('width') || inlineStyle.includes('height');
      },
      'Edit resize operation did not reach the preview iframe.',
    );
    resizeApplied = true;
  }

  const removedReplacementControlsHidden = await page
    .locator('.preview-edit-toolbar')
    .evaluate(element => !/문구|아이콘|컴포넌트/.test(element.textContent || ''));

  await observerFrame.locator("[data-component='runtime-risk-overview']").evaluate(element => {
    const image = document.createElement('img');
    image.setAttribute('data-design-preview-instance', 'smoke-edit-image');
    image.alt = 'Ephemeral edit mode image target';
    image.src =
      'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%2280%22%3E%3Crect width=%22120%22 height=%2280%22 fill=%22%235BA85A%22/%3E%3C/svg%3E';
    image.style.width = '120px';
    image.style.height = '80px';
    element.append(image);
    image.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window }),
    );
  });
  const smokeImage = observerFrame.locator("img[data-design-preview-instance='smoke-edit-image']");
  await page
    .locator('.preview-edit-toolbar button')
    .filter({ hasText: /^이미지$/ })
    .waitFor({ state: 'visible' });
  await page.waitForFunction(
    () => {
      const button = [...document.querySelectorAll('.preview-edit-toolbar button')].find(item =>
        /^이미지$/.test(item.textContent || ''),
      );
      return button instanceof HTMLButtonElement && !button.disabled;
    },
    null,
    { timeout: 10_000 },
  );
  await page
    .locator('.preview-edit-toolbar button')
    .filter({ hasText: /^이미지$/ })
    .click();
  await page
    .locator('.preview-edit-replace-popover input')
    .fill('https://example.com/edit-mode-preview.png');
  await page.locator('.preview-edit-replace-popover button[type="submit"]').click();
  await page.waitForFunction(
    () => /이미지 대체|asset-replace|Asset replacement/.test(document.body.textContent || ''),
    null,
    { timeout: 10000 },
  );
  const imageReplaceApplied = await smokeImage.evaluate(
    element => element.getAttribute('src') === 'https://example.com/edit-mode-preview.png',
  );

  await observerFrame.locator("[data-component='runtime-risk-overview']").evaluate(element => {
    element.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window }),
    );
  });
  await page.waitForFunction(
    () => {
      const button = [...document.querySelectorAll('.preview-edit-toolbar button')].find(item =>
        /^이미지$/.test(item.textContent || ''),
      );
      return button instanceof HTMLButtonElement && button.disabled;
    },
    null,
    { timeout: 10_000 },
  );

  const secondOverlayBox = await page.locator('.preview-edit-overlay').boundingBox();
  assert(secondOverlayBox, 'Edit overlay box did not render before the second drag.');
  await page.mouse.move(
    secondOverlayBox.x + secondOverlayBox.width / 2,
    secondOverlayBox.y + secondOverlayBox.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    secondOverlayBox.x + secondOverlayBox.width / 2 + 12,
    secondOverlayBox.y + secondOverlayBox.height / 2 + 6,
    { steps: 3 },
  );
  await page.mouse.up();
  await waitForLocatorPredicate(
    observerFrame.locator("[data-component='runtime-risk-overview']"),
    element => window.getComputedStyle(element).transform !== 'none',
    'Second edit move operation did not reach the preview iframe.',
  );
  await page.waitForSelector('.edit-history-panel', { timeout: 10000 });
  const editHistoryRendered = await page
    .locator('.edit-history-panel')
    .evaluate(element => /위치 이동|크기 조절|이미지 대체/.test(element.textContent || ''));
  const editHistoryMovedToLeftPanel = await page
    .locator('.left-rail .edit-history-panel')
    .evaluate(element => /편집 이력/.test(element.textContent || ''));
  const consecutiveMoveMergedInHistory = await page
    .locator('.edit-history-panel')
    .evaluate(element => (element.textContent?.match(/위치 이동/g) ?? []).length === 1);

  await page
    .locator('.preview-edit-toolbar button')
    .filter({ hasText: /삭제 제안/ })
    .click();
  await page.waitForFunction(
    () =>
      /요소 편집 미리보기 적용됨 · .*삭제 제안/.test(
        document.querySelector('.preview-frame-status')?.textContent || '',
      ),
    null,
    { timeout: 10000 },
  );
  const deleteProposalApplied = await observerFrame
    .locator("[data-component='runtime-risk-overview']")
    .evaluate(element => element.getAttribute('data-design-structural-proposal') === 'delete');

  await exportEditSourceArtifacts(page);
  const exportedSourceCandidates = await readJson(
    path.join(artifactRunDir, 'source-candidates.json'),
  );
  const exportedSourceCandidatePlan = await readJson(
    path.join(artifactRunDir, 'source-candidate-plan.json'),
  );
  const exportedSourceCandidateWorkPackets = await readJson(
    path.join(artifactRunDir, 'source-candidate-work-packets.json'),
  );
  const exportedSourceArtifactsPreserveEditIntent =
    ['layout-edit', 'asset-replace'].every(sourceAdapter =>
      exportedSourceCandidates.candidates.some(
        candidate => candidate.sourceAdapter === sourceAdapter,
      ),
    ) &&
    exportedSourceCandidates.candidates.some(
      candidate => candidate.editStrategy === 'structural-delete-proposal',
    ) &&
    exportedSourceCandidatePlan.operations.some(
      operation =>
        operation.sourceAdapter === 'layout-edit' &&
        operation.editPatchIntent?.family === 'css-layout',
    ) &&
    exportedSourceCandidates.candidates.filter(
      candidate => candidate.id === 'candidate-edit-move-runtime-risk-overview',
    ).length === 1 &&
    exportedSourceCandidatePlan.operations.some(
      operation =>
        operation.sourceAdapter === 'asset-replace' &&
        operation.editPatchIntent?.family === 'jsx-asset',
    ) &&
    exportedSourceCandidatePlan.operations.some(
      operation =>
        operation.editStrategy === 'structural-delete-proposal' &&
        operation.editPatchIntent?.family === 'jsx-structure',
    ) &&
    exportedSourceCandidates.sourceApplyAllowed === false &&
    exportedSourceCandidatePlan.sourceApplyAllowed === false &&
    exportedSourceCandidateWorkPackets.sourceApplyAllowed === false &&
    exportedSourceCandidateWorkPackets.packets.every(
      packet => packet.sourceApplyAllowed === false,
    ) &&
    exportedSourceCandidateWorkPackets.packets.some(
      packet =>
        packet.sourceAdapter === 'layout-edit' && packet.status === 'blocked-source-mapping',
    ) &&
    exportedSourceCandidateWorkPackets.packets.some(
      packet =>
        packet.sourceAdapter === 'asset-replace' && packet.status === 'blocked-source-mapping',
    );

  await page
    .locator('.edit-history-card')
    .filter({ hasText: /이미지 대체/ })
    .getByRole('button', { name: '되돌리기' })
    .click();
  await page.waitForFunction(
    () => /선택한 요소 편집 미리보기를 되돌렸습니다/.test(document.body.textContent || ''),
    null,
    { timeout: 10000 },
  );
  const imageReplaceRevertedFromLeftHistory = await smokeImage.evaluate(
    element => element.getAttribute('src') !== 'https://example.com/edit-mode-preview.png',
  );

  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () =>
      /요소 편집 미리보기를 초기화했습니다|초기화할 요소 편집 미리보기가 없습니다/.test(
        document.body.textContent || '',
      ),
    null,
    { timeout: 10000 },
  );
  const resetClearedOperations = await observerFrame
    .locator("[data-component='runtime-risk-overview']")
    .evaluate(
      element =>
        window.getComputedStyle(element).transform === 'none' &&
        !element.getAttribute('style')?.includes('width') &&
        element.getAttribute('src') !== 'https://example.com/edit-mode-preview.png' &&
        element.getAttribute('data-design-structural-proposal') !== 'delete',
    );

  const sourceCandidatePanelCapturedEditIntent = await page.evaluate(() => {
    const text = document.body.textContent || '';
    return /strategy:|layout-edit|asset-replace|structural-delete-proposal|삭제 제안|이미지 대체/.test(
      text,
    );
  });

  await page.screenshot({ path: screenshotPath, fullPage: true });
  const result = {
    artifactRunId: runId,
    reportRunId,
    editModeActive,
    editEventShieldVisible,
    dragMoveApplied,
    consecutiveMoveMergedInHistory,
    resizeApplied,
    removedReplacementControlsHidden,
    imageReplaceApplied,
    editHistoryRendered,
    editHistoryMovedToLeftPanel,
    exportedSourceArtifactsPreserveEditIntent,
    imageReplaceRevertedFromLeftHistory,
    deleteProposalApplied,
    resetClearedOperations,
    sourceCandidatePanelCapturedEditIntent,
    displayPreferencesSyncedAfterEditMode,
  };

  assert(result.editModeActive, 'Edit mode button did not become active.');
  assert(
    result.editEventShieldVisible,
    'Edit mode did not block iframe pointer events with an event shield.',
  );
  assert(
    result.displayPreferencesSyncedAfterEditMode,
    'Display preferences did not sync to the tool and preview iframe after edit mode became active.',
  );
  assert(result.dragMoveApplied, 'Edit mode drag did not apply a transform preview operation.');
  assert(
    result.consecutiveMoveMergedInHistory,
    'Consecutive edit move operations for the same target were not merged in edit history.',
  );
  assert(result.resizeApplied, 'Edit mode resize did not apply width/height preview operations.');
  assert(
    result.removedReplacementControlsHidden,
    'Removed text, icon, or component replacement controls are still visible in edit mode.',
  );
  assert(
    result.imageReplaceApplied,
    'Edit mode image replacement did not apply an asset preview operation.',
  );
  assert(result.editHistoryRendered, 'Edit mode did not render an operation history.');
  assert(result.editHistoryMovedToLeftPanel, 'Edit mode history did not render in the left rail.');
  assert(
    result.exportedSourceArtifactsPreserveEditIntent,
    'Edit mode source candidate export did not preserve edit source intent or approval gates.',
  );
  assert(
    result.imageReplaceRevertedFromLeftHistory,
    'Edit mode did not revert image replacement from the left edit history.',
  );
  assert(
    result.deleteProposalApplied,
    'Edit mode delete proposal did not apply structural proposal metadata.',
  );
  assert(
    result.resetClearedOperations,
    'Escape reset did not clear active edit preview operations.',
  );
  assert(
    result.sourceCandidatePanelCapturedEditIntent,
    'Source candidate panel did not capture edit intent metadata.',
  );

  const report = {
    schemaVersion: 'tools-design-editor-edit-mode-smoke/v1',
    id: 'tools-design-editor-edit-mode-smoke-interactions',
    runId,
    url,
    status: 'pass',
    generatedAt: new Date().toISOString(),
    result: {
      ...result,
      screenshotPath: path.relative(repoRoot, screenshotPath),
    },
    notes: [
      'This smoke verifies apps/tools/design-editor edit-elements mode against the live agent-runtime-observer iframe.',
      'It covers iframe event shielding, display preference sync after edit mode activation, drag move, resize, image replacement, source candidate/plan/work-packet export, left-panel edit history single-operation revert, delete proposal metadata, Escape reset, and source candidate edit metadata capture.',
      'The smoke is non-mutating and only applies reversible preview operations.',
    ],
  };

  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    `tools design editor edit mode smoke exported: ${path.relative(repoRoot, reportPath)}`,
  );
} finally {
  await browser.close();
}
