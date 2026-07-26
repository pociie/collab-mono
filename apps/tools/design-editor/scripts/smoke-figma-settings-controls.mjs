import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--') && !arg.startsWith('http')) ||
  '2026-07-11-figma-settings-evidence-discovery';
const url =
  args.find(arg => arg.startsWith('http')) ||
  process.env.DESIGN_EDITOR_TOOL_URL ||
  'http://127.0.0.1:5180/';
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const reportPath = path.join(runDir, 'figma-settings-dedicated-controls-smoke.json');
const screenshotPath = path.join(runDir, 'figma-settings-dedicated-controls-smoke.png');
const screenshotPaths = {
  default: path.join(runDir, 'figma-settings-default.png'),
  textSelection: path.join(runDir, 'figma-settings-text-selection.png'),
  componentSelection: path.join(runDir, 'figma-settings-component-selection.png'),
  statePreview: path.join(runDir, 'figma-settings-state-preview.png'),
  variantPreview: path.join(runDir, 'figma-settings-variant-preview.png'),
  final: screenshotPath,
};

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function capture(page, targetPath) {
  await page.screenshot({ path: targetPath, fullPage: true });
  return path.relative(repoRoot, targetPath);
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
  await observerFrame.locator('.advanced-control-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = true;
  });
  await observerFrame
    .locator('.advanced-control-drawer .workspace-settings .control-button.primary')
    .click();
  await observerFrame
    .locator("[data-component='runtime-risk-overview']")
    .waitFor({ timeout: 15000 });
  await observerFrame.locator('.advanced-control-drawer').evaluate(element => {
    if (element instanceof HTMLDetailsElement) element.open = false;
  });
  const capturedScreenshots = {
    default: await capture(page, screenshotPaths.default),
  };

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
  await observerFrame
    .locator("[data-slot='status-value']")
    .first()
    .evaluate(element => {
      element.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, view: window }),
      );
    });
  await page.waitForFunction(
    () =>
      /Status Value|상태 값|시스템 상태.*Text|타이포그래피/.test(document.body.textContent || '') &&
      /Typography|타이포그래피/.test(document.body.textContent || ''),
    null,
    { timeout: 15000 },
  );
  capturedScreenshots.textSelection = await capture(page, screenshotPaths.textSelection);

  await observerFrame.locator("[data-component='runtime-risk-overview']").evaluate(element => {
    element.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window }),
    );
  });
  await page.waitForFunction(
    () =>
      /Runtime Risk Overview|런타임 위험 요약|지표 값/.test(document.body.textContent || '') &&
      /Corner radius|모서리/.test(document.body.textContent || '') &&
      /Surface token|표면/.test(document.body.textContent || ''),
    null,
    { timeout: 15000 },
  );

  const result = await page.evaluate(() => {
    const text = document.body.textContent || '';
    const tokenPicker = document.querySelector('.settings-token-picker');
    const radiusControl = document.querySelector('.settings-radius-control');
    return {
      designSettingsVisible: /Design settings|디자인 설정/.test(text),
      runtimeTargetVisible: /Runtime Risk Overview|런타임 위험 요약|지표 값/.test(text),
      radiusSectionVisible: /Corner radius|모서리/.test(text),
      tokenSectionVisible: /Surface token|표면/.test(text),
      radiusControlVisible: Boolean(
        radiusControl && radiusControl.getBoundingClientRect().height > 0,
      ),
      radiusCornerInputsVisible:
        document.querySelectorAll('.settings-radius-corners input').length === 4,
      tokenPickerVisible: Boolean(tokenPicker && tokenPicker.getBoundingClientRect().height > 0),
      tokenTypeChipVisible: /Color style|Text style|Effect style|Layout style|variable/i.test(
        tokenPicker?.textContent || '',
      ),
      sourceInternalsHidden:
        !text.includes('tokenPath') &&
        !text.includes('sourceAdapter') &&
        !text.includes('targetFile') &&
        !text.includes('css-variable'),
      rawIdsHidden:
        !text.includes('runtime-token-surface') &&
        !text.includes('runtime-radius-panel') &&
        !text.includes('--runtime-overview-radius') &&
        !text.includes('--runtime-overview-surface'),
    };
  });

  assert(result.designSettingsVisible, 'Design settings panel is not visible.');
  assert(result.runtimeTargetVisible, 'Runtime overview selection is not visible.');
  assert(result.radiusSectionVisible, 'Radius section label is not visible.');
  assert(result.tokenSectionVisible, 'Token picker section label is not visible.');
  assert(result.radiusControlVisible, 'Dedicated radius control is not visible.');
  assert(
    result.radiusCornerInputsVisible,
    'Dedicated radius control does not expose four corner inputs.',
  );
  assert(result.tokenPickerVisible, 'Dedicated token picker is not visible.');
  assert(
    result.tokenTypeChipVisible,
    'Dedicated token picker does not show a public token type chip.',
  );
  assert(result.sourceInternalsHidden, 'Dedicated controls expose source adapter internals.');
  assert(result.rawIdsHidden, 'Dedicated controls expose raw property ids or CSS variable names.');

  await observerFrame.locator("[data-component='module-priority-table']").evaluate(element => {
    element.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true, view: window }),
    );
  });
  await page.waitForFunction(
    () =>
      /Module Priority|모듈 우선순위/.test(document.body.textContent || '') &&
      /Stroke side|선/.test(document.body.textContent || '') &&
      /Dash \/ gap|Dash|Gap/.test(document.body.textContent || '') &&
      /Position & size/.test(document.body.textContent || '') &&
      /Auto layout/.test(document.body.textContent || '') &&
      /Typography/.test(document.body.textContent || '') &&
      /Lock ratio/.test(document.body.textContent || '') &&
      /Font family/.test(document.body.textContent || '') &&
      /Vertical align/.test(document.body.textContent || '') &&
      /Paragraph spacing/.test(document.body.textContent || '') &&
      /Letter spacing/.test(document.body.textContent || '') &&
      /Decoration/.test(document.body.textContent || '') &&
      /Truncation/.test(document.body.textContent || '') &&
      /Layer effects/.test(document.body.textContent || '') &&
      /Fill layer/.test(document.body.textContent || '') &&
      /Variables & styles/.test(document.body.textContent || '') &&
      /State preview/.test(document.body.textContent || '') &&
      /Background blur/.test(document.body.textContent || ''),
    null,
    { timeout: 15000 },
  );
  capturedScreenshots.componentSelection = await capture(page, screenshotPaths.componentSelection);
  await page.locator('.settings-fill-stack input[aria-label="Fill angle"]').fill('45');
  await page.locator('.settings-fill-stack input[aria-label="Fill angle"]').dispatchEvent('change');
  await page.locator('.settings-fill-stack input[aria-label="Fill opacity"]').fill('56');
  await page
    .locator('.settings-fill-stack input[aria-label="Fill opacity"]')
    .dispatchEvent('change');
  await page.locator('.settings-fill-stack button[aria-pressed="true"]').click();
  await page.locator('.settings-effect-stack input[aria-label="Drop shadow blur"]').fill('18');
  await page
    .locator('.settings-effect-stack input[aria-label="Drop shadow blur"]')
    .dispatchEvent('change');
  await page.locator('.settings-effect-stack input[aria-label="Layer opacity"]').fill('82');
  await page
    .locator('.settings-effect-stack input[aria-label="Layer opacity"]')
    .dispatchEvent('change');
  await page
    .locator('.settings-effect-stack select[aria-label="Blend mode"]')
    .selectOption('multiply');
  await page.locator('.settings-effect-stack input[aria-label="Background blur"]').fill('6');
  await page
    .locator('.settings-effect-stack input[aria-label="Background blur"]')
    .dispatchEvent('change');
  await page.locator('.settings-position-stack button').filter({ hasText: 'Lock ratio' }).click();
  const sizeWidthInput = page.locator('.settings-position-stack input[aria-label="W"]');
  await sizeWidthInput.fill('1120');
  await sizeWidthInput.dispatchEvent('change');
  await page.locator('.settings-position-stack input[aria-label="X"]').fill('12');
  await page.locator('.settings-position-stack input[aria-label="X"]').dispatchEvent('change');
  await page.locator('.settings-position-stack input[aria-label="Y"]').fill('-8');
  await page.locator('.settings-position-stack input[aria-label="Y"]').dispatchEvent('change');
  await page.locator('.settings-position-stack input[aria-label="Rotate deg"]').fill('6');
  await page
    .locator('.settings-position-stack input[aria-label="Rotate deg"]')
    .dispatchEvent('change');
  await page.locator('.settings-position-layer button').filter({ hasText: 'Front' }).click();
  await page.locator('.settings-auto-layout-stack input[aria-label="Row height"]').fill('36');
  await page
    .locator('.settings-auto-layout-stack input[aria-label="Row height"]')
    .dispatchEvent('change');
  await page.locator('.settings-auto-layout-stack input[aria-label="Padding T"]').fill('2');
  await page
    .locator('.settings-auto-layout-stack input[aria-label="Padding T"]')
    .dispatchEvent('change');
  await page.locator('.settings-auto-layout-stack input[aria-label="Padding R"]').fill('8');
  await page
    .locator('.settings-auto-layout-stack input[aria-label="Padding R"]')
    .dispatchEvent('change');
  await page.locator('.settings-auto-layout-stack input[aria-label="Padding B"]').fill('4');
  await page
    .locator('.settings-auto-layout-stack input[aria-label="Padding B"]')
    .dispatchEvent('change');
  await page.locator('.settings-auto-layout-stack input[aria-label="Padding L"]').fill('10');
  await page
    .locator('.settings-auto-layout-stack input[aria-label="Padding L"]')
    .dispatchEvent('change');
  await page.locator('.settings-auto-layout-alignment button[aria-label="Alignment RB"]').click();
  await page
    .locator('.settings-typography-stack select[aria-label="Font family"]')
    .selectOption('var(--font-mono)');
  await page.locator('.settings-typography-stack select[aria-label="Weight"]').selectOption('680');
  await page.locator('.settings-typography-stack input[aria-label="Line height"]').fill('1.35');
  await page
    .locator('.settings-typography-stack input[aria-label="Line height"]')
    .dispatchEvent('change');
  await page.locator('.settings-typography-stack input[aria-label="Paragraph spacing"]').fill('4');
  await page
    .locator('.settings-typography-stack input[aria-label="Paragraph spacing"]')
    .dispatchEvent('change');
  await page.locator('.settings-typography-stack input[aria-label="Letter spacing"]').fill('0.35');
  await page
    .locator('.settings-typography-stack input[aria-label="Letter spacing"]')
    .dispatchEvent('change');
  await page
    .locator('.settings-typography-segment[aria-label="Vertical align"] button')
    .filter({ hasText: 'Bottom' })
    .click();
  await page
    .locator('.settings-typography-segment[aria-label="Decoration"] button')
    .filter({ hasText: 'Underline' })
    .click();
  await page
    .locator('.settings-typography-stack select[aria-label="Truncation"]')
    .selectOption('wrap');
  await page.waitForTimeout(250);
  const strokeSideButton = page
    .locator('.settings-stroke-stack .settings-stroke-side button')
    .filter({ hasText: 'All' });
  await strokeSideButton.click();
  const dashInput = page.locator('.settings-stroke-stack input[aria-label="Dash / gap dash"]');
  await dashInput.fill('3');
  await dashInput.dispatchEvent('change');
  const gapInput = page.locator('.settings-stroke-stack input[aria-label="Dash / gap gap"]');
  await gapInput.fill('2');
  await gapInput.dispatchEvent('change');
  await page
    .locator('.settings-stroke-segment-group[aria-label="Stroke position"] button')
    .filter({ hasText: 'Outside' })
    .click();
  await page
    .locator('.settings-stroke-segment-group[aria-label="Join"] button')
    .filter({ hasText: 'Miter' })
    .click();
  await page
    .locator('.settings-stroke-segment-group[aria-label="Cap"] button')
    .filter({ hasText: 'Round' })
    .click();
  await page.locator('.settings-state-stack button').filter({ hasText: 'Active' }).click();
  await page.waitForTimeout(250);
  capturedScreenshots.statePreview = await capture(page, screenshotPaths.statePreview);

  const strokeResult = await page.evaluate(() => {
    const text = document.body.textContent || '';
    return {
      lockRatioVisible: /Lock ratio/.test(text),
      positionStackVisible: Boolean(document.querySelector('.settings-position-stack')),
      autoLayoutStackVisible: Boolean(document.querySelector('.settings-auto-layout-stack')),
      typographyStackVisible: Boolean(document.querySelector('.settings-typography-stack')),
      typographyControlsVisible:
        /Letter spacing/.test(text) &&
        /Decoration/.test(text) &&
        /Truncation/.test(text) &&
        /Font family/.test(text) &&
        /Vertical align/.test(text) &&
        /Paragraph spacing/.test(text),
      effectStackVisible: Boolean(document.querySelector('.settings-effect-stack')),
      fillStackVisible: Boolean(document.querySelector('.settings-fill-stack')),
      strokeStackVisible: Boolean(document.querySelector('.settings-stroke-stack')),
      variablesStackVisible: Boolean(document.querySelector('.settings-variables-stack')),
      stateStackVisible: Boolean(document.querySelector('.settings-state-stack')),
      strokeSideVisible: Boolean(document.querySelector('.settings-stroke-side')),
      strokePreviewVisible: Boolean(document.querySelector('.settings-stroke-preview')),
      stateControlsVisible:
        /State preview/.test(text) &&
        /Default/.test(text) &&
        /Hover/.test(text) &&
        /Active/.test(text) &&
        /Selected/.test(text) &&
        /Disabled/.test(text),
      stateInternalsHidden:
        !text.includes('module-state-preview') && !text.includes('data-preview-state'),
      variablesControlsVisible:
        /Variables & styles/.test(text) &&
        /Surface/.test(text) &&
        /Type/.test(text) &&
        /Effect/.test(text) &&
        /Spacing/.test(text) &&
        /Color style/.test(text) &&
        /Text style/.test(text) &&
        /Effect style/.test(text) &&
        /Layout style/.test(text),
      variablesInternalsHidden:
        !text.includes('module-token-surface') &&
        !text.includes('module-token-type-size') &&
        !text.includes('module-token-effect-shadow') &&
        !text.includes('module-token-cell-spacing') &&
        !text.includes('tokenPath') &&
        !text.includes('--module-panel-surface') &&
        !text.includes('--module-table-cell-padding-x'),
      strokeControlsVisible:
        /Stroke layer/.test(text) &&
        /Color/.test(text) &&
        /Weight/.test(text) &&
        /Style/.test(text) &&
        /Position/.test(text) &&
        /Join/.test(text) &&
        /Cap/.test(text) &&
        /Dash/.test(text) &&
        /Gap/.test(text),
      strokeInternalsHidden:
        !text.includes('module-stroke-selected-color') &&
        !text.includes('module-stroke-weight') &&
        !text.includes('module-stroke-style') &&
        !text.includes('module-stroke-side') &&
        !text.includes('module-stroke-dash-gap') &&
        !text.includes('data-stroke-side') &&
        !text.includes('--module-table-selected-row-border-style') &&
        !text.includes('--module-table-selected-row-dash'),
      effectInternalsHidden:
        !text.includes('module-effects-opacity') &&
        !text.includes('module-effects-blend-mode') &&
        !text.includes('module-effects-backdrop-blur') &&
        !text.includes('--module-panel-opacity') &&
        !text.includes('--module-panel-blend-mode') &&
        !text.includes('--module-panel-backdrop-blur'),
      fillInternalsHidden:
        !text.includes('module-fill-selected-row') &&
        !text.includes('module-fill-opacity') &&
        !text.includes('module-fill-visible') &&
        !text.includes('--module-table-selected-row-bg') &&
        !text.includes('--module-table-fill-opacity'),
      positionInternalsHidden:
        !text.includes('module-position-size') &&
        !text.includes('module-position-offset') &&
        !text.includes('module-position-layer-order') &&
        !text.includes('--module-panel-offset-x') &&
        !text.includes('--module-panel-rotation'),
      autoLayoutInternalsHidden:
        !text.includes('module-auto-layout-row-height') &&
        !text.includes('module-auto-layout-cell-padding') &&
        !text.includes('module-auto-layout-alignment') &&
        !text.includes('--module-table-row-height') &&
        !text.includes('--module-table-cell-padding-x'),
      typographyInternalsHidden:
        !text.includes('module-typography-font-family') &&
        !text.includes('module-typography-letter-spacing') &&
        !text.includes('module-typography-truncation') &&
        !text.includes('--module-table-font-family') &&
        !text.includes('--module-table-text-overflow'),
    };
  });
  const strokePreviewApplied = await observerFrame
    .locator("[data-component='module-priority-table']")
    .evaluate(element => ({
      lockRatio: element.getAttribute('data-lock-ratio'),
      side: element.getAttribute('data-stroke-side'),
      pattern: element.getAttribute('data-stroke-pattern'),
      position: element.getAttribute('data-stroke-position'),
      join: element.getAttribute('data-stroke-join'),
      cap: element.getAttribute('data-stroke-cap'),
      previewState: element.getAttribute('data-preview-state'),
      dash: getComputedStyle(element).getPropertyValue('--module-table-selected-row-dash').trim(),
      gap: getComputedStyle(element).getPropertyValue('--module-table-selected-row-gap').trim(),
      style: getComputedStyle(element)
        .getPropertyValue('--module-table-selected-row-border-style')
        .trim(),
      width: element.style.width,
      maxHeight: element.style.maxHeight,
      fontFamilyVariable: getComputedStyle(element)
        .getPropertyValue('--module-table-font-family')
        .trim(),
      headAlignItems: getComputedStyle(element.querySelector('.module-table-head') ?? element)
        .alignItems,
      paragraphSpacing: getComputedStyle(element)
        .getPropertyValue('--module-table-paragraph-spacing')
        .trim(),
      emptyGap: getComputedStyle(element.querySelector('.module-table-empty') ?? element).gap,
      letterSpacing: getComputedStyle(element)
        .getPropertyValue('--module-table-letter-spacing')
        .trim(),
      lineHeight: getComputedStyle(element).getPropertyValue('--module-table-line-height').trim(),
      bodyWeight: getComputedStyle(element)
        .getPropertyValue('--module-table-body-font-weight')
        .trim(),
      rowTextDecoration: getComputedStyle(
        element.querySelector('.module-table-row') ??
          element.querySelector('.module-table-head span') ??
          element,
      ).textDecorationLine,
      cellWhiteSpace: getComputedStyle(
        element.querySelector('.module-table-row > span') ??
          element.querySelector('.module-table-head span') ??
          element,
      ).whiteSpace,
      cellTextOverflow: getComputedStyle(
        element.querySelector('.module-table-row > span') ??
          element.querySelector('.module-table-head span') ??
          element,
      ).textOverflow,
      opacity: getComputedStyle(element).opacity,
      blendMode: getComputedStyle(element).mixBlendMode,
      backdropFilter: getComputedStyle(element).backdropFilter,
      boxShadow: getComputedStyle(element).boxShadow,
      fillVisible: element.getAttribute('data-fill-visible'),
      fillOpacityVariable: getComputedStyle(element)
        .getPropertyValue('--module-table-fill-opacity')
        .trim(),
      layerOrder: element.getAttribute('data-layer-order'),
      offsetX: getComputedStyle(element).getPropertyValue('--module-panel-offset-x').trim(),
      offsetY: getComputedStyle(element).getPropertyValue('--module-panel-offset-y').trim(),
      rotation: getComputedStyle(element).getPropertyValue('--module-panel-rotation').trim(),
      transform: getComputedStyle(element).transform,
      rowHeight: getComputedStyle(element).getPropertyValue('--module-table-row-height').trim(),
      paddingY: getComputedStyle(element).getPropertyValue('--module-table-cell-padding-y').trim(),
      paddingX: getComputedStyle(element).getPropertyValue('--module-table-cell-padding-x').trim(),
      layoutAlign: element.getAttribute('data-layout-align'),
      textAlignVariable: getComputedStyle(element)
        .getPropertyValue('--module-table-text-align')
        .trim(),
      computedTextAlign: getComputedStyle(element.querySelector('.module-identity-cell') ?? element)
        .textAlign,
      selectedRowOpacity: getComputedStyle(element.querySelector('.module-table-row') ?? element)
        .opacity,
      selectedRowBackgroundColor: getComputedStyle(
        element.querySelector('.module-table-row') ?? element,
      ).backgroundColor,
      selectedRowBackgroundImage: getComputedStyle(
        element.querySelector('.module-table-row') ?? element,
      ).backgroundImage,
      activeRowTransform: getComputedStyle(element.querySelector('.module-table-row') ?? element)
        .transform,
      inset: getComputedStyle(element)
        .getPropertyValue('--module-table-stroke-overlay-inset')
        .trim(),
      radius: getComputedStyle(element)
        .getPropertyValue('--module-table-stroke-overlay-radius')
        .trim(),
      capRadius: getComputedStyle(element)
        .getPropertyValue('--module-table-stroke-cap-radius')
        .trim(),
      overlay: getComputedStyle(element, '::after').backgroundImage,
    }));

  assert(strokeResult.lockRatioVisible, 'Lock ratio control is not visible in Position & Size.');
  assert(strokeResult.positionStackVisible, 'Dedicated position and size stack is not visible.');
  assert(
    strokeResult.positionInternalsHidden,
    'Dedicated position and size stack exposes raw ids or CSS variables.',
  );
  assert(strokeResult.autoLayoutStackVisible, 'Dedicated auto layout stack is not visible.');
  assert(
    strokeResult.autoLayoutInternalsHidden,
    'Dedicated auto layout stack exposes raw ids or CSS variables.',
  );
  assert(strokeResult.typographyStackVisible, 'Dedicated typography stack is not visible.');
  assert(
    strokeResult.typographyInternalsHidden,
    'Dedicated typography stack exposes raw ids or CSS variables.',
  );
  assert(strokeResult.typographyControlsVisible, 'Richer Typography controls are not visible.');
  assert(strokeResult.effectStackVisible, 'Dedicated layer effects stack is not visible.');
  assert(
    strokeResult.effectInternalsHidden,
    'Dedicated layer effects stack exposes raw ids or CSS variables.',
  );
  assert(strokeResult.fillStackVisible, 'Dedicated fill layer stack is not visible.');
  assert(
    strokeResult.fillInternalsHidden,
    'Dedicated fill layer stack exposes raw ids or CSS variables.',
  );
  assert(
    strokeResult.variablesStackVisible,
    'Dedicated variables and styles stack is not visible.',
  );
  assert(strokeResult.variablesControlsVisible, 'Variables and styles controls are not visible.');
  assert(
    strokeResult.variablesInternalsHidden,
    'Variables and styles controls expose raw ids, token paths, or CSS variables.',
  );
  assert(strokeResult.stateStackVisible, 'Dedicated state preview stack is not visible.');
  assert(strokeResult.stateControlsVisible, 'State preview controls are not visible.');
  assert(
    strokeResult.stateInternalsHidden,
    'State preview controls expose raw ids or data attributes.',
  );
  assert(strokeResult.strokeStackVisible, 'Dedicated stroke layer stack is not visible.');
  assert(strokeResult.strokeSideVisible, 'Dedicated stroke side control is not visible.');
  assert(strokeResult.strokePreviewVisible, 'Dedicated stroke pattern preview is not visible.');
  assert(strokeResult.strokeControlsVisible, 'Richer Stroke controls are not visible.');
  assert(
    strokeResult.strokeInternalsHidden,
    'Dedicated stroke controls expose raw ids or CSS variables.',
  );
  assert(
    strokePreviewApplied.side === 'all',
    `Stroke side preview attribute was not applied. Got ${strokePreviewApplied.side ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.lockRatio === 'true',
    `Lock ratio preview attribute was not applied. Got ${strokePreviewApplied.lockRatio ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.width === '1120px',
    `Locked ratio width was not applied. Got ${strokePreviewApplied.width || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.maxHeight === '640px',
    `Locked ratio height was not derived from width. Got ${strokePreviewApplied.maxHeight || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.layerOrder === 'front',
    `Layer order preview attribute was not applied. Got ${strokePreviewApplied.layerOrder ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.offsetX === '12px',
    `Position X preview variable was not applied. Got ${strokePreviewApplied.offsetX || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.offsetY === '-8px',
    `Position Y preview variable was not applied. Got ${strokePreviewApplied.offsetY || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.rotation === '6deg',
    `Rotation preview variable was not applied. Got ${strokePreviewApplied.rotation || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.transform !== 'none',
    'Position/rotation transform was not reflected in computed style.',
  );
  assert(
    strokePreviewApplied.rowHeight === '36px',
    `Auto layout row height was not applied. Got ${strokePreviewApplied.rowHeight || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.paddingY === '3px',
    `Auto layout vertical padding was not applied. Got ${strokePreviewApplied.paddingY || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.paddingX === '9px',
    `Auto layout horizontal padding was not applied. Got ${strokePreviewApplied.paddingX || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.layoutAlign === 'right-bottom',
    `Auto layout alignment attribute was not applied. Got ${strokePreviewApplied.layoutAlign ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.textAlignVariable === 'right',
    `Auto layout text alignment variable was not reflected. Got ${strokePreviewApplied.textAlignVariable || '(empty)'}.`,
  );
  assert(
    /JetBrains Mono|ui-monospace|monospace/.test(strokePreviewApplied.fontFamilyVariable),
    `Font family preview was not applied. Got ${strokePreviewApplied.fontFamilyVariable || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.headAlignItems === 'end',
    `Vertical align preview was not applied. Got ${strokePreviewApplied.headAlignItems || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.paragraphSpacing === '4px',
    `Paragraph spacing preview variable was not applied. Got ${strokePreviewApplied.paragraphSpacing || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.emptyGap === '4px',
    `Paragraph spacing preview was not reflected in the visible empty state. Got ${strokePreviewApplied.emptyGap || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.letterSpacing === '0.35px',
    `Letter spacing preview was not applied. Got ${strokePreviewApplied.letterSpacing || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.lineHeight === '1.35',
    `Line height preview was not applied. Got ${strokePreviewApplied.lineHeight || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.bodyWeight === '680',
    `Font weight preview was not applied. Got ${strokePreviewApplied.bodyWeight || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.rowTextDecoration.includes('underline'),
    `Decoration preview was not applied. Got ${strokePreviewApplied.rowTextDecoration || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.cellWhiteSpace === 'normal',
    `Truncation wrap white-space was not applied. Got ${strokePreviewApplied.cellWhiteSpace || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.cellTextOverflow === 'clip',
    `Truncation wrap text-overflow was not applied. Got ${strokePreviewApplied.cellTextOverflow || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.opacity === '0.82',
    `Layer opacity preview was not applied. Got ${strokePreviewApplied.opacity || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.blendMode === 'multiply',
    `Blend mode preview was not applied. Got ${strokePreviewApplied.blendMode || '(empty)'}.`,
  );
  assert(
    /6px/.test(strokePreviewApplied.backdropFilter),
    `Background blur preview was not applied. Got ${strokePreviewApplied.backdropFilter || '(empty)'}.`,
  );
  assert(
    /18px/.test(strokePreviewApplied.boxShadow),
    `Drop shadow preview was not applied. Got ${strokePreviewApplied.boxShadow || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.fillVisible === 'false',
    `Fill visibility preview attribute was not applied. Got ${strokePreviewApplied.fillVisible ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.fillOpacityVariable === '0.56',
    `Fill opacity preview variable was not applied. Got ${strokePreviewApplied.fillOpacityVariable || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.selectedRowBackgroundColor === 'rgba(0, 0, 0, 0)' ||
      strokePreviewApplied.selectedRowBackgroundImage === 'none',
    `Fill visibility did not clear the selected row background. Got ${strokePreviewApplied.selectedRowBackgroundColor} / ${strokePreviewApplied.selectedRowBackgroundImage}.`,
  );
  assert(
    strokePreviewApplied.pattern === 'custom',
    `Custom stroke pattern attribute was not applied. Got ${strokePreviewApplied.pattern ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.position === 'outside',
    `Stroke position preview attribute was not applied. Got ${strokePreviewApplied.position ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.join === 'miter',
    `Stroke join preview attribute was not applied. Got ${strokePreviewApplied.join ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.cap === 'round',
    `Stroke cap preview attribute was not applied. Got ${strokePreviewApplied.cap ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.previewState === 'active',
    `Active preview state was not applied for stroke overlay. Got ${strokePreviewApplied.previewState ?? '(missing)'}.`,
  );
  assert(
    strokePreviewApplied.activeRowTransform !== 'none',
    'Active preview state did not move the preview row.',
  );
  assert(
    strokePreviewApplied.dash === '3px',
    `Stroke dash preview variable was not applied. Got ${strokePreviewApplied.dash || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.gap === '2px',
    `Stroke gap preview variable was not applied. Got ${strokePreviewApplied.gap || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.style === 'dashed',
    `Stroke style preview was not derived from dash/gap. Got ${strokePreviewApplied.style || '(empty)'}.`,
  );
  assert(
    /^-/.test(strokePreviewApplied.inset) || /\*\s*-1/.test(strokePreviewApplied.inset),
    `Outside stroke inset was not reflected in preview variables. Got ${strokePreviewApplied.inset || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.radius === '0px',
    `Miter join radius was not reflected in preview variables. Got ${strokePreviewApplied.radius || '(empty)'}.`,
  );
  assert(
    strokePreviewApplied.capRadius === '999px',
    `Round cap radius was not reflected in preview variables. Got ${strokePreviewApplied.capRadius || '(empty)'}.`,
  );
  assert(
    /repeating-linear-gradient/.test(strokePreviewApplied.overlay),
    `Custom stroke overlay was not rendered. Got ${strokePreviewApplied.overlay || '(empty)'}.`,
  );

  await page.waitForFunction(
    () =>
      /컴포넌트 속성|Component Properties|Density|Tone|Hide rank/.test(
        document.body.textContent || '',
      ),
    null,
    { timeout: 10000 },
  );
  await page.locator('.settings-variant-property button').filter({ hasText: 'Compact' }).click();
  await page.locator('.settings-variant-property button').filter({ hasText: 'Audit' }).click();
  await page.locator('.settings-row').filter({ hasText: 'Hide rank' }).locator('button').click();
  await page
    .locator('.settings-row')
    .filter({ hasText: 'Emphasize selection' })
    .locator('button')
    .click();
  await page.waitForTimeout(250);
  capturedScreenshots.variantPreview = await capture(page, screenshotPaths.variantPreview);

  const componentPropertyResult = await page.evaluate(() => {
    const text = document.body.textContent || '';
    return {
      variantPropertyVisible: Boolean(document.querySelector('.settings-variant-property')),
      componentPropertiesVisible: /컴포넌트 속성|Density|Tone|Hide rank|Emphasize selection/.test(
        text,
      ),
      componentPropertyInternalsHidden:
        !text.includes('module-component-density') &&
        !text.includes('module-component-tone') &&
        !text.includes('module-component-hide-rank') &&
        !text.includes('data-component-tone') &&
        !text.includes('data-hide-rank'),
    };
  });
  const componentPropertyPreviewApplied = await observerFrame
    .locator("[data-component='module-priority-table']")
    .evaluate(element => {
      const head = element.querySelector('.module-table-head');
      const computed = getComputedStyle(element);
      return {
        density: element.getAttribute('data-density'),
        tone: element.getAttribute('data-component-tone'),
        hideRank: element.getAttribute('data-hide-rank'),
        emphasizeSelection: element.getAttribute('data-emphasize-selection'),
        rowHeightVariable: computed.getPropertyValue('--module-table-row-height').trim(),
        gridFirstTrack: head ? getComputedStyle(head).gridTemplateColumns.split(' ')[0] : '',
      };
    });

  assert(
    componentPropertyResult.variantPropertyVisible,
    'Dedicated variant property control is not visible.',
  );
  assert(
    componentPropertyResult.componentPropertiesVisible,
    'Component Properties controls are not visible.',
  );
  assert(
    componentPropertyResult.componentPropertyInternalsHidden,
    'Component Properties controls expose raw ids or data attributes.',
  );
  assert(
    componentPropertyPreviewApplied.density === 'compact',
    `Density preview attribute was not applied. Got ${componentPropertyPreviewApplied.density ?? '(missing)'}.`,
  );
  assert(
    componentPropertyPreviewApplied.tone === 'audit',
    `Tone preview attribute was not applied. Got ${componentPropertyPreviewApplied.tone ?? '(missing)'}.`,
  );
  assert(
    componentPropertyPreviewApplied.hideRank === 'true',
    `Hide rank preview attribute was not applied. Got ${componentPropertyPreviewApplied.hideRank ?? '(missing)'}.`,
  );
  assert(
    componentPropertyPreviewApplied.emphasizeSelection === 'true',
    `Emphasize selection preview attribute was not applied. Got ${componentPropertyPreviewApplied.emphasizeSelection ?? '(missing)'}.`,
  );
  assert(
    componentPropertyPreviewApplied.rowHeightVariable === '28px',
    `Density compact row height was not applied. Got ${componentPropertyPreviewApplied.rowHeightVariable || '(empty)'}.`,
  );
  assert(
    componentPropertyPreviewApplied.gridFirstTrack === '0px',
    `Hide rank grid track was not applied. Got ${componentPropertyPreviewApplied.gridFirstTrack || '(empty)'}.`,
  );

  capturedScreenshots.final = await capture(page, screenshotPaths.final);

  const report = {
    schemaVersion: 'design-editor/figma-settings-dedicated-controls-smoke/v1',
    id: `figma-settings-dedicated-controls-smoke-${runId}`,
    runId,
    url,
    status: 'pass',
    generatedAt: new Date().toISOString(),
    result: {
      ...result,
      ...strokeResult,
      strokePreviewApplied,
      ...componentPropertyResult,
      componentPropertyPreviewApplied,
      screenshotPath: path.relative(repoRoot, screenshotPath),
      screenshotPaths: capturedScreenshots,
    },
    notes: [
      'This smoke verifies that real preview target selections render dedicated Figma-informed Radius, TokenPicker, Variables & Styles, Stroke, Fill, Effects, Typography, Auto Layout, Position & Size, and Component Properties controls.',
      'It captures default, text selection, component selection, state preview, variant preview, and final screenshots so Phase 8 visual evidence is reviewable outside the browser session.',
      'It intentionally avoids AI variant generation so settings-control evidence is not coupled to queue/provider state.',
      'The default UI must expose public design labels while hiding tokenPath, sourceAdapter, CSS variable names, and raw property ids.',
    ],
  };

  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    `figma settings dedicated controls smoke exported: ${path.relative(repoRoot, reportPath)}`,
  );
} finally {
  await browser.close();
}
