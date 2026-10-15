#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, 'render_study_report_pdf.mjs');
const profile = path.join(
  here,
  '..',
  'examples',
  'claude-code-internals-study.report-production-profile.example.json',
);
const fixture = path.join(here, '..', 'fixtures', 'minimal-study-report.html');

test('the renderer requires all frozen-source and receipt paths', () => {
  const run = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(run.status, 2);
  assert.match(run.stderr, /--source-text/);
  assert.match(run.stderr, /--receipt/);
});

test('the renderer rejects a non-PDF candidate target before materialization', () => {
  const run = spawnSync(
    process.execPath,
    [
      script,
      '--html',
      'manuscript.html',
      '--pdf',
      'report.html',
      '--source-text',
      'source.txt',
      '--receipt',
      'receipt.json',
      '--profile',
      profile,
    ],
    { encoding: 'utf8' },
  );
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /--pdf must use the \.pdf extension/);
});

test('the renderer materializes a tagged outlined searchable PDF candidate and receipt', () => {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'study-report-render-'));
  const pdf = path.join(temporaryRoot, 'candidate.pdf');
  const sourceText = path.join(temporaryRoot, 'source-text.txt');
  const receipt = path.join(temporaryRoot, 'receipt.json');
  try {
    const run = spawnSync(
      process.execPath,
      [
        script,
        '--html',
        fixture,
        '--pdf',
        pdf,
        '--source-text',
        sourceText,
        '--receipt',
        receipt,
        '--profile',
        profile,
      ],
      { encoding: 'utf8' },
    );
    assert.equal(run.status, 0, run.stderr || run.stdout);
    const result = JSON.parse(fs.readFileSync(receipt, 'utf8'));
    assert.equal(result.status, 'candidate_rendered');
    assert.equal(result.deterministicRenderPass, true);
    assert.ok(result.pdfStats.pageCount > 0);
    assert.ok(result.pdfStats.textStreams > 0);
    assert.ok(result.pdfStats.structureTrees > 0);
    assert.ok(result.pdfStats.outlines > 0);
    assert.equal(result.actualPdfTextValidation.observed, false);
    assert.match(result.actualPdfTextValidation.disposition, /capability_gap/);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});
