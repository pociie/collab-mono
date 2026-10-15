#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const valueAfter = name => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
};
const htmlPath = valueAfter('--html');
const pdfPath = valueAfter('--pdf');
const textPath = valueAfter('--text');
const renderDir = valueAfter('--render-dir');
const profilePath = valueAfter('--profile');

if (!htmlPath || !pdfPath || !textPath || !profilePath) {
  console.error('usage: render_job_application_report_pdf.mjs --html <runtime-source.html> --pdf <final-report.pdf> --text <runtime-extract.txt> --profile <five-set-pdf-profile.json> [--render-dir <dir>]');
  process.exit(2);
}
if (path.extname(htmlPath).toLowerCase() !== '.html') {
  console.error('render contract: --html must be an internal .html render source');
  process.exit(2);
}
if (path.extname(pdfPath).toLowerCase() !== '.pdf') {
  console.error('render contract: --pdf must target a .pdf final report');
  process.exit(2);
}
if (path.extname(textPath).toLowerCase() !== '.txt') {
  console.error('render contract: --text must target a .txt runtime extract');
  process.exit(2);
}

const mkdirFor = file => fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
mkdirFor(pdfPath);
mkdirFor(textPath);
if (renderDir) fs.mkdirSync(path.resolve(renderDir), { recursive: true });

const profile = JSON.parse(fs.readFileSync(path.resolve(profilePath), 'utf8'));
if (profile.id !== 'profile:job-application:five-set-pdf-report' || profile.final_report?.media_type !== 'application/pdf') {
  console.error('render contract: the mandatory five-set PDF profile is not bound');
  process.exit(2);
}
const publication = profile?.publication || {};
const count = (pattern, value) => (value.match(pattern) || []).length;

function pdfTextStats(buffer) {
  const pdf = buffer.toString('latin1');
  let textStreams = 0;
  let textOperators = 0;
  const flateStreamPattern = /(<<[\s\S]*?>>)\s*stream\r?\n([\s\S]*?)\r?\nendstream/g;
  for (const match of pdf.matchAll(flateStreamPattern)) {
    if (!match[1].includes('/FlateDecode')) continue;
    try {
      const inflated = zlib.inflateSync(Buffer.from(match[2], 'latin1')).toString('latin1');
      const operators = inflated.match(/(?:\bTj\b|\bTJ\b)/g) || [];
      if (/\bBT\b/.test(inflated) && operators.length) {
        textStreams += 1;
        textOperators += operators.length;
      }
    } catch {
      // Image and font streams can also be compressed; non-text streams are ignored.
    }
  }
  return {
    bytes: buffer.byteLength,
    pdfHeader: buffer.subarray(0, 5).toString('ascii') === '%PDF-',
    pageCount: count(/\/Type\s*\/Page\b/g, pdf),
    textStreams,
    textOperators,
    toUnicodeMaps: count(/\/ToUnicode\b/g, pdf)
  };
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1240, height: 1754 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(path.resolve(htmlPath)).href, { waitUntil: 'load' });
await page.evaluate(() => document.fonts?.ready);

const pages = await page.evaluate(() => [...document.querySelectorAll('.page')].map((element, index) => ({
  page: index + 1,
  height: element.clientHeight,
  scrollHeight: element.scrollHeight,
  overflowPx: Math.max(0, element.scrollHeight - element.clientHeight),
  textLength: element.innerText.length
})));
if (!pages.length) throw new Error('The HTML report must contain at least one .page element.');

for (const item of pages) {
  if (renderDir) {
    await page.locator('.page').nth(item.page - 1).screenshot({
      path: path.join(path.resolve(renderDir), `page-${String(item.page).padStart(2, '0')}.png`),
      type: 'png'
    });
  }
}

const text = await page.locator('body').innerText();
fs.writeFileSync(path.resolve(textPath), text + '\n', 'utf8');
await page.pdf({
  path: path.resolve(pdfPath),
  format: 'A4',
  printBackground: true,
  margin: { top: '12mm', right: '14mm', bottom: '13mm', left: '14mm' }
});
await browser.close();

const pdfStats = pdfTextStats(fs.readFileSync(path.resolve(pdfPath)));
const overflowPages = pages.filter(item => item.overflowPx > 2).map(item => item.page);
const pageCountPass = !publication.minimum_pdf_text_streams || pdfStats.pageCount === pages.length;
const publicationPass = overflowPages.length === 0
  && pdfStats.pdfHeader
  && pdfStats.bytes >= (publication.minimum_pdf_bytes || 1)
  && pdfStats.textStreams >= (publication.minimum_pdf_text_streams || 1)
  && pdfStats.textOperators >= (publication.minimum_pdf_text_operators || 1)
  && pdfStats.toUnicodeMaps >= (publication.minimum_pdf_tounicode_maps || 1)
  && pageCountPass;
const receipt = {
  html: path.resolve(htmlPath),
  pdf: path.resolve(pdfPath),
  textExtract: path.resolve(textPath),
  renderDirectory: renderDir ? path.resolve(renderDir) : null,
  pageCount: pages.length,
  pages,
  overflowPages,
  pdf: pdfStats,
  publicationPass,
  status: publicationPass ? 'pass' : 'fail'
};
console.log(JSON.stringify(receipt, null, 2));
if (!publicationPass) process.exitCode = 1;
