#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const require = createRequire(import.meta.url);
const args = process.argv.slice(2);
const valueAfter = name => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : null;
};
const htmlPath = valueAfter('--html');
const pdfPath = valueAfter('--pdf');
const sourceTextPath = valueAfter('--source-text');
const receiptPath = valueAfter('--receipt');
const profilePath = valueAfter('--profile');
const previewDir = valueAfter('--preview-dir');
const actualPdfTextPath = valueAfter('--actual-pdf-text');

if (!htmlPath || !pdfPath || !sourceTextPath || !receiptPath || !profilePath) {
  console.error(
    'usage: render_study_report_pdf.mjs --html <frozen-manuscript.html> --pdf <candidate.pdf> --source-text <html-text-projection.txt> --receipt <render-receipt.json> --profile <report-profile.json> [--preview-dir <dir>] [--actual-pdf-text <qualified-extractor-output.txt>]',
  );
  process.exit(2);
}

const requireExtension = (value, extension, name) => {
  if (path.extname(value).toLowerCase() !== extension)
    throw new Error(`${name} must use the ${extension} extension`);
};
requireExtension(htmlPath, '.html', '--html');
requireExtension(pdfPath, '.pdf', '--pdf');
requireExtension(sourceTextPath, '.txt', '--source-text');
requireExtension(receiptPath, '.json', '--receipt');
if (actualPdfTextPath) requireExtension(actualPdfTextPath, '.txt', '--actual-pdf-text');

const absolute = value => path.resolve(process.cwd(), value);
const mkdirFor = value => fs.mkdirSync(path.dirname(absolute(value)), { recursive: true });
for (const value of [pdfPath, sourceTextPath, receiptPath]) mkdirFor(value);
if (previewDir) fs.mkdirSync(absolute(previewDir), { recursive: true });

const sha256 = bytes => `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`;
const fileDigest = value => sha256(fs.readFileSync(absolute(value)));
const profile = JSON.parse(fs.readFileSync(absolute(profilePath), 'utf8'));
if (
  profile.kind !== 'study-report-production-profile/v1' ||
  profile.production?.mediaType !== 'application/pdf' ||
  profile.production?.derivedArtifact !== true
)
  throw new Error('the bound profile is not a study-report-production-profile/v1 PDF profile');

const stylesheetPath = absolute(profile.production.stylesheetRef);
if (!fs.existsSync(stylesheetPath)) throw new Error('the profile-bound stylesheet does not exist');
const htmlAbsolute = absolute(htmlPath);
const pdfAbsolute = absolute(pdfPath);
const sourceTextAbsolute = absolute(sourceTextPath);
const receiptAbsolute = absolute(receiptPath);

const networkRequests = [];
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1240, height: 1754 },
  deviceScaleFactor: 1,
});
await page.route('**/*', async route => {
  const url = route.request().url();
  if (/^https?:/i.test(url)) {
    networkRequests.push(url);
    await route.abort('blockedbyclient');
    return;
  }
  await route.continue();
});
await page.goto(pathToFileURL(htmlAbsolute).href, { waitUntil: 'load' });
await page.evaluate(() => document.fonts?.ready);

