import type { AgentToolResult } from '../../../application/tool-runtime/index.js';
import {
  openRuntimeNetworkEgressProxy,
} from './runtime-network-egress-proxy.js';
import type {
  RuntimeNetworkEgressProxy,
} from './runtime-network-egress-proxy.js';

const BROWSER_FETCH_TIMEOUT_MS = 20_000;
const MAX_BROWSER_FETCH_BYTES = 120_000;
const BROWSER_CLEANUP_TIMEOUT_MS = 2_000;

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
  route(
    pattern: string,
    handler: (route: PlaywrightRouteLike) => Promise<void>,
  ): Promise<void>;
  routeWebSocket?(
    pattern: string,
    handler: (route: PlaywrightWebSocketRouteLike) => Promise<void>,
  ): Promise<void>;
  newPage(): Promise<PlaywrightPageLike>;
  close(): Promise<void>;
}

interface PlaywrightWebSocketRouteLike {
  close(options?: { readonly code?: number; readonly reason?: string }): Promise<void>;
}

interface PlaywrightRouteLike {
  request(): {
    url(): string;
  };
  continue(): Promise<void>;
  abort(errorCode?: string): Promise<void>;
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

interface BrowserFetchOptions {
  readonly loadPlaywright?: () => Promise<PlaywrightLike>;
  readonly openProxy?: (
    url: string,
  ) => Promise<RuntimeNetworkEgressProxy>;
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

async function gotoRenderedPage(
  page: PlaywrightPageLike,
  url: string,
  blocked: () => boolean,
): Promise<void> {
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: BROWSER_FETCH_TIMEOUT_MS });
  } catch {
    if (blocked()) throw new Error('runtime_browser_fetch_blocked');
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: BROWSER_FETCH_TIMEOUT_MS });
  }
  if (blocked()) throw new Error('runtime_browser_fetch_blocked');
}

async function readBodyText(page: PlaywrightPageLike): Promise<string> {
  try {
    return await page.locator('body').innerText({ timeout: 5_000 });
  } catch {
    return await page.textContent('body', { timeout: 5_000 }) ?? '';
  }
}

async function boundedCleanup(action: () => Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      Promise.resolve().then(action).catch(() => undefined),
      new Promise<void>(resolve => {
        timer = setTimeout(resolve, BROWSER_CLEANUP_TIMEOUT_MS);
        timer.unref?.();
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function fetchUrlWithBrowser(
  url: string,
  options: BrowserFetchOptions = {},
): Promise<AgentToolResult> {
  let browser: PlaywrightBrowserLike | undefined;
  let context: PlaywrightContextLike | undefined;
  let proxy: RuntimeNetworkEgressProxy | undefined;
  let blocked = false;

  try {
    proxy = await (options.openProxy ?? openRuntimeNetworkEgressProxy)(url);
    const activeProxy = proxy;
    const { chromium } = await (options.loadPlaywright ?? loadPlaywright)();
    browser = await chromium.launch({ headless: true });
    context = await browser.newContext({
      locale: 'ko-KR',
      userAgent: 'Collab-Agent/1.0 Playwright',
      viewport: { width: 1280, height: 900 },
      proxy: {
        server: proxy.authority.serverUrl,
        bypass: '',
      },
      serviceWorkers: 'block',
    });

    await context.route('**/*', async route => {
      const requestUrl = route.request().url();
      let protocol: string;
      try {
        protocol = new URL(requestUrl).protocol;
      } catch {
        blocked = true;
        await route.abort('blockedbyclient');
        return;
      }
      if (protocol === 'about:' || protocol === 'data:' || protocol === 'blob:') {
        await route.continue();
        return;
      }
      if (protocol !== 'http:' && protocol !== 'https:') {
        blocked = true;
        await route.abort('blockedbyclient');
        return;
      }
      try {
        await activeProxy.observeUrl(requestUrl);
        await route.continue();
      } catch {
        blocked = true;
        await route.abort('blockedbyclient');
      }
    });
    if (typeof context.routeWebSocket !== 'function') {
      throw new Error('runtime_browser_fetch_blocked');
    }
    await context.routeWebSocket('**/*', async route => {
      blocked = true;
      await route.close({
        code: 1008,
        reason: 'runtime_network_scheme_blocked',
      }).catch(() => undefined);
    });
    const page = await context.newPage();
    await gotoRenderedPage(
      page,
      url,
      () => blocked || Boolean(activeProxy.failure()),
    );
    if (activeProxy.failure()) throw activeProxy.failure();

    const renderedUrl = page.url();
    if (!activeProxy.hasObservedUrl(renderedUrl)) {
      throw new Error('runtime_browser_fetch_blocked');
    }
    if (blocked || activeProxy.failure()) {
      throw activeProxy.failure() ?? new Error('runtime_browser_fetch_blocked');
    }
    const [title, bodyText] = await Promise.all([
      page.title().catch(() => ''),
      readBodyText(page),
    ]);
    if (blocked || activeProxy.failure()) {
      throw activeProxy.failure() ?? new Error('runtime_browser_fetch_blocked');
    }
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
  } catch {
    return {
      toolName: 'playwright',
      capability: 'browser.fetch',
      status: 'failed',
      target: url,
      summary: 'Collab Runtime의 browser.fetch 어댑터가 페이지를 렌더링하지 못했습니다.',
      error: 'runtime_browser_fetch_failed',
    };
  } finally {
    await Promise.allSettled([
      boundedCleanup(() => context?.close() ?? Promise.resolve()),
      boundedCleanup(() => browser?.close() ?? Promise.resolve()),
      boundedCleanup(() => proxy?.close() ?? Promise.resolve()),
    ]);
  }
}
