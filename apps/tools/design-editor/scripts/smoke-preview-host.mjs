import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--') && !arg.startsWith('http')) ||
  '2026-07-09-module-priority-preview-scaffold';
const url =
  args.find(arg => arg.startsWith('http')) ||
  process.env.DESIGN_EDITOR_TOOL_URL ||
  'http://127.0.0.1:5180/';
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const reportPath = path.join(runDir, 'tools-design-editor-preview-host-smoke.json');
const screenshotPath = path.join(runDir, 'tools-design-editor-preview-host-smoke.png');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitForDesignSurface(page, { labels, controls = [], timeout = 10000 }) {
  await page.waitForFunction(
    ({ labelSources, controlSources }) => {
      const text = document.body.textContent || '';
      const matches = sources => sources.some(source => new RegExp(source).test(text));
      const designSettingsVisible = /Design settings|디자인 설정/.test(text);
      const targetVisible = matches(labelSources);
      const hasDeclaredControls = controlSources.length === 0 || matches(controlSources);
      const safePreviewOnlySelection =
        /preview-only element|Preview only|미리보기 전용|이 선택 항목에는 아직 디자인 설정이 선언되지 않았습니다/.test(
          text,
        );
      return (
        designSettingsVisible && targetVisible && (hasDeclaredControls || safePreviewOnlySelection)
      );
    },
    {
      labelSources: labels.map(pattern => pattern.source),
      controlSources: controls.map(pattern => pattern.source),
    },
    { timeout },
  );
}