const audit = await page.evaluate(requiredSectionIds => {
  const issues = [];
  const html = document.documentElement;
  const title = document.title.trim();
  const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')];
  const headingLevels = headings.map(item => Number(item.tagName.slice(1)));
  for (let index = 1; index < headingLevels.length; index += 1)
    if (headingLevels[index] > headingLevels[index - 1] + 1)
      issues.push(
        `heading level jumps from h${headingLevels[index - 1]} to h${headingLevels[index]}`,
      );
  if (!title) issues.push('document title is empty');
  if (document.querySelectorAll('h1').length !== 1) issues.push('exactly one h1 is required');
  if (!html.lang) issues.push('html lang is required');
  for (const id of requiredSectionIds)
    if (!document.getElementById(id)) issues.push(`missing required section id ${id}`);

  const stylesheetLinks = [
    ...document.querySelectorAll('link[rel="stylesheet"][data-study-report-style]'),
  ];
  if (stylesheetLinks.length !== 1)
    issues.push(
      'exactly one profile-bound link[rel=stylesheet][data-study-report-style] is required',
    );
  if (document.querySelectorAll('style,[style]').length)
    issues.push('inline style blocks and style attributes are prohibited');

  for (const [index, image] of [...document.images].entries())
    if (!image.alt.trim()) issues.push(`image ${index + 1} lacks non-empty alt text`);
  for (const [index, figure] of [...document.querySelectorAll('figure')].entries()) {
    if (!figure.querySelector('figcaption')) issues.push(`figure ${index + 1} lacks figcaption`);
    if (!figure.querySelector('.long-description,[data-long-description]'))
      issues.push(`figure ${index + 1} lacks a searchable long description`);
  }
  for (const [index, table] of [...document.querySelectorAll('table')].entries()) {
    if (!table.querySelector('caption')) issues.push(`table ${index + 1} lacks caption`);
    if (!table.querySelector('th')) issues.push(`table ${index + 1} lacks header cells`);
  }
  for (const [index, link] of [...document.querySelectorAll('a[href]')].entries()) {
    const text = link.textContent.trim();
    if (!text) issues.push(`link ${index + 1} has no descriptive text`);
    if (/^https?:\/\//i.test(text)) issues.push(`link ${index + 1} exposes a raw URL as its label`);
  }

  const overflow = [...document.querySelectorAll('main,section,pre,table,figure,img')]
    .map((element, index) => ({
      index,
      tag: element.tagName.toLowerCase(),
      id: element.id || null,
      overflowPx: Math.max(0, element.scrollWidth - element.clientWidth),
    }))
    .filter(item => item.overflowPx > 2);
  if (overflow.length) issues.push(`${overflow.length} element(s) have horizontal overflow`);

  const bodyStyle = getComputedStyle(document.body);
  const code = document.querySelector('pre,code');
  const requiredSectionHeadings = Object.fromEntries(
    requiredSectionIds.map(id => {
      const section = document.getElementById(id);
      const heading = section?.matches('h1,h2,h3,h4,h5,h6')
        ? section
        : section?.querySelector('h1,h2,h3,h4,h5,h6');
      return [id, heading?.textContent.trim() || null];
    }),
  );
  return {
    lang: html.lang,
    title,
    h1Count: document.querySelectorAll('h1').length,
    headingCount: headings.length,
    sectionCount: document.querySelectorAll('section').length,
    tableCount: document.querySelectorAll('table').length,
    figureCount: document.querySelectorAll('figure').length,
    codeBlockCount: document.querySelectorAll('pre').length,
    linkCount: document.querySelectorAll('a[href]').length,
    requiredSectionHeadings,
    stylesheetHref: stylesheetLinks[0]?.href || null,
    bodyFontFamily: bodyStyle.fontFamily,
    codeFontFamily: code ? getComputedStyle(code).fontFamily : null,
    overflow,
    issues,
  };
}, profile.manuscript.requiredSectionIds);

const expectedStyleHref = pathToFileURL(stylesheetPath).href;
if (audit.stylesheetHref !== expectedStyleHref)
  audit.issues.push('the manuscript stylesheet link does not match the profile-bound stylesheet');
if (!audit.lang.toLowerCase().startsWith(profile.audience.language.slice(0, 2).toLowerCase()))
  audit.issues.push('the manuscript language does not match the report audience language');
if (networkRequests.length)
  audit.issues.push('external network requests occurred during rendering');

const sourceText = await page.locator('body').innerText();
fs.writeFileSync(sourceTextAbsolute, `${sourceText}\n`, 'utf8');
if (previewDir)
  await page.screenshot({
    path: path.join(absolute(previewDir), 'html-source-preview.png'),
    fullPage: true,
  });

await page.pdf({
  path: pdfAbsolute,
  format: profile.production.pageFormat,
  printBackground: true,
  preferCSSPageSize: true,
  tagged: profile.production.taggedPdfRequired,
  outline: profile.production.documentOutlineRequired,
});
await browser.close();

const pdfBytes = fs.readFileSync(pdfAbsolute);
const pdfLatin = pdfBytes.toString('latin1');
const count = expression => (pdfLatin.match(expression) || []).length;
let textStreams = 0;
let textOperators = 0;
const streamPattern = /(<<[\s\S]*?>>)\s*stream\r?\n([\s\S]*?)\r?\nendstream/g;
for (const match of pdfLatin.matchAll(streamPattern)) {
  if (!match[1].includes('/FlateDecode')) continue;
  try {
    const inflated = zlib.inflateSync(Buffer.from(match[2], 'latin1')).toString('latin1');
    const operators = inflated.match(/(?:\bTj\b|\bTJ\b)/g) || [];
    if (/\bBT\b/.test(inflated) && operators.length) {
      textStreams += 1;
      textOperators += operators.length;
    }
  } catch {
    // Non-text compressed streams are expected.
  }
}
const pdfStats = {
  bytes: pdfBytes.byteLength,
  header: pdfBytes.subarray(0, 5).toString('ascii'),
  pageCount: count(/\/Type\s*\/Page\b/g),
  textStreams,
  textOperators,
  toUnicodeMaps: count(/\/ToUnicode\b/g),
  structureTrees: count(/\/StructTreeRoot\b/g),
  outlines: count(/\/Outlines\b/g),
  linkAnnotations: count(/\/Subtype\s*\/Link\b/g),
  fontObjects: count(/\/Type\s*\/Font\b/g),
  embeddedFiles: count(/\/Type\s*\/EmbeddedFile\b/g),
  javascriptActions: count(/\/(?:JavaScript|JS|Launch|OpenAction)\b/g),
};

const actualPdfTextObserved = Boolean(
  actualPdfTextPath && fs.existsSync(absolute(actualPdfTextPath)),
);
const actualPdfText = actualPdfTextObserved
  ? fs.readFileSync(absolute(actualPdfTextPath), 'utf8')
  : null;
const actualTextMissingSections = actualPdfTextObserved
  ? profile.manuscript.requiredSectionIds.filter(id => {
      const heading = audit.requiredSectionHeadings[id];
      return !heading || !actualPdfText.includes(heading);
    })
  : profile.manuscript.requiredSectionIds;

const deterministicPass =
  audit.issues.length === 0 &&
  pdfStats.header === '%PDF-' &&
  pdfStats.pageCount > 0 &&
  pdfStats.textStreams > 0 &&
  pdfStats.textOperators > 0 &&
  pdfStats.toUnicodeMaps > 0 &&
  pdfStats.structureTrees > 0 &&
  pdfStats.outlines > 0 &&
  pdfStats.embeddedFiles === 0 &&
  pdfStats.javascriptActions === 0;

const receipt = {
  kind: 'external-software-system-study-pdf-render-receipt/v1',
  schemaVersion: 1,
  studyId: profile.studyId,
  requirementRevisionRef: profile.requirementRevisionRef,
  status: deterministicPass ? 'candidate_rendered' : 'failed',
  authorityEffect: 'none',
  subjects: {
    manuscript: { ref: path.relative(process.cwd(), htmlAbsolute), digest: fileDigest(htmlPath) },
    profile: {
      ref: path.relative(process.cwd(), absolute(profilePath)),
      digest: fileDigest(profilePath),
    },
    stylesheet: {
      ref: path.relative(process.cwd(), stylesheetPath),
      digest: fileDigest(profile.production.stylesheetRef),
    },
    pdf: { ref: path.relative(process.cwd(), pdfAbsolute), digest: sha256(pdfBytes) },
    sourceTextProjection: {
      ref: path.relative(process.cwd(), sourceTextAbsolute),
      digest: fileDigest(sourceTextPath),
      actualPdfExtraction: false,
    },
    actualPdfText: actualPdfTextObserved
      ? {
          ref: path.relative(process.cwd(), absolute(actualPdfTextPath)),
          digest: fileDigest(actualPdfTextPath),
          actualPdfExtraction: true,
        }
      : null,
  },
  toolchain: {
    node: process.version,
    playwright: require('playwright/package.json').version,
    chromiumExecutable: path.basename(chromium.executablePath()),
    platform: process.platform,
    architecture: process.arch,
    locale: Intl.DateTimeFormat().resolvedOptions().locale,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  },
  manuscriptAudit: audit,
  networkRequests,
  pdfStats,
  actualPdfTextValidation: {
    observed: actualPdfTextObserved,
    missingSectionHeadingRefs: actualTextMissingSections,
    disposition: actualPdfTextObserved ? 'requires_independent_parity_review' : 'capability_gap',
  },
  deterministicRenderPass: deterministicPass,
  independentValidationRequired: true,
  acceptanceSeparated: true,
  publicationSeparated: true,
  limitations: [
    'the HTML source text projection is not an actual-PDF text extraction',
    'tagged and outlined output does not establish PDF/UA or PDF/A conformance',
    'font embedding, link destinations, reading order, metadata privacy, and actual page visuals require qualified downstream inspection',
    'source-preview screenshots are not actual-PDF page proofs',
  ],
};
fs.writeFileSync(receiptAbsolute, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(receipt, null, 2));
if (!deterministicPass) process.exitCode = 1;
