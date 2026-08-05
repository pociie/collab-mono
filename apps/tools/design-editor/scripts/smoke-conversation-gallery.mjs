import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const args = process.argv.slice(2);
const runId =
  args.find(arg => !arg.startsWith('--') && !arg.startsWith('http')) ||
  '20260727-conversational-variant-slice1';
const baseUrl =
  args.find(arg => arg.startsWith('http')) ||
  process.env.DESIGN_EDITOR_TOOL_URL ||
  'http://127.0.0.1:5180/';
const url = new URL(baseUrl);
url.searchParams.set('galleryFixture', '1');
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const reportPath = path.join(runDir, 'tools-design-editor-conversation-gallery-smoke.json');
const screenshotPath = path.join(runDir, 'tools-design-editor-conversation-gallery-smoke.png');
const mobileScreenshotPath = path.join(
  runDir,
  'tools-design-editor-conversation-gallery-mobile-smoke.png',
);
const displayThemeMatrix = [
  ['light', 'midnight'],
  ['light', 'ivory'],
  ['light', 'sage'],
  ['light', 'rose'],
  ['dark', 'midnight'],
  ['dark', 'ivory'],
  ['dark', 'sage'],
  ['dark', 'aurora'],
  ['dark', 'ember'],
  ['dark', 'cobalt'],
  ['dark', 'rose'],
];
const fontScales = ['compact', 'default', 'comfortable'];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function openFixtureGallery(page) {
  await page.goto(url.toString(), { waitUntil: 'networkidle' });
  await page.waitForSelector('.design-conversation-panel', { timeout: 15000 });
  const galleryButton = page.getByRole('button', { name: /시안 갤러리 열기/ });
  await galleryButton.waitFor({ state: 'visible' });
  assert(await galleryButton.isEnabled(), 'Fixture gallery entry is disabled.');
  await galleryButton.click();
  const dialog = page.locator('dialog.design-concept-dialog[open]');
  await dialog.waitFor({ state: 'visible' });
  return dialog;
}

