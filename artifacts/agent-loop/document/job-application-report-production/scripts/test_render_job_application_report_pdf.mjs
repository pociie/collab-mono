#!/usr/bin/env node

import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, 'render_job_application_report_pdf.mjs');
const profile = path.join(here, '..', 'profiles', 'five-set-pdf-report.profile.json');

test('the renderer refuses a non-PDF final report path before rendering', () => {
  const run = spawnSync(process.execPath, [
    script,
    '--html', 'runtime/source.html',
    '--pdf', 'report.html',
    '--text', 'runtime/report.txt',
    '--profile', profile,
  ], { encoding: 'utf8' });
  assert.equal(run.status, 2);
  assert.match(run.stderr, /--pdf must target a \.pdf final report/);
});

test('the renderer refuses to run without the mandatory profile', () => {
  const run = spawnSync(process.execPath, [
    script,
    '--html', 'runtime/source.html',
    '--pdf', 'report.pdf',
    '--text', 'runtime/report.txt',
  ], { encoding: 'utf8' });
  assert.equal(run.status, 2);
  assert.match(run.stderr, /--profile <five-set-pdf-profile\.json>/);
});