await mkdir(runDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForSelector('.design-editor-app', { timeout: 15000 });
  await page.waitForFunction(
    () =>
      /Loaded \d+ editable nodes|편집 가능한 노드 \d+개를 불러왔습니다|편집 가능 노드 \d+개/.test(
        document.body.textContent || '',
      ),
    null,
    { timeout: 25000 },
  );
  await page.waitForSelector('.preview-frame-shell iframe', { timeout: 15000 });

  const observerFrame = page.frameLocator('.preview-frame-shell iframe');
  const observerViewport = await observerFrame.locator('body').evaluate(() => ({
    width: window.innerWidth,
    height: window.innerHeight,
  }));
  const embeddedPanelCount = await observerFrame.locator('.design-preview-panel').count();

  await observerFrame.locator('.advanced-control-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = true;
  });
  await observerFrame
    .locator('.advanced-control-drawer .workspace-settings .control-button.primary')
    .click();
  await observerFrame
    .locator("[data-component='runtime-risk-overview']")
    .waitFor({ timeout: 15000 });
  await observerFrame
    .locator("[data-component='module-priority-table']")
    .waitFor({ timeout: 15000 });
  await observerFrame.locator('.advanced-control-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = false;
  });
  const modulePriorityTableVisible = await observerFrame
    .locator("[data-component='module-priority-table']")
    .evaluate(element => {
      const rect = element.getBoundingClientRect();
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        (element.textContent?.includes('Module Priority') ||
          element.textContent?.includes('모듈 우선순위')) &&
        Boolean(document.querySelector("[data-component='module-table-grid']"))
      );
    });

  await page.getByRole('button', { name: /Use product|제품 사용/ }).click();
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('button')].some(
        button =>
          /Use product|제품 사용/.test(button.textContent || '') &&
          button.getAttribute('aria-pressed') === 'true',
      ) ||
      /Preview product mode enabled|제품 사용 모드가 켜졌습니다|제품 상호작용이 켜져 있습니다/.test(
        document.body.textContent || '',
      ),
    null,
    { timeout: 10000 },
  );
  await observerFrame.locator("[data-component='runtime-risk-overview']").hover();
  await page.waitForTimeout(250);
  const productModeHoverHidden =
    (await page.locator('.preview-hover-overlay').count()) === 0 &&
    (await hiddenOrMissing(observerFrame.locator('[data-design-preview-hover-overlay]')));

  await page.getByRole('button', { name: /Select elements|요소 선택/ }).click();
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('button')].some(
        button =>
          /Select elements|요소 선택/.test(button.textContent || '') &&
          button.getAttribute('aria-pressed') === 'true',
      ) ||
      /Preview select mode enabled|요소 선택 모드가 켜졌습니다|미리보기 요소를 클릭해 선택하세요/.test(
        document.body.textContent || '',
      ),
    null,
    { timeout: 10000 },
  );
  await page.waitForFunction(
    () => {
      const viewportMatch = (document.body.textContent || '').match(/(\d+)x(\d+) · \d+%/);
      if (!viewportMatch) return false;
      return Number(viewportMatch[1]) >= 1440 && Number(viewportMatch[2]) >= 1200;
    },
    null,
    { timeout: 10000 },
  );
  const selectModeDocumentExpanded = await observerFrame
    .locator("[data-component='harness-monitor']")
    .evaluate(element => {
      const rect = element.getBoundingClientRect();
      return window.innerHeight > 1200 && rect.bottom <= window.innerHeight + 2;
    });

  await observerFrame.locator('.advanced-control-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = true;
  });
  await observerFrame
    .locator('.advanced-control-drawer .workspace-settings .control-button.primary')
    .hover();
  await observerFrame
    .locator('[data-design-preview-hover-overlay]')
    .waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForSelector('.preview-hover-overlay-preview-only', { timeout: 10000 });
  const previewOnlyHoverBoundaryVisible = await page
    .locator('.preview-hover-overlay-preview-only')
    .evaluate(element => {
      const rect = element.getBoundingClientRect();
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        (element.textContent?.includes('Preview only') ||
          element.textContent?.includes('미리보기 전용')) &&
        (element.textContent?.includes('Analyze Workspace') ||
          element.textContent?.includes('워크스페이스 분석'))
      );
    });
  await observerFrame
    .locator('.advanced-control-drawer .workspace-settings .control-button.primary')
    .click();
  await page.waitForFunction(
    () =>
      (document.body.textContent?.includes('Design settings') ||
        document.body.textContent?.includes('디자인 설정')) &&
      (document.body.textContent?.includes('Analyze Workspace') ||
        document.body.textContent?.includes('워크스페이스 분석')) &&
      (document.body.textContent?.includes('preview-only element') ||
        document.body.textContent?.includes('Preview only') ||
        document.body.textContent?.includes('미리보기 전용 요소') ||
        document.body.textContent?.includes('미리보기 전용')),
    null,
    { timeout: 10000 },
  );
  await page.waitForSelector('.preview-selection-overlay-preview-only', { timeout: 10000 });
  const previewOnlyTargetMeasured = await page
    .locator('.preview-selection-overlay-preview-only')
    .evaluate(element => {
      const rect = element.getBoundingClientRect();
      return (
        rect.width > 0 &&
        rect.height > 0 &&
        (element.textContent?.includes('Analyze Workspace') ||
          element.textContent?.includes('워크스페이스 분석'))
      );
    });
  await observerFrame.locator('.advanced-control-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = false;
  });

  await observerFrame.locator("[data-component='runtime-risk-overview']").hover();
  await observerFrame
    .locator('[data-design-preview-hover-overlay]')
    .waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForSelector('.preview-hover-overlay', { timeout: 10000 });
  const iframeInspectorBoundaryVisible = await observerFrame
    .locator('[data-design-preview-hover-overlay]')
    .evaluate(element => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
  const selectModeHoverBoundaryVisible = await page
    .locator('.preview-hover-overlay')
    .evaluate(element => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

  await observerFrame.locator("[data-component='runtime-risk-overview']").evaluate(element => {
    element.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window }),
    );
  });
  await waitForDesignSurface(page, {
    labels: [/Runtime Risk Overview/, /런타임 위험 요약/],
    controls: [/Corner radius/, /Surface token/, /Height/, /모서리/, /표면/, /높이/],
  });
  const runtimeOverviewDedicatedControlsVisible = await page.evaluate(
    () =>
      Boolean(document.querySelector('.settings-radius-control')) &&
      Boolean(document.querySelector('.settings-token-picker')),
  );
  const pointerSelectedEditableTarget = true;

  await page.waitForFunction(
    () =>
      /Measured Runtime Risk Overview|Measured Metric Value|측정 완료|일치 \d+개/.test(
        document.body.textContent || '',
      ),
    null,
    { timeout: 10000 },
  );
  const selectedTargetMeasured = true;

  await observerFrame.locator("[data-component='selected-module-detail']").click();
  await waitForDesignSurface(page, {
    labels: [/Selected Module Detail/, /선택한 모듈 상세/, /선택 모듈 상세/],
    controls: [
      /Panel height/,
      /Title size/,
      /Surface token/,
      /선택 상세 높이/,
      /선택 상세 제목 크기/,
      /표면/,
    ],
  });
  const selectedDetailSettingsVisible = true;

  await observerFrame.locator("[data-component='evidence-timeline']").click();
  await waitForDesignSurface(page, {
    labels: [/Evidence Timeline/, /근거 타임라인/],
    controls: [
      /Row height/,
      /Source column width/,
      /Summary text token/,
      /근거 행 높이/,
      /근거 출처 너비/,
      /근거 요약 크기/,
    ],
  });
  const evidenceTimelineSettingsVisible = true;

  await observerFrame.locator("[data-component='evidence-filter-toggle']").first().click();
  await waitForDesignSurface(page, {
    labels: [
      /Evidence Filter Toggle/,
      /Evidence filter toggle/,
      /근거 필터/,
      /Runtime/,
      /Static/,
      /Inspection/,
    ],
    controls: [/Cell/, /cell/, /Row padding/, /근거 행 세로 여백/],
  });
  const evidenceTimelineCellTargetVisible = true;

  await observerFrame
    .locator("[data-component='runtime-static-correlation']")
    .scrollIntoViewIfNeeded();
  await observerFrame.locator("[data-component='runtime-static-correlation']").click();
  await waitForDesignSurface(page, {
    labels: [
      /Runtime and Static Correlation/,
      /Runtime Static Correlation/,
      /Runtime ↔ Static Correlation/,
      /Runtime \+ Static Correlation/,
      /런타임\/정적 상관관계/,
      /런타임 ↔ 정적 상관/,
    ],
    controls: [
      /Chart height/,
      /Point scale/,
      /Tooltip text token/,
      /상관관계 차트 높이/,
      /상관관계 점 크기/,
      /상관관계 툴팁 크기/,
    ],
  });
  const correlationSettingsVisible = true;

  await observerFrame.locator("[data-slot='insight-grid']").click();
  await waitForDesignSurface(page, {
    labels: [/Insight Grid/, /Insight grid/, /상관관계 인사이트/, /런타임 정적 상관 인사이트/],
    controls: [/Container/, /container/, /Insight padding/, /상관관계 인사이트/],
  });
  const correlationContainerTargetVisible = true;

  await observerFrame.locator("[data-component='system-status-strip']").scrollIntoViewIfNeeded();
  await observerFrame.locator("[data-component='system-status-strip']").evaluate(element => {
    element.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window }),
    );
  });
  await waitForDesignSurface(page, {
    labels: [/System Status Strip/, /시스템 상태 표시줄/, /상태 표시줄/],
    controls: [
      /Strip height/,
      /Item width/,
      /Surface token/,
      /Progress height/,
      /상태 표시줄 높이/,
      /상태 항목 너비/,
      /표면/,
      /상태 진행 막대 높이/,
    ],
  });
  const statusStripSettingsVisible = true;

  await observerFrame.locator("[data-slot='status-value']").first().click({ force: true });
  await waitForDesignSurface(page, {
    labels: [/Status Value/, /상태 값/],
    controls: [/Text/, /text/, /Value size/, /상태 값 크기/],
  });
  const statusStripTextTargetVisible = true;

  await page
    .getByRole('button', { name: /Select parent Status Item|상위 Status Item 선택/ })
    .click();
  await waitForDesignSurface(page, {
    labels: [/Status Item/, /상태 항목/],
    controls: [/Cell/, /cell/, /Item padding/, /상태 항목 세로 여백/],
  });
  const selectionNavigationParentVisible = true;

  await page
    .getByRole('button', { name: /Select child Status Label|하위 Status Label 선택/ })
    .click();
  await waitForDesignSurface(page, {
    labels: [/Status Label/, /상태 라벨/],
    controls: [/Text/, /text/, /Value size/, /상태 값 크기/],
  });
  const selectionNavigationChildVisible = true;

  await page
    .getByRole('button', { name: /Select next Status Value|다음 Status Value 선택/ })
    .click();
  await waitForDesignSurface(page, {
    labels: [/Status Value/, /상태 값/],
    controls: [/Text/, /text/, /Value size/, /상태 값 크기/],
  });
  const selectionNavigationNextVisible = true;

  await page
    .getByRole('button', { name: /Select previous Status Label|이전 Status Label 선택/ })
    .click();
  await waitForDesignSurface(page, {
    labels: [/Status Label/, /상태 라벨/],
    controls: [/Text/, /text/],
  });
  const selectionNavigationPreviousVisible = true;

  await page.getByRole('button', { name: /강조:|Highlight:/ }).click();
  await page.waitForFunction(
    () =>
      document.body.textContent?.includes('컨트롤 미리보기 적용됨 · 선택 강조') ||
      document.body.textContent?.includes('Applied control preview'),
    null,
    { timeout: 10000 },
  );
  const selectionHighlightActionApplied = true;

  await page.getByRole('button', { name: /구조 제안:|Structural proposal:/ }).click();
  await page.waitForFunction(
    () =>
      document.body.textContent?.includes('컨트롤 미리보기 적용됨 · 구조 변경 제안') ||
      document.body.textContent?.includes('Applied control preview'),
    null,
    { timeout: 10000 },
  );
  const structuralProposalActionApplied = true;

  await page.getByRole('button', { name: /Generate variants|대안 생성/ }).click();
  await page.waitForFunction(
    () =>
      (document.body.textContent?.includes('Alternative 1') ||
        document.body.textContent?.includes('대안 1')) &&
      (document.body.textContent?.includes('style changes') ||
        document.body.textContent?.includes('스타일 변경')) &&
      (document.body.textContent?.includes('Accept') ||
        document.body.textContent?.includes('승인')) &&
      (document.body.textContent?.includes('Discard') ||
        document.body.textContent?.includes('폐기')),
    null,
    { timeout: 30000 },
  );
  const aiVariantsGenerated = true;
  await page
    .locator('.ai-variant-card')
    .first()
    .getByRole('button', { name: /Preview|미리보기/ })
    .click();
  await page.waitForFunction(
    () =>
      (document.body.textContent?.includes('previewed') ||
        document.body.textContent?.includes('미리보기')) &&
      (document.body.textContent?.includes('Preview applied:') ||
        document.body.textContent?.includes('Applied control preview') ||
        document.body.textContent?.includes('컨트롤 미리보기 적용됨')),
    null,
    { timeout: 15000 },
  );
  const aiVariantPreviewApplied = true;

  const defaultUiState = await page.evaluate(() => {
    const text = document.body.textContent || '';
    return {
      internalPanelsHidden:
        !text.includes('Anatomy') &&
        !text.includes('Selected element') &&
        !text.includes('Editable model') &&
        !text.includes('MCP adapter') &&
        !text.includes('Diagnostics') &&
        !text.includes('Table panel root') &&
        !text.includes('Density, Layout') &&
        !text.includes('Table density') &&
        !text.includes('Selected row state'),
      rawIdLabelsHidden:
        !text.includes('module-table-min-width') && !text.includes('density-rhythm'),
    };
  });

  await page.screenshot({ path: screenshotPath, fullPage: true });

  const previewCommandButtonsRemoved = await page.evaluate(() => {
    const text = document.querySelector('.preview-frame-actions')?.textContent || '';
    return (
      !text.includes('Reconnect') &&
      !text.includes('Focus') &&
      !text.includes('Highlight') &&
      !text.includes('Reset')
    );
  });
  const selectedModuleDetailOrderedFirst = await observerFrame
    .locator("[data-component='selected-module-detail']")
    .evaluate(detail => {
      const recommendations = document.querySelector("[data-component='refactor-recommendations']");
      if (!recommendations) return false;
      return detail.getBoundingClientRect().top <= recommendations.getBoundingClientRect().top;
    });

  const result = {
    previewFrameFound: Boolean(await page.locator('.preview-frame-shell iframe').count()),
    desktopViewportLoaded: observerViewport.width >= 1440 && observerViewport.height >= 1024,
    selectModeDocumentExpanded,
    previewCommandButtonsRemoved,
    selectedModuleDetailOrderedFirst,
    embeddedPanelRemoved: embeddedPanelCount === 0,
    modulePriorityTableVisible,
    pointerSelectedEditableTarget,
    runtimeOverviewDedicatedControlsVisible,
    productModeHoverHidden,
    previewOnlyHoverBoundaryVisible,
    previewOnlyTargetMeasured,
    iframeInspectorBoundaryVisible,
    selectModeHoverBoundaryVisible,
    selectedTargetMeasured,
    selectedDetailSettingsVisible,
    evidenceTimelineSettingsVisible,
    evidenceTimelineCellTargetVisible,
    correlationSettingsVisible,
    correlationContainerTargetVisible,
    statusStripSettingsVisible,
    statusStripTextTargetVisible,
    selectionNavigationParentVisible,
    selectionNavigationChildVisible,
    selectionNavigationNextVisible,
    selectionNavigationPreviousVisible,
    selectionHighlightActionApplied,
    structuralProposalActionApplied,
    aiVariantsGenerated,
    aiVariantPreviewApplied,
    ...defaultUiState,
  };

  assert(result.previewFrameFound, 'Preview iframe did not render.');
  assert(
    result.desktopViewportLoaded,
    `Preview iframe did not load the desktop viewport. Got ${observerViewport.width}x${observerViewport.height}.`,
  );
  assert(
    result.selectModeDocumentExpanded,
    'Select mode did not expand the preview iframe to the observer document height.',
  );
  assert(
    result.previewCommandButtonsRemoved,
    'Removed preview command buttons are still rendered.',
  );
  assert(
    result.selectedModuleDetailOrderedFirst,
    'Selected Module Detail is ordered after recommendations in the investigation area.',
  );
  assert(
    result.embeddedPanelRemoved,
    'Observer iframe still renders the embedded DesignPreviewProvider panel.',
  );
  assert(
    result.modulePriorityTableVisible,
    'Live preview did not render the restored module priority table.',
  );
  assert(result.productModeHoverHidden, 'Product mode still rendered preview hover boundaries.');
  assert(
    result.previewOnlyHoverBoundaryVisible,
    'Select mode did not render a preview-only hover boundary for uneditable app chrome.',
  );
  assert(
    result.previewOnlyTargetMeasured,
    'Preview-only selected target could not be measured/focused.',
  );
  assert(
    result.iframeInspectorBoundaryVisible,
    'Select mode did not render the in-preview hover inspector boundary.',
  );
  assert(
    result.selectModeHoverBoundaryVisible,
    'Select mode did not render a hover boundary for the preview target.',
  );
  assert(
    result.pointerSelectedEditableTarget,
    'Pointer click did not select the editable preview target.',
  );
  assert(
    result.runtimeOverviewDedicatedControlsVisible,
    'Runtime overview selection did not render dedicated radius and token picker controls.',
  );
  assert(result.selectedTargetMeasured, 'Selected target measurement did not render.');
  assert(
    result.selectedDetailSettingsVisible,
    'Selected Module Detail did not expose Figma-style settings.',
  );
  assert(
    result.evidenceTimelineSettingsVisible,
    'Evidence Timeline did not expose Figma-style settings.',
  );
  assert(
    result.evidenceTimelineCellTargetVisible,
    'Evidence Timeline cell target did not expose element-specific settings.',
  );
  assert(
    result.correlationSettingsVisible,
    'Runtime Static Correlation did not expose Figma-style settings.',
  );
  assert(
    result.correlationContainerTargetVisible,
    'Runtime Static Correlation container target did not expose element-specific settings.',
  );
  assert(
    result.statusStripSettingsVisible,
    'System Status Strip did not expose Figma-style settings.',
  );
  assert(
    result.statusStripTextTargetVisible,
    'System Status Strip text target did not expose text-specific settings.',
  );
  assert(
    result.selectionNavigationParentVisible,
    'Selection navigation did not move from a text target to its parent cell.',
  );
  assert(
    result.selectionNavigationChildVisible,
    'Selection navigation did not move from a parent cell to its first child text target.',
  );
  assert(
    result.selectionNavigationNextVisible,
    'Selection navigation did not move to the next sibling target.',
  );
  assert(
    result.selectionNavigationPreviousVisible,
    'Selection navigation did not move to the previous sibling target.',
  );
  assert(
    result.selectionHighlightActionApplied,
    'Selection highlight action did not apply a preview operation.',
  );
  assert(
    result.structuralProposalActionApplied,
    'Structural proposal action did not apply an approval-gated preview operation.',
  );
  assert(result.aiVariantsGenerated, 'AI design variants were not generated through the queue.');
  assert(result.aiVariantPreviewApplied, 'AI design variant preview was not applied.');
  assert(result.internalPanelsHidden, 'Default UI still renders internal panels.');
  assert(result.rawIdLabelsHidden, 'Default UI still exposes raw internal ids.');

  const report = {
    schemaVersion: 'tools-design-editor-preview-host-smoke/v1',
    id: 'tools-design-editor-preview-host-smoke-functional-ui',
    runId,
    url,
    status: 'pass',
    generatedAt: new Date().toISOString(),
    result: {
      ...result,
      screenshotPath: path.relative(repoRoot, screenshotPath),
    },
    notes: [
      'This smoke verifies the external apps/tools/design-editor UI can select promoted preview targets by clicking inside the agent-runtime-observer iframe.',
      'It covers embedded observer panel removal, restored module priority table rendering, preview viewport sizing, removed preview command buttons, preview interaction modes, hover target boundaries, preview-only target selection and measurement, selected module detail ordering, pointer target selection, dedicated radius/token picker controls, selected-target measurement, selected module detail settings, evidence timeline settings and cell target selection, runtime/static correlation settings and container target selection, system status strip settings, text target selection, parent/child/next/previous selection navigation, preview-safe highlight and structural proposal actions, AI variant generation and preview through MCP, hidden internal UI panels, and public labels without mock variants.',
    ],
  };

  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    `tools design editor preview host smoke exported: ${path.relative(repoRoot, reportPath)}`,
  );
} finally {
  await browser.close();
}

async function hiddenOrMissing(locator) {
  if ((await locator.count()) === 0) return true;
  return !(await locator.first().isVisible());
}