await mkdir(runDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
try {
  const reactRenderWarnings = [];
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  page.on('console', message => {
    if (message.type() === 'error' && message.text().includes('Cannot update a component')) {
      reactRenderWarnings.push(message.text());
    }
  });
  const dialog = await openFixtureGallery(page);
  await page.screenshot({ path: screenshotPath, fullPage: true });

  const desktop = await page.evaluate(() => {
    const dialog = document.querySelector('dialog.design-concept-dialog');
    const grid = document.querySelector('.design-concept-grid');
    const detailImage = document.querySelector('.design-concept-detail img');
    const rootStyle = getComputedStyle(document.documentElement);
    const dialogRect = dialog?.getBoundingClientRect();
    const gridStyle = grid ? getComputedStyle(grid) : null;
    return {
      nativeModal: dialog instanceof HTMLDialogElement && dialog.open,
      initialFocusOnTitle:
        document.activeElement?.matches('.design-concept-dialog__header h2') ?? false,
      fixtureCardCount: document.querySelectorAll(
        ".design-concept-card[data-provenance='test-fixture']",
      ).length,
      fixtureIsNotProduction:
        document.body.textContent?.includes('생성 결과에 포함되지 않음') ?? false,
      sourceApprovalButtonAbsent: ![...document.querySelectorAll('button')].some(button =>
        /소스 승인|승인/.test(button.textContent ?? ''),
      ),
      boundedFollowUpActionFound: [...document.querySelectorAll('button')].some(
        button => button.textContent?.trim() === '다른 방향 더 보기',
      ),
      displaySystemTokensResolved: [
        '--bg-elev-1',
        '--fg',
        '--border',
        '--primary',
        '--radius-md',
        '--space-4',
      ].every(token => rootStyle.getPropertyValue(token).trim().length > 0),
      dialogWithinContract:
        Boolean(dialogRect) &&
        dialogRect.width <= 1440.5 &&
        dialogRect.width <= window.innerWidth - 47 &&
        dialogRect.height <= 920.5 &&
        dialogRect.height <= window.innerHeight - 47,
      desktopColumnCount: gridStyle?.gridTemplateColumns.split(' ').length ?? 0,
      detailUsesContain: detailImage
        ? getComputedStyle(detailImage).objectFit === 'contain'
        : false,
    };
  });

  const accessibilityMatrix = await page.evaluate(
    async ({ themes, scales }) => {
      const root = document.documentElement;
      const dialog = document.querySelector('dialog.design-concept-dialog');
      const original = {
        theme: root.dataset.theme,
        colorTheme: root.dataset.colorTheme,
        fontScale: root.dataset.fontScale,
      };

      function parseRgb(value) {
        const match = value.match(
          /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/,
        );
        if (!match) throw new Error(`Unsupported computed color: ${value}`);
        return [
          Number(match[1]),
          Number(match[2]),
          Number(match[3]),
          match[4] === undefined ? 1 : Number(match[4]),
        ];
      }

      function resolveToken(token) {
        const probe = document.createElement('span');
        probe.style.color = `var(${token})`;
        probe.style.position = 'fixed';
        probe.style.visibility = 'hidden';
        document.body.append(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        return parseRgb(value);
      }

      function composite([red, green, blue, alpha], [baseRed, baseGreen, baseBlue]) {
        return [
          red * alpha + baseRed * (1 - alpha),
          green * alpha + baseGreen * (1 - alpha),
          blue * alpha + baseBlue * (1 - alpha),
          1,
        ];
      }

      function luminance([red, green, blue]) {
        const linear = [red, green, blue].map(channel => {
          const normalized = channel / 255;
          return normalized <= 0.04045
            ? normalized / 12.92
            : ((normalized + 0.055) / 1.055) ** 2.4;
        });
        return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
      }

      function contrast(foreground, background) {
        const surface = resolveToken('--bg-elev-1');
        const foregroundColor = resolveToken(foreground);
        const backgroundColor = resolveToken(background);
        const composedBackground =
          backgroundColor[3] < 1 ? composite(backgroundColor, surface) : backgroundColor;
        const composedForeground =
          foregroundColor[3] < 1
            ? composite(foregroundColor, composedBackground)
            : foregroundColor;
        const first = luminance(composedForeground);
        const second = luminance(composedBackground);
        return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
      }

      const tokenPairs = [
        ['body', '--fg', '--bg-elev-1', 4.5],
        ['muted', '--fg-muted', '--bg-elev-1', 4.5],
        ['strong', '--fg-strong', '--bg-elev-1', 4.5],
        ['primary-action', '--fg-on-primary', '--design-editor-primary-action', 4.5],
        ['soft-selection', '--primary-soft-fg', '--primary-soft', 4.5],
      ];
      const results = [];

      for (const [theme, colorTheme] of themes) {
        for (const fontScale of scales) {
          root.dataset.theme = theme;
          root.dataset.colorTheme = colorTheme;
          root.dataset.fontScale = fontScale;
          await new Promise(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          const ratios = tokenPairs.map(([name, foreground, background, threshold]) => ({
            name,
            foreground,
            background,
            threshold,
            ratio: Number(contrast(foreground, background).toFixed(2)),
          }));
          const dialogRect = dialog?.getBoundingClientRect();
          results.push({
            theme,
            colorTheme,
            fontScale,
            ratios,
            minimumRatio: Math.min(...ratios.map(item => item.ratio)),
            contrastPass: ratios.every(item => item.ratio >= item.threshold),
            dialogFitsViewport:
              Boolean(dialogRect) &&
              dialogRect.width <= window.innerWidth &&
              dialogRect.height <= window.innerHeight,
            dialogHasNoHorizontalOverflow:
              Boolean(dialog) && dialog.scrollWidth <= dialog.clientWidth + 1,
          });
        }
      }

      if (original.theme) root.dataset.theme = original.theme;
      else delete root.dataset.theme;
      if (original.colorTheme) root.dataset.colorTheme = original.colorTheme;
      else delete root.dataset.colorTheme;
      if (original.fontScale) root.dataset.fontScale = original.fontScale;
      else delete root.dataset.fontScale;

      return results;
    },
    { themes: displayThemeMatrix, scales: fontScales },
  );

  const options = dialog.getByRole('option');
  await options.first().click();
  await options.first().press('ArrowRight');
  const keyboardRovingSelection = (await options.nth(1).getAttribute('aria-selected')) === 'true';
  await dialog
    .getByRole('button', { name: /Shortlist$/ })
    .first()
    .click();
  const shortlistVisible = (await dialog.getByText('Shortlist', { exact: true }).count()) > 0;
  await dialog.getByRole('button', { name: '비교 닫기', exact: true }).click();
  const closeRestoresDialogState = (await page.locator('dialog[open]').count()) === 0;

  const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  mobilePage.on('console', message => {
    if (message.type() === 'error' && message.text().includes('Cannot update a component')) {
      reactRenderWarnings.push(message.text());
    }
  });
  const mobileDialog = await openFixtureGallery(mobilePage);
  await mobilePage.screenshot({ path: mobileScreenshotPath, fullPage: true });
  const mobile = await mobileDialog.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const grid = element.querySelector('.design-concept-grid');
    const columns = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0;
    return {
      fullscreen:
        Math.abs(rect.width - window.innerWidth) <= 1 &&
        Math.abs(rect.height - window.innerHeight) <= 1 &&
        getComputedStyle(element).borderRadius === '0px',
      oneColumn: columns === 1,
      stickyFooter:
        getComputedStyle(element.querySelector('.design-concept-dialog__footer')).position ===
        'sticky',
    };
  });
  await mobilePage.close();

  const result = {
    ...desktop,
    keyboardRovingSelection,
    shortlistVisible,
    closeRestoresDialogState,
    mobileFullscreen: mobile.fullscreen,
    mobileOneColumn: mobile.oneColumn,
    mobileStickyFooter: mobile.stickyFooter,
    accessibilityMatrix,
    accessibilityMatrixCaseCount: accessibilityMatrix.length,
    accessibilityContrastPass: accessibilityMatrix.every(item => item.contrastPass),
    accessibilityLayoutPass: accessibilityMatrix.every(
      item => item.dialogFitsViewport && item.dialogHasNoHorizontalOverflow,
    ),
    reactRenderWarningCount: reactRenderWarnings.length,
  };

  assert(result.nativeModal, 'Concept gallery is not rendered as a native modal dialog.');
  assert(result.initialFocusOnTitle, 'Concept gallery initial focus did not move to the title.');
  assert(result.fixtureCardCount === 2, 'Fixture gallery did not render both isolated fixtures.');
  assert(
    result.fixtureIsNotProduction,
    'Fixture gallery did not label fixtures as non-production.',
  );
  assert(result.sourceApprovalButtonAbsent, 'Gallery exposed source approval as a concept action.');
  assert(result.boundedFollowUpActionFound, 'Gallery did not expose bounded follow-up generation.');
  assert(result.displaySystemTokensResolved, 'Display-system public tokens did not resolve.');
  assert(
    result.dialogWithinContract,
    'Desktop gallery exceeded the 1440x920/48px gutter contract.',
  );
  assert(
    result.desktopColumnCount === 4,
    `Desktop gallery did not use four columns. Got ${result.desktopColumnCount}.`,
  );
  assert(result.detailUsesContain, 'Concept detail image does not preserve its aspect ratio.');
  assert(result.keyboardRovingSelection, 'Gallery arrow-key roving selection failed.');
  assert(result.shortlistVisible, 'Gallery shortlist state was not visible.');
  assert(result.closeRestoresDialogState, 'Gallery did not close cleanly.');
  assert(result.mobileFullscreen, 'Mobile gallery is not full screen.');
  assert(result.mobileOneColumn, 'Mobile gallery is not one column.');
  assert(result.mobileStickyFooter, 'Mobile gallery action footer is not sticky.');
  assert(
    result.accessibilityMatrixCaseCount === displayThemeMatrix.length * fontScales.length,
    `Display accessibility matrix is incomplete. Got ${result.accessibilityMatrixCaseCount}.`,
  );
  assert(
    result.accessibilityContrastPass,
    `A display theme failed the WCAG AA token-pair contrast threshold: ${JSON.stringify(
      result.accessibilityMatrix.filter(item => !item.contrastPass),
    )}`,
  );
  assert(
    result.accessibilityLayoutPass,
    `A display theme/font scale overflowed the gallery: ${JSON.stringify(
      result.accessibilityMatrix.filter(
        item => !item.dialogFitsViewport || !item.dialogHasNoHorizontalOverflow,
      ),
    )}`,
  );
  assert(
    result.reactRenderWarningCount === 0,
    'Gallery emitted a React render-phase update warning.',
  );

  const report = {
    schemaVersion: 'tools-design-editor-conversation-gallery-smoke/v1',
    id: 'tools-design-editor-conversation-gallery-smoke',
    runId,
    url: url.toString(),
    status: 'pass',
    generatedAt: new Date().toISOString(),
    result: {
      ...result,
      screenshotPath: path.relative(repoRoot, screenshotPath),
      mobileScreenshotPath: path.relative(repoRoot, mobileScreenshotPath),
    },
    notes: [
      'UI fixtures are explicitly isolated from production concept counts and actions.',
      'This smoke does not claim that an image provider generated production concepts.',
    ],
  };
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(
    `tools design editor conversation gallery smoke exported: ${path.relative(repoRoot, reportPath)}`,
  );
} finally {
  await browser.close();
}
