#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const escapeHtml = value => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

function itemHtml(item, index, showValue) {
  return [
    '<div class="item">',
    `<span class="index">${escapeHtml(item.label || String(index + 1).padStart(2, '0'))}</span>`,
    '<div class="copy">',
    `<strong>${escapeHtml(item.title)}</strong>`,
    `<p>${escapeHtml(item.body)}</p>`,
    '</div>',
    showValue && item.value ? `<span class="value">${escapeHtml(item.value)}</span>` : '',
    '</div>',
  ].join('');
}

function assetHtml(spec) {
  const variant = spec.variant === 'rows' ? 'rows' : 'columns';
  const items = (spec.items || []).map((item, index) => itemHtml(item, index, variant === 'rows')).join('');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}html,body{margin:0;padding:0;background:transparent}
    body{font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#17212b}
    .asset{width:1120px;min-height:${spec.height || 470}px;padding:58px 64px 50px;background:linear-gradient(140deg,#f5f8fc 0%,#fff 70%);border-top:8px solid #102d52}
    .eyebrow{color:#2a5e9e;font-size:16px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
    h1{max-width:900px;margin:12px 0 12px;color:#102d52;font-size:38px;line-height:1.16;letter-spacing:-.045em}
    .summary{max-width:900px;margin:0;color:#586779;font-size:20px;line-height:1.45}
    .items{margin-top:42px;border-top:2px solid #102d52;border-bottom:2px solid #102d52}
    .columns{display:grid;grid-template-columns:repeat(${Math.max(1, (spec.items || []).length)},1fr)}
    .columns .item{display:block;min-width:0;padding:28px 26px 26px;border-right:1px solid #cfd9e4}
    .columns .item:last-child{border-right:0}.columns .index{display:block;margin-bottom:18px}
    .rows .item{display:grid;grid-template-columns:72px 1fr auto;gap:20px;align-items:start;padding:20px 2px;border-bottom:1px solid #cfd9e4}
    .rows .item:last-child{border-bottom:0}.index{color:#2a5e9e;font-size:18px;font-weight:800;letter-spacing:.08em}
    .copy strong{display:block;color:#102d52;font-size:22px;line-height:1.25}.copy p{margin:9px 0 0;color:#3f4c5c;font-size:17px;line-height:1.46}
    .value{padding-left:22px;color:#1f6b50;font-size:25px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
    .footer{margin-top:24px;color:#718096;font-size:14px;line-height:1.4}
  </style></head><body><section class="asset">
    <div class="eyebrow">${escapeHtml(spec.eyebrow || 'EDITORIAL SUMMARY')}</div>
    <h1>${escapeHtml(spec.title)}</h1>
    <p class="summary">${escapeHtml(spec.summary || '')}</p>
    <div class="items ${variant}">${items}</div>
    ${spec.footer ? `<p class="footer">${escapeHtml(spec.footer)}</p>` : ''}
  </section></body></html>`;
}

export async function renderEditorialRasterAssets({ assets, outputDir }) {
  if (!Array.isArray(assets) || assets.length === 0) throw new Error('assets must be a non-empty array');
  fs.mkdirSync(outputDir, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const rendered = [];
  try {
    for (const spec of assets) {
      if (!spec.id || !spec.filename || !spec.title || !(spec.items || []).length)
        throw new Error('each editorial raster asset requires id, filename, title, and items');
      if (path.extname(spec.filename).toLowerCase() !== '.png')
        throw new Error(`editorial raster asset must use .png: ${spec.filename}`);
      const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 1 });
      await page.setContent(assetHtml(spec), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts?.ready);
      const outputPath = path.join(outputDir, spec.filename);
      await page.locator('.asset').screenshot({ path: outputPath });
      const dimensions = await page.locator('.asset').evaluate(element => ({
        width: element.clientWidth,
        height: element.clientHeight,
      }));
      rendered.push({ id: spec.id, path: outputPath, ...dimensions });
      await page.close();
    }
  } finally {
    await browser.close();
  }
  return rendered;
}
