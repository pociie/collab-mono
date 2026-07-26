import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);
const shouldWrite = args.includes('--apply');
const shouldRevert = args.includes('--revert');
const hasApplyConfirmation = args.includes('--confirm-source-apply');
const hasRevertConfirmation = args.includes('--confirm-source-revert');
const runId = args.find(arg => !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const planPath = path.join(runDir, 'source-patch-plan.json');
const applyReportPath = path.join(runDir, 'source-apply-report.json');
const approvalPath = path.join(runDir, 'source-apply-approval.json');
const reportPath = path.join(
  runDir,
  shouldRevert ? 'source-revert-report.json' : 'source-apply-report.json',
);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

const plan = JSON.parse(await readFile(planPath, 'utf8'));

assert(
  !(shouldRevert && hasApplyConfirmation),
  'Use --confirm-source-revert with --revert, not --confirm-source-apply.',
);
assert(
  !(!shouldRevert && hasRevertConfirmation),
  'Use --confirm-source-apply for source apply, not --confirm-source-revert.',
);
assert(
  !shouldWrite || shouldRevert || hasApplyConfirmation,
  'Writing source apply requires --confirm-source-apply.',
);
assert(
  !shouldWrite || !shouldRevert || hasRevertConfirmation,
  'Writing source revert requires --confirm-source-revert.',
);
assert(
  plan.schemaVersion === 'source-patch-plan/v1',
  'Source patch plan must use source-patch-plan/v1.',
);
assert(Array.isArray(plan.writeScopes), 'Source patch plan must declare writeScopes.');
assert(
  Array.isArray(plan.cssVariableOperations),
  'Source patch plan must declare cssVariableOperations.',
);

const writeMode = shouldRevert ? 'revert' : 'apply';
if (shouldWrite) {
  const approval = JSON.parse(await readFile(approvalPath, 'utf8'));
  assert(
    approval.schemaVersion === 'source-apply-approval/v1',
    'Writing source files requires a source-apply-approval/v1 packet.',
  );
  assert(
    approval.sourcePatchPlanId === plan.id,
    'Source apply approval must reference the same source patch plan.',
  );
  assert(approval.runId === runId, 'Source apply approval must reference the same run id.');
  assert(
    approval.status === 'approved',
    'Writing source files requires source-apply-approval.json status to be approved.',
  );
  assert(
    approval.approvedModes.includes(writeMode),
    `Writing source files requires approvedModes to include ${writeMode}.`,
  );
}

const previousApplyReport = shouldRevert
  ? JSON.parse(await readFile(applyReportPath, 'utf8'))
  : null;
if (previousApplyReport) {
  assert(
    previousApplyReport.schemaVersion === 'source-apply-report/v1',
    'Source revert requires a source-apply-report/v1 packet.',
  );
  assert(
    previousApplyReport.sourcePatchPlanId === plan.id,
    'Source revert report must reference the same source patch plan.',
  );
}

const writeScopes = new Set(plan.writeScopes);
const operationsByFile = new Map();
const targetFiles = [...new Set(plan.cssVariableOperations.map(operation => operation.targetFile))];

for (const operation of plan.cssVariableOperations) {
  assert(
    writeScopes.has(operation.targetFile),
    `Operation target is not in writeScopes: ${operation.targetFile}`,
  );
  if (!operationsByFile.has(operation.targetFile)) {
    operationsByFile.set(operation.targetFile, []);
  }
  operationsByFile.get(operation.targetFile).push(operation);
}

const fileContents = new Map();
for (const targetFile of targetFiles) {
  const absoluteTarget = path.join(repoRoot, targetFile);
  assert(await fileExists(absoluteTarget), `Source target file does not exist: ${targetFile}`);
  fileContents.set(targetFile, await readFile(absoluteTarget, 'utf8'));
}

const operationReports = [];
const mode = shouldRevert
  ? shouldWrite
    ? 'revert'
    : 'revert-dry-run'
  : shouldWrite
    ? 'apply'
    : 'dry-run';
const notes = [
  mode === 'apply'
    ? 'Applied CSS variable operations to bounded write scopes.'
    : mode === 'revert'
      ? 'Reverted CSS variable operations to the values captured before source apply.'
      : `${mode} only. No source files were modified.`,
  'Dynamic module values, metric values, event text, chart points, workspace data, and alert counts remain excluded from source apply.',
];

for (const [targetFile, operations] of operationsByFile.entries()) {
  let content = fileContents.get(targetFile);

  for (const operation of operations) {
    const declarationPattern = new RegExp(
      `(^\\s*${escapeRegExp(operation.variable)}\\s*:\\s*)([^;]+)(;)`,
      'm',
    );
    const match = content.match(declarationPattern);
    assert(match, `CSS variable declaration was not found in ${targetFile}: ${operation.variable}`);

    const previousOperationReport = previousApplyReport?.operations.find(
      previousOperation =>
        previousOperation.variable === operation.variable &&
        previousOperation.targetFile === targetFile,
    );
    if (shouldRevert) {
      assert(
        previousOperationReport,
        `Source revert requires previous apply report operation: ${targetFile} ${operation.variable}`,
      );
    }

    const currentValue = match[2].trim();
    const plannedValue = shouldRevert ? previousOperationReport.currentValue : operation.value;
    const changed = currentValue !== plannedValue;
    operationReports.push({
      variable: operation.variable,
      targetFile,
      currentValue,
      plannedValue,
      direction: shouldRevert ? 'revert' : 'apply',
      changed,
    });

    if (shouldWrite && changed) {
      content = content.replace(declarationPattern, `$1${plannedValue}$3`);
    }
  }

  if (shouldWrite && content !== fileContents.get(targetFile)) {
    await writeFile(path.join(repoRoot, targetFile), content);
  }
}

const changedOperations = operationReports.filter(operation => operation.changed).length;
const report = {
  schemaVersion: 'source-apply-report/v1',
  id: shouldRevert
    ? 'source-revert-report-initial-preview-scaffold'
    : 'source-apply-report-initial-preview-scaffold',
  sourcePatchPlanId: plan.id,
  runId,
  mode,
  status: 'pass',
  generatedAt: new Date().toISOString(),
  changedOperations,
  totalOperations: operationReports.length,
  targetFiles,
  operations: operationReports,
  requiredCommands: plan.requiredCommands || [],
  notes,
};

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);

console.log(
  `${report.mode} source ${shouldRevert ? 'revert' : 'apply'} report exported: ${path.relative(repoRoot, reportPath)}`,
);
