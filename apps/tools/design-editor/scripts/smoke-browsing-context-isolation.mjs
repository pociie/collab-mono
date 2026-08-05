import { createServer } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright';

const toolUrl = new URL(process.argv[2] ?? 'http://127.0.0.1:5280/');
const outputFlag = process.argv.indexOf('--output');
const outputPath = outputFlag >= 0 ? process.argv[outputFlag + 1] : undefined;
const binding = 'binding-browser-isolation-abcdef';
const parent = createServer((_request, response) => {
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.end('<button id="open">open</button>');
});
await new Promise(resolveListen => parent.listen(0, '127.0.0.1', resolveListen));
const address = parent.address();
if (!address || typeof address === 'string') throw new Error('parent server did not bind');
const parentOrigin = `http://127.0.0.1:${address.port}`;
toolUrl.searchParams.set('toolSessionBinding', binding);
toolUrl.searchParams.set('launcherOrigin', parentOrigin);
toolUrl.searchParams.set('toolSettings', 'safe-non-secret-fixture');

let browser;
try {
  const headers = await fetch(new URL('/', toolUrl)).then(response => ({
    status: response.status,
    contentSecurityPolicy: response.headers.get('content-security-policy'),
    crossOriginOpenerPolicy: response.headers.get('cross-origin-opener-policy'),
    frameOptions: response.headers.get('x-frame-options'),
    referrerPolicy: response.headers.get('referrer-policy'),
  }));
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const opener = await context.newPage();
  await opener.goto(parentOrigin);
  const popupPromise = opener.waitForEvent('popup');
  await opener.evaluate(url => window.open(url, '_blank'), toolUrl.toString());
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  await popup.waitForTimeout(250);
  const browserEvidence = await popup.evaluate(storageKey => ({
    openerSevered: window.opener === null,
    url: window.location.href,
    bindingInSessionStorage: window.sessionStorage.getItem(storageKey),
  }), 'collab.design-editor.tool-session-binding');
  const result = {
    schemaVersion: 'design-editor/browsing-context-isolation-smoke/v1',
    generatedAt: new Date().toISOString(),
    status:
      headers.status === 200 &&
      headers.crossOriginOpenerPolicy === 'same-origin' &&
      headers.frameOptions === 'DENY' &&
      browserEvidence.openerSevered &&
      browserEvidence.bindingInSessionStorage === binding &&
      !browserEvidence.url.includes('toolSessionBinding=')
        ? 'pass'
        : 'fail',
    headers,
    browser: browserEvidence,
    assertions: {
      dedicatedOrigin: new URL(parentOrigin).origin !== toolUrl.origin,
      openerSevered: browserEvidence.openerSevered,
      bindingRemovedFromShareableUrl: !browserEvidence.url.includes('toolSessionBinding='),
      bindingRetainedOnlyForCurrentTab: browserEvidence.bindingInSessionStorage === binding,
    },
  };
  if (outputPath) {
    const absoluteOutput = resolve(outputPath);
    await mkdir(dirname(absoluteOutput), { recursive: true });
    await writeFile(absoluteOutput, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  }
  console.log(JSON.stringify(result, null, 2));
  if (result.status !== 'pass') process.exitCode = 1;
} finally {
  await browser?.close();
  await new Promise(resolveClose => parent.close(resolveClose));
}
