import { spawn } from 'node:child_process';
import { access, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const appDir = path.join(repoRoot, 'apps/tools/agent-runtime-observer');
const designEditorDir = path.join(repoRoot, 'apps/tools/design-editor');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);

function readOption(name) {
  const index = args.indexOf(name);
  if (index === -1) return null;
  return args[index + 1] || null;
}

function readPositionals() {
  const positional = [];
  const optionsWithValue = new Set(['--with-smoke']);

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (optionsWithValue.has(arg)) {
      index += 1;
      continue;
    }
    if (arg.startsWith('--')) {
      continue;
    }
    positional.push(arg);
  }

  return positional;
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

const runId = readPositionals()[0] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const externalSmokeUrl = readOption('--with-smoke');
const postApplyMode = args.includes('--post-apply');
const visualAuditScript = args.includes('--run-visual-audit')
  ? 'design-editor:run-visual-audit'
  : 'design-editor:export-visual-audit';
const hasCurrentSourceApplyDecision = await fileExists(
  path.join(runDir, 'current-source-apply-approval-decision-packet.json'),
);

const legacySteps = [
  ['design-editor:export-editable-model'],
  ['design-editor:export-source-plan'],
  postApplyMode
    ? ['design-editor:apply-source-plan', '--apply', '--confirm-source-apply']
    : ['design-editor:apply-source-plan'],
  ['design-editor:revert-source-plan'],
  ['design-editor:check-source-approval'],
  ...(postApplyMode ? [] : [['design-editor:assert-source-guard']]),
  ['design-editor:export-preview-review'],
  ['design-editor:export-dispatch-integration'],
  ['design-editor:export-dispatch-execution'],
  ['design-editor:export-visual-loop-migration'],
  ['design-editor:export-component-contract-audit'],
  ['design-editor:export-source-apply-work'],
  postApplyMode
    ? ['design-editor:apply-source-apply-work', '--apply', '--confirm-source-apply-work']
    : ['design-editor:apply-source-apply-work'],
  ['design-editor:revert-source-apply-work'],
  [visualAuditScript],
  ['design-editor:export-score-delta'],
  ['design-editor:export-score-comparison'],
  ['design-editor:export-source-approval-readiness'],
  ['design-editor:export-source-approval-decision'],
  ['design-editor:export-source-approval-proposal'],
  ['design-editor:apply-source-approval-proposal'],
  ['design-editor:export-responsibility-report'],
  ['design-editor:export-lifecycle-report'],
  ['design-editor:export-run'],
  ['design-editor:export-next-actions'],
  ['design-editor:export-post-approval-plan'],
  ...(hasCurrentSourceApplyDecision
    ? [
        ['design-editor:validate-current-source-apply-approval-decision'],
        ['design-editor:validate-post-approval-plan'],
      ]
    : []),
  ['design-editor:export-plan-completion-audit'],
  ['design-editor:export-run-index'],
  ['design-editor:export-run-comparison'],
  ['design-editor:validate-artifact-schemas'],
];

const currentSourceApplySteps = [
  ['design-editor:export-editable-model'],
  ['design-editor:export-source-plan'],
  ['@design-editor/prepare:figma-settings-source-apply-inputs'],
  postApplyMode
    ? ['design-editor:apply-source-plan', '--apply', '--confirm-source-apply']
    : ['design-editor:apply-source-plan'],
  ['design-editor:revert-source-plan'],
  ['design-editor:check-source-approval'],
  ...(postApplyMode ? [] : [['design-editor:assert-source-guard']]),
  postApplyMode
    ? ['design-editor:apply-source-apply-work', '--apply', '--confirm-source-apply-work']
    : ['design-editor:apply-source-apply-work'],
  ['design-editor:revert-source-apply-work'],
  ['design-editor:validate-current-source-apply-approval-decision'],
  ['design-editor:export-post-approval-plan'],
  ['design-editor:validate-post-approval-plan'],
  ['@design-editor/audit:post-apply-visual-validation-readiness'],
  ['@design-editor/audit:figma-settings-plan-completion'],
  ['design-editor:validate-artifact-schemas'],
];

const steps = hasCurrentSourceApplyDecision ? currentSourceApplySteps : legacySteps;

