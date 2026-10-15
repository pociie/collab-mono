#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkJobApplicationReportRun } from './check_job_application_report_run.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const repoRoot = path.resolve(owner, '../../../..');
const bundlePath = path.join(owner, 'examples', 'job-application-report-run-bundle.example.json');
const loadBundle = () => JSON.parse(fs.readFileSync(bundlePath, 'utf8'));

test('a run bundle cannot settle when any required runtime record is absent', async () => {
  const receipt = await checkJobApplicationReportRun({
    bundle: loadBundle(),
    bundlePath,
    repoRoot,
  });
  assert.equal(receipt.status, 'fail');
  assert.equal(receipt.final_user_output, null);
  assert(
    receipt.issues.some(issue => issue.startsWith('run:path:missing:request_ref:')),
  );
  assert(
    receipt.issues.some(issue => issue.startsWith('run:path:missing:render_receipt_ref:')),
  );
});

test('the run-bundle contract rejects an HTML final-user output before other checks', async () => {
  const bundle = loadBundle();
  bundle.final_user_output_ref = 'runtime/job-application/report.html';
  const receipt = await checkJobApplicationReportRun({ bundle, bundlePath, repoRoot });
  assert.equal(receipt.status, 'fail');
  assert(
    receipt.issues.some(
      issue => issue === 'run-bundle:schema:/final_user_output_ref:pattern',
    ),
  );
});
