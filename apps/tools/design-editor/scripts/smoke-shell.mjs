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

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function hasAny(text, values) {
  return values.some(value => text.includes(value));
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
      promptQueueFound:
        hasAny(['AI design queue', 'AI 디자인 대기열']) &&
        hasAny(['Generate variants', '대안 생성']),
      aiVariantEmptyStateFound:
        hasAny(['No alternatives generated', '생성된 대안이 없습니다']) &&
        hasAny(['reversible preview variants', '되돌릴 수 있는 미리보기 대안']),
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

  assert(result.appShellFound, 'Design editor app shell did not render.');
  assert(result.mcpStatusLoaded, 'Design editor did not load MCP editable model snapshot.');
  assert(result.componentTreeHidden, 'Component tree still renders editable nodes.');
  assert(result.anatomyPanelHidden, 'Default UI still renders Anatomy or Selected element copy.');
  assert(result.editableModelHidden, 'Default UI still renders Editable model copy.');
  assert(result.diagnosticsHidden, 'Default UI still renders Diagnostics copy.');
  assert(result.mcpAdapterHidden, 'Default UI still renders MCP adapter copy.');
  assert(result.promptQueueFound, 'AI design queue did not render.');
  assert(result.aiVariantEmptyStateFound, 'AI variant empty state did not render.');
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

  const report = {
    schemaVersion: 'tools-design-editor-shell-smoke/v1',
    id: 'tools-design-editor-shell-smoke-source-safe-bridge',
    runId,
    url,
    status: 'pass',
    generatedAt: new Date().toISOString(),
    result: {
      ...result,
      screenshotPath: path.relative(repoRoot, screenshotPath),
    },
    notes: [
      'This smoke verifies the apps/tools/design-editor shell against the local Vite dev server.',
      'It requires the apps/tools/design-editor dev server to be running and the collab-agent-mcp package to be built.',
      'It proves the default design editor UI hides internal Anatomy, Selected element, Editable model, MCP adapter, Diagnostics, and component tree surfaces while keeping edit-mode design settings, AI variant queue entry, and live preview available.',
    ],
  };

  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(`tools design editor shell smoke exported: ${path.relative(repoRoot, reportPath)}`);
} finally {
  await browser.close();
}