function runStep([scriptName, ...scriptArgs]) {
  const start = Date.now();
  const designEditorPrefix = '@design-editor/';
  const packageDir = scriptName.startsWith(designEditorPrefix) ? designEditorDir : appDir;
  const actualScriptName = scriptName.startsWith(designEditorPrefix)
    ? scriptName.slice(designEditorPrefix.length)
    : scriptName;
  const npmArgs = ['--prefix', packageDir, 'run', actualScriptName];
  npmArgs.push('--', runId, ...scriptArgs);

  return new Promise(resolve => {
    const child = spawn('npm', npmArgs, {
      cwd: repoRoot,
      stdio: 'inherit',
    });

    child.on('close', code => {
      resolve({
        scriptName,
        args: scriptArgs,
        status: code === 0 ? 'pass' : 'fail',
        exitCode: code,
        durationMs: Date.now() - start,
      });
    });
  });
}

function renderMarkdown(report) {
  const rows = report.steps
    .map(
      step =>
        `| \`${step.scriptName}\` | ${step.status} | ${step.exitCode} | ${step.durationMs} | ${step.args.join(' ') || 'n/a'} |`,
    )
    .join('\n');

  return `# Design Editor Refresh Report

## Summary

| Field | Value |
|---|---:|
| status | ${report.status} |
| step count | ${report.summary.stepCount} |
| passed | ${report.summary.passedCount} |
| failed | ${report.summary.failedCount} |
| duration ms | ${report.summary.durationMs} |

## Steps

| Script | Status | Exit | Duration ms | Args |
|---|---|---:|---:|---|
${rows}
`;
}

const startedAt = new Date().toISOString();
const start = Date.now();
const results = [];
const outputJson = path.join(runDir, 'refresh-report.json');
const outputMd = path.join(runDir, 'refresh-report.md');
const mode = {
  smoke: externalSmokeUrl ? 'included' : 'skipped',
  smokeUrl: externalSmokeUrl,
  visualAudit:
    visualAuditScript === 'design-editor:run-visual-audit' ? 'executed' : 'read-existing',
};
const notes = [
  'This refresh command is artifact-only; browser smoke now belongs to apps/tools/design-editor and should be run with smoke:shell, smoke:preview-host, and smoke:mcp-write-flow.',
  'If --with-smoke <url> is provided, the URL is recorded as external smoke context but no observer-embedded overlay smoke is executed.',
  'Use --run-visual-audit when a fresh visual audit should be executed instead of reading existing visual audit artifacts.',
  'Destructive source apply/revert remains governed by source-apply-approval.json and explicit confirmation flags in the lower-level apply scripts.',
];

const preflightReport = {
  schemaVersion: 'design-editor-refresh-report/v1',
  id: `design-editor-refresh-${runId}`,
  runId,
  generatedAt: startedAt,
  startedAt,
  status: 'fail',
  mode,
  summary: {
    stepCount: 0,
    expectedStepCount: steps.length,
    passedCount: 0,
    failedCount: 0,
    durationMs: 0,
  },
  steps: [],
  notes,
};
await writeFile(outputJson, `${JSON.stringify(preflightReport, null, 2)}\n`);
await writeFile(outputMd, renderMarkdown(preflightReport));

for (const step of steps) {
  const result = await runStep(step);
  results.push(result);
  if (result.status !== 'pass') {
    break;
  }
}

const failedCount = results.filter(result => result.status === 'fail').length;
const report = {
  schemaVersion: 'design-editor-refresh-report/v1',
  id: `design-editor-refresh-${runId}`,
  runId,
  generatedAt: new Date().toISOString(),
  startedAt,
  status: failedCount === 0 && results.length === steps.length ? 'pass' : 'fail',
  mode,
  summary: {
    stepCount: results.length,
    expectedStepCount: steps.length,
    passedCount: results.filter(result => result.status === 'pass').length,
    failedCount,
    durationMs: Date.now() - start,
  },
  steps: results,
  notes,
};

await writeFile(outputJson, `${JSON.stringify(report, null, 2)}\n`);
await writeFile(outputMd, renderMarkdown(report));

if (report.status !== 'pass') {
  throw new Error(`design editor refresh failed; see ${path.relative(repoRoot, outputJson)}`);
}

console.log(`design editor refresh report exported: ${path.relative(repoRoot, outputJson)}`);
