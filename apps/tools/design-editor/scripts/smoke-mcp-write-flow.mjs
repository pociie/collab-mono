import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const sourceRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = `tools-design-editor-mcp-write-smoke-${Date.now().toString(36)}`;
const args = process.argv.slice(2);
const baseUrl =
  args.find(arg => arg.startsWith('http')) ||
  process.env.DESIGN_EDITOR_TOOL_URL ||
  'http://127.0.0.1:5180/';
const runsRoot = path.join(repoRoot, 'resources/artifacts/design-editor/runs');
const sourceRunDir = path.join(runsRoot, sourceRunId);
const runDir = path.join(runsRoot, runId);
const reportPath = path.join(runDir, 'tools-design-editor-mcp-write-flow-smoke.json');
const screenshotPath = path.join(runDir, 'tools-design-editor-mcp-write-flow-smoke.png');
const url = new URL(baseUrl);
url.searchParams.set('runId', runId);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function readText(filePath) {
  return readFile(filePath, 'utf8');
}

await rm(runDir, { recursive: true, force: true });
await mkdir(runDir, { recursive: true });
await cp(sourceRunDir, runDir, { recursive: true });

const beforeQueue = await readJson(path.join(runDir, 'live-queue-snapshot.json'));
const beforePreviewPatches = await readJson(path.join(runDir, 'preview-patches.json'));
const beforePreviewReview = await readJson(path.join(runDir, 'preview-review-report.json'));
const beforeSourceApplyReport = await readText(path.join(runDir, 'source-apply-report.json'));
const beforeSourceApplyApproval = await readText(path.join(runDir, 'source-apply-approval.json'));
const beforeRequestCount = beforeQueue.snapshot?.requests?.length ?? 0;
const beforePatchCount = beforePreviewPatches.length;
const beforeDecisionCount = beforePreviewReview.previewDecisions?.length ?? 0;
const beforeRejectedCount = beforePreviewReview.summary?.rejectedCount ?? 0;

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.goto(url.toString(), { waitUntil: 'networkidle' });
  await page.waitForSelector('.design-editor-app', { timeout: 15000 });
  await page.waitForFunction(
    () => document.body.textContent?.includes('Loaded 6 editable nodes'),
    null,
    { timeout: 25000 },
  );

  await page.getByRole('button', { name: 'Queue request' }).click();
  await page.waitForFunction(
    () => document.body.textContent?.includes('Queued request for Module Priority Table.'),
    null,
    { timeout: 15000 },
  );
  await page.getByRole('button', { name: 'Plan batch through MCP' }).click();
  await page.waitForFunction(() => document.body.textContent?.includes('Planned'), null, {
    timeout: 15000,
  });
  await page.getByRole('button', { name: 'Create preview patch' }).click();
  await page.waitForFunction(
    () => document.body.textContent?.includes('Created preview patch for Module Priority Table.'),
    null,
    { timeout: 15000 },
  );
  await page.getByRole('button', { name: 'Reject' }).last().click();
  await page.waitForFunction(
    () => document.body.textContent?.includes('Updated preview review'),
    null,
    { timeout: 15000 },
  );

  await page.screenshot({ path: screenshotPath, fullPage: true });
} finally {
  await browser.close();
}

const afterQueue = await readJson(path.join(runDir, 'live-queue-snapshot.json'));
const afterPreviewPatches = await readJson(path.join(runDir, 'preview-patches.json'));
const afterPreviewReview = await readJson(path.join(runDir, 'preview-review-report.json'));
const afterSourceApplyReport = await readText(path.join(runDir, 'source-apply-report.json'));
const afterSourceApplyApproval = await readText(path.join(runDir, 'source-apply-approval.json'));

const afterRequestCount = afterQueue.snapshot?.requests?.length ?? 0;
const afterTaskCount = afterQueue.snapshot?.tasks?.length ?? 0;
const afterBatchCount = afterQueue.snapshot?.batches?.length ?? 0;
const afterDecisionCount = afterPreviewReview.previewDecisions?.length ?? 0;
const acceptedCount = afterPreviewReview.summary?.acceptedCount ?? 0;
const rejectedCount = afterPreviewReview.summary?.rejectedCount ?? 0;
const sourceApplyArtifactsUnchanged =
  beforeSourceApplyReport === afterSourceApplyReport &&
  beforeSourceApplyApproval === afterSourceApplyApproval;
const queueSourceApplyGuardPreserved =
  afterQueue.assertions?.sourceApplyRemainsApprovalGated === true;

assert(afterRequestCount > beforeRequestCount, 'Queue request count did not increase.');
assert(afterTaskCount > 0, 'Queue tasks were not available after enqueue.');
assert(afterBatchCount > 0, 'Queue batches were not available after planning.');
assert(afterPreviewPatches.length > beforePatchCount, 'Preview patch count did not increase.');
assert(afterDecisionCount > beforeDecisionCount, 'Preview review decision count did not increase.');
assert(rejectedCount > beforeRejectedCount, 'Rejected preview decision count did not increase.');
assert(
  queueSourceApplyGuardPreserved,
  'Queue source apply approval gate assertion was not preserved.',
);
assert(sourceApplyArtifactsUnchanged, 'Source apply artifacts changed during write-flow smoke.');

const report = {
  schemaVersion: 'tools-design-editor-mcp-write-flow-smoke/v1',
  id: 'tools-design-editor-mcp-write-flow-smoke',
  sourceRunId,
  runId,
  url: url.toString(),
  status: 'pass',
  generatedAt: new Date().toISOString(),
  result: {
    beforeRequestCount,
    afterRequestCount,
    afterTaskCount,
    afterBatchCount,
    beforePatchCount,
    afterPatchCount: afterPreviewPatches.length,
    beforeDecisionCount,
    afterDecisionCount,
    beforeRejectedCount,
    rejectedCount,
    acceptedCount,
    queueSourceApplyGuardPreserved,
    sourceApplyArtifactsUnchanged,
    screenshotPath: path.relative(repoRoot, screenshotPath),
  },
  notes: [
    'This smoke uses a copied temporary run so repeated MCP write-flow validation does not mutate the baseline run artifacts.',
    'It verifies queue enqueue, batch planning, preview patch creation, and preview review through the apps/tools/design-editor UI and MCP bridge.',
    'It does not call source apply or source revert tools.',
  ],
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(
  `tools design editor MCP write flow smoke exported: ${path.relative(repoRoot, reportPath)}`,
);
