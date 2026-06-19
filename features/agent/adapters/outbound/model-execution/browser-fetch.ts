import type { AgentToolResult } from '../../../application/tool-runtime/index.js';

const BROWSER_FETCH_TIMEOUT_MS = 20_000;
const MAX_BROWSER_FETCH_BYTES = 120_000;

interface PlaywrightPageLike {
  goto(url: string, options: Record<string, unknown>): Promise<unknown>;
  title(): Promise<string>;
  url(): string;
  locator(selector: string): {
    innerText(options?: Record<string, unknown>): Promise<string>;
  };
  textContent(selector: string, options?: Record<string, unknown>): Promise<string | null>;
}

interface PlaywrightContextLike {
  newPage(): Promise<PlaywrightPageLike>;
  close(): Promise<void>;
}

interface PlaywrightBrowserLike {
  newContext(options?: Record<string, unknown>): Promise<PlaywrightContextLike>;
  close(): Promise<void>;
}

interface PlaywrightLike {
  chromium: {
    launch(options?: Record<string, unknown>): Promise<PlaywrightBrowserLike>;
  };
}

const importModule = new Function('specifier', 'return import(specifier)') as (
  specifier: string,
) => Promise<PlaywrightLike>;

function compactText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

async function loadPlaywright(): Promise<PlaywrightLike> {
  try {
    return await importModule('playwright');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Playwright를 불러오지 못했습니다. browser.fetch를 사용하려면 playwright 패키지와 브라우저가 설치되어 있어야 합니다. (${message})`);
  }
}

async function gotoRenderedPage(page: PlaywrightPageLike, url: string): Promise<void> {
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: BROWSER_FETCH_TIMEOUT_MS });
  } catch {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: BROWSER_FETCH_TIMEOUT_MS });
  }
}

async function readBodyText(page: PlaywrightPageLike): Promise<string> {
  try {
    return await page.locator('body').innerText({ timeout: 5_000 });
  } catch {
    return await page.textContent('body', { timeout: 5_000 }) ?? '';
  }
}

export async function fetchUrlWithBrowser(url: string): Promise<AgentToolResult> {
  let browser: PlaywrightBrowserLike | undefined;
  let context: PlaywrightContextLike | undefined;

  try {
    const { chromium } = await loadPlaywright();
    browser = await chromium.launch({ headless: true });
    context = await browser.newContext({
      locale: 'ko-KR',
      userAgent: 'Collab-Agent/1.0 Playwright',
      viewport: { width: 1280, height: 900 },
    });

    const page = await context.newPage();
    await gotoRenderedPage(page, url);

    const [title, bodyText] = await Promise.all([
      page.title().catch(() => ''),
      readBodyText(page),
    ]);
    const renderedUrl = page.url();
    const content = compactText([
      title ? `title: ${title}` : '',
      renderedUrl && renderedUrl !== url ? `renderedUrl: ${renderedUrl}` : '',
      bodyText,
    ].filter(Boolean).join('\n'));

    return {
      toolName: 'playwright',
      capability: 'browser.fetch',
      status: content ? 'success' : 'partial',
      target: url,
      summary: content
        ? 'Playwright headless Chromium으로 페이지를 렌더링하고 본문 텍스트를 추출했습니다.'
        : '브라우저 렌더링은 완료됐지만 읽을 수 있는 본문 텍스트가 비어 있습니다.',
      content: content.slice(0, MAX_BROWSER_FETCH_BYTES) || undefined,
    };
  } catch (err) {
    return {
      toolName: 'playwright',
      capability: 'browser.fetch',
      status: 'failed',
      target: url,
      summary: 'Collab Runtime의 browser.fetch 어댑터가 페이지를 렌더링하지 못했습니다.',
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    await context?.close().catch(() => undefined);
    await browser?.close().catch(() => undefined);
  }
}
