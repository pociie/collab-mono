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
const reportPath = path.join(runDir, 'tools-design-editor-shell-smoke.json');
const screenshotPath = path.join(runDir, 'tools-design-editor-shell-smoke.png');
const tabletScreenshotPath = path.join(runDir, 'tools-design-editor-shell-tablet-smoke.png');
const mobileScreenshotPath = path.join(runDir, 'tools-design-editor-shell-mobile-smoke.png');

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function hasAny(text, values) {
  return values.some(value => text.includes(value));
}

async function shellLayoutEvidence(page) {
  return page.evaluate(() => {
    const shell = document.querySelector('.design-editor-app');
    const left = document.querySelector('.left-rail');
    const workbench = document.querySelector('.workbench');
    const right = document.querySelector('.right-rail');
    const previewHeader = document.querySelector('.preview-frame-shell header');
    if (!shell || !left || !workbench || !right || !previewHeader) return null;
    const rect = element => {
      const bounds = element.getBoundingClientRect();
      return {
        top: bounds.top,
        right: bounds.right,
        bottom: bounds.bottom,
        left: bounds.left,
        width: bounds.width,
        height: bounds.height,
      };
    };
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      shell: rect(shell),
      left: rect(left),
      workbench: rect(workbench),
      right: rect(right),
      noHorizontalOverflow:
        document.documentElement.scrollWidth <= window.innerWidth + 1 &&
        shell.scrollWidth <= shell.clientWidth + 1,
      previewHeaderFits: previewHeader.scrollWidth <= previewHeader.clientWidth + 1,
    };
  });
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
  await page.waitForFunction(
    () =>
      (document.body.textContent?.includes('Design settings') ||
        document.body.textContent?.includes('디자인 설정')) &&
      (document.body.textContent?.includes('Position & Size') ||
        document.body.textContent?.includes('위치와 크기') ||
        document.body.textContent?.includes(
          'Design settings are not declared for this selection yet.',
        ) ||
        document.body.textContent?.includes(
          '이 선택 항목에는 아직 디자인 설정이 선언되지 않았습니다.',
        )),
    null,
    { timeout: 10000 },
  );
  await page.screenshot({ path: screenshotPath, fullPage: true });

  const result = await page.evaluate(() => {
    const text = document.body.textContent || '';
    const hasAny = values => values.some(value => text.includes(value));
    return {
      appShellFound: Boolean(document.querySelector('.design-editor-app')),
      mcpStatusLoaded:
        /Loaded \d+ editable nodes|편집 가능한 노드 \d+개를 불러왔습니다|편집 가능 노드 \d+개/.test(
          text,
        ),
      componentTreeHidden: !text.includes('editable controls'),
      anatomyPanelHidden: !text.includes('Anatomy') && !text.includes('Selected element'),
      editableModelHidden: !text.includes('Editable model'),
      diagnosticsHidden:
        !text.includes('Diagnostics') && !text.includes('Preview, source, validation'),
      mcpAdapterHidden: !text.includes('MCP adapter') && !text.includes('Refresh MCP snapshot'),
      designConversationFound:
        hasAny(['Design conversation', '디자인 대화']) &&
        hasAny(['Send message', '메시지 보내기']) &&
        hasAny(['Create concepts', '시안 만들기']),
      noSelectionConversationFound: hasAny([
        'No selection · General design conversation available',
        '선택 없음 · 일반 디자인 대화 가능',
      ]),
      secondaryContextFound:
        hasAny(['Design context', '디자인 컨텍스트']) &&
        hasAny(['Comments and edit history', '코멘트 및 편집 이력']),
      galleryEntryFound: hasAny(['Open concept gallery', '시안 갤러리 열기']),
      internalClassificationHidden:
        !text.includes('Table panel root') &&
        !text.includes('Density, Layout') &&
        !text.includes('Table density') &&
        !text.includes('Selected row state'),
      figmaSettingsSectionsFound:
        hasAny(['Design settings', '디자인 설정']) &&
        hasAny(['Position & Size', '위치와 크기']) &&
        hasAny(['Auto Layout', '자동 레이아웃']) &&
        hasAny(['Typography', '타이포그래피']) &&
        hasAny(['Fill', '채우기']) &&
        hasAny(['Stroke', '선']) &&
        hasAny(['Radius', '모서리']) &&
        hasAny(['Effects', '효과']) &&
        hasAny(['Variables & Styles', '변수와 스타일']),
      dedicatedFigmaControlSurfacesFound:
        Boolean(document.querySelector('.settings-radius-control')) &&
        Boolean(document.querySelector('.settings-token-picker')),
      undeclaredSettingsStateFound: hasAny([
        'Design settings are not declared for this selection yet.',
        '이 선택 항목에는 아직 디자인 설정이 선언되지 않았습니다.',
      ]),
      sourceMappingInternalsHidden: !text.includes('planned'),
      editModeOnlyFound:
        hasAny(['Edit mode', '편집 모드']) &&
        !text.includes('Review') &&
        !text.includes('Quick presets'),
      rawIdLabelsHidden:
        !text.includes('module-priority-table') &&
        !text.includes('module-table-min-width') &&
        !text.includes('density-rhythm'),
      bridgeModeFound: hasAny(['Connected design session', '디자인 세션 연결됨']),
      previewFrameFound: Boolean(document.querySelector('.preview-frame-shell iframe')),
      previewInteractionModesFound:
        hasAny(['Select elements', '요소 선택']) && hasAny(['Use product', '제품 사용']),
      previewViewportControlsFound: hasAny(['Desktop', '데스크톱']) && hasAny(['Fit', '맞춤']),
      previewCommandButtonsRemoved: (() => {
        const actionText = document.querySelector('.preview-frame-actions')?.textContent || '';
        return (
          !actionText.includes('Reconnect') &&
          !actionText.includes('Focus') &&
          !actionText.includes('Highlight') &&
          !actionText.includes('Reset')
        );
      })(),
      sourcePlanDiagnosticsHidden: !document.querySelector('.diagnostics-drawer'),
    };
  });
  const desktopLayout = await shellLayoutEvidence(page);

  await page.setViewportSize({ width: 900, height: 1000 });
  const tabletLayout = await shellLayoutEvidence(page);
  await page.screenshot({ path: tabletScreenshotPath, fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileLayout = await shellLayoutEvidence(page);
  await page.screenshot({ path: mobileScreenshotPath, fullPage: true });

  const responsiveShell = {
    desktopThreeColumns: Boolean(
      desktopLayout &&
      desktopLayout.left.right <= desktopLayout.workbench.left + 1 &&
      desktopLayout.workbench.right <= desktopLayout.right.left + 1,
    ),
    tabletTwoColumnsWithSettingsRow: Boolean(
      tabletLayout &&
      tabletLayout.left.right <= tabletLayout.workbench.left + 1 &&
      tabletLayout.right.top >=
        Math.max(tabletLayout.left.bottom, tabletLayout.workbench.bottom) - 1,
    ),
    mobileCanvasFirstSingleColumn: Boolean(
      mobileLayout &&
      mobileLayout.workbench.top < mobileLayout.left.top &&
      mobileLayout.left.top < mobileLayout.right.top &&
      Math.abs(mobileLayout.workbench.width - mobileLayout.left.width) <= 1 &&
      Math.abs(mobileLayout.left.width - mobileLayout.right.width) <= 1,
    ),
    noHorizontalOverflow: [desktopLayout, tabletLayout, mobileLayout].every(
      evidence => evidence?.noHorizontalOverflow,
    ),
    previewHeaderFits: [desktopLayout, tabletLayout, mobileLayout].every(
      evidence => evidence?.previewHeaderFits,
    ),
    matrix: [desktopLayout, tabletLayout, mobileLayout],
  };

  assert(result.appShellFound, 'Design editor app shell did not render.');
  assert(result.mcpStatusLoaded, 'Design editor did not load MCP editable model snapshot.');
  assert(result.componentTreeHidden, 'Component tree still renders editable nodes.');
  assert(result.anatomyPanelHidden, 'Default UI still renders Anatomy or Selected element copy.');
  assert(result.editableModelHidden, 'Default UI still renders Editable model copy.');
  assert(result.diagnosticsHidden, 'Default UI still renders Diagnostics copy.');
  assert(result.mcpAdapterHidden, 'Default UI still renders MCP adapter copy.');
  assert(result.designConversationFound, 'Design conversation surface did not render.');
  assert(
    result.noSelectionConversationFound,
    'No-selection state did not keep general design conversation available.',
  );
  assert(result.secondaryContextFound, 'Canvas comments and edit history context did not render.');
  assert(result.galleryEntryFound, 'Concept gallery entry did not render.');
  assert(
    result.internalClassificationHidden,
    'Default UI still exposes internal component classification labels.',
  );
  assert(
    result.figmaSettingsSectionsFound || result.undeclaredSettingsStateFound,
    'Design settings did not render either editable sections or a safe undeclared-selection state.',
  );
  assert(
    result.dedicatedFigmaControlSurfacesFound || result.undeclaredSettingsStateFound,
    'Design settings did not render dedicated radius and token picker controls.',
  );
  assert(
    result.sourceMappingInternalsHidden,
    'Default UI exposes source-mapping-required settings or planning state.',
  );
  assert(result.editModeOnlyFound, 'Design settings still expose non-edit mode controls.');
  assert(result.rawIdLabelsHidden, 'Default UI still exposes raw internal ids as labels.');
  assert(result.bridgeModeFound, 'Read-only MCP bridge status did not render.');
  assert(result.previewFrameFound, 'Preview iframe did not render.');
  assert(result.previewInteractionModesFound, 'Preview interaction mode controls did not render.');
  assert(result.previewViewportControlsFound, 'Preview viewport or zoom controls did not render.');
  assert(
    result.previewCommandButtonsRemoved,
    'Removed preview command buttons are still rendered.',
  );
  assert(result.sourcePlanDiagnosticsHidden, 'Source diagnostics container rendered by default.');
  assert(responsiveShell.desktopThreeColumns, 'Desktop shell did not retain its three columns.');
  assert(
    responsiveShell.tabletTwoColumnsWithSettingsRow,
    'Tablet shell did not move settings into a full-width lower row.',
  );
  assert(
    responsiveShell.mobileCanvasFirstSingleColumn,
    'Mobile shell did not become a canvas-first single column.',
  );
  assert(responsiveShell.noHorizontalOverflow, 'Shell viewport matrix has horizontal overflow.');
  assert(
    responsiveShell.previewHeaderFits,
    'Preview header controls overflow in the shell viewport matrix.',
  );

  const report = {
    schemaVersion: 'tools-design-editor-shell-smoke/v1',
    id: 'tools-design-editor-shell-smoke-source-safe-bridge',
    runId,
    url,
    status: 'pass',
    generatedAt: new Date().toISOString(),
    result: {
      ...result,
      responsiveShell,
      screenshotPath: path.relative(repoRoot, screenshotPath),
      tabletScreenshotPath: path.relative(repoRoot, tabletScreenshotPath),
      mobileScreenshotPath: path.relative(repoRoot, mobileScreenshotPath),
    },
    notes: [
      'This smoke verifies the apps/tools/design-editor shell against the local Vite dev server.',
      'It requires the apps/tools/design-editor dev server to be running and the collab-agent-mcp package to be built.',
      'It proves the default design editor UI hides internal Anatomy, Selected element, Editable model, MCP adapter, Diagnostics, and component tree surfaces while keeping edit-mode design settings, AI variant queue entry, and live preview available.',
      'It verifies the shell as desktop three-column, tablet two-column with a lower settings row, and mobile canvas-first single-column without horizontal overflow.',
    ],
  };

  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`tools design editor shell smoke exported: ${path.relative(repoRoot, reportPath)}`);
} finally {
  await browser.close();
}
