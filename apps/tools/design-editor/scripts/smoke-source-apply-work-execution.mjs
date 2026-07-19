import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const runId = `tools-design-editor-source-apply-work-execution-${Date.now().toString(36)}`;
const runsRoot = path.join(repoRoot, 'resources/artifacts/design-editor/runs');
const runDir = path.join(runsRoot, runId);
const evidenceRunDir = path.join(runsRoot, evidenceRunId);
const reportPath = path.join(evidenceRunDir, 'source-apply-work-execution-smoke.json');
const stylesFile = 'apps/tools/agent-runtime-observer/src/styles.css';
const stylesPath = path.join(repoRoot, stylesFile);
const sourceOperations = [
  {
    variable: '--runtime-overview-backdrop-blur',
    plannedValue(currentValue) {
      return currentValue === '1px' ? '2px' : '1px';
    },
    packetSuffix: 'runtime-risk-overview-backdrop-blur',
    targetPropertyId: 'runtime-effects-backdrop-blur',
    sourceAdapter: 'css-variable-source-patch-plan',
  },
  {
    variable: '--runtime-overview-surface',
    plannedValue(currentValue) {
      return currentValue === '#fafbfd' ? '#f6fbfa' : '#fafbfd';
    },
    packetSuffix: 'runtime-risk-overview-surface-token',
    targetPropertyId: 'runtime-token-surface',
    sourceAdapter: 'token-reference',
    tokenPath: 'surface.panel',
  },
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function declarationValue(content, variable) {
  const pattern = new RegExp(`(^\\s*${escapeRegExp(variable)}\\s*:\\s*)([^;]+)(;)`, 'm');
  const match = content.match(pattern);
  assert(match, `CSS variable declaration was not found: ${variable}`);
  return match[2].trim();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function writeJson(filePath, value) {
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

await rm(runDir, { recursive: true, force: true });
await mkdir(runDir, { recursive: true });
await mkdir(evidenceRunDir, { recursive: true });

const stylesBefore = await readFile(stylesPath, 'utf8');
const operationPlans = sourceOperations.map(operation => {
  const currentValue = declarationValue(stylesBefore, operation.variable);
  return {
    ...operation,
    currentValue,
    plannedValue: operation.plannedValue(currentValue),
  };
});
const sourcePatchPlanId = `source-plan-${runId}`;
const sourceApprovalId = `source-apply-approval-${runId}`;
const sourceApplyWorkPacketsId = `source-apply-work-packets-${runId}`;

try {
  await writeJson(path.join(runDir, 'source-apply-approval.json'), {
    schemaVersion: 'source-apply-approval/v1',
    id: sourceApprovalId,
    sourcePatchPlanId,
    runId,
    status: 'approved',
    approvedModes: ['apply', 'revert'],
    reviewer: 'coordinator',
    reviewedAt: new Date().toISOString(),
    reviewArtifacts: ['synthetic-source-apply-work-execution-smoke'],
    notes: [
      'Synthetic approval used only inside a temporary smoke run.',
      'The smoke applies and reverts multiple CSS variables, then removes the temporary run.',
    ],
  });

  await writeJson(path.join(runDir, 'source-apply-work-packets.json'), {
    schemaVersion: 'source-apply-work-packets/v1',
    id: sourceApplyWorkPacketsId,
    runId,
    sourcePatchPlanId,
    sourceApprovalId,
    approvalStatus: 'approved',
    generatedAt: new Date().toISOString(),
    packets: operationPlans.map(operation => ({
      schemaVersion: 'source-apply-work-packet/v1',
      id: `source-apply-work-packet-${runId}-${operation.packetSuffix}`,
      requestId: 'req-source-apply-work-execution-smoke',
      taskId: `task-${operation.packetSuffix}`,
      taskKind: 'component',
      status: 'approved',
      targetNodeId: 'runtime-risk-overview',
      targetPropertyIds: [operation.targetPropertyId],
      targetOverlayIds: [],
      targetOverlaySelectors: [],
      writeScopes: [stylesFile],
      sourceAdapter: operation.sourceAdapter,
      sourcePatchPlanId,
      sourceApprovalId,
      requiredApprovalModes: ['apply', 'revert'],
      sourceOperations: [
        removeUndefined({
          variable: operation.variable,
          value: operation.plannedValue,
          targetFile: stylesFile,
          tokenPath: operation.tokenPath,
        }),
      ],
      validationGates: ['npm --workspace @collab/tool-agent-runtime-observer run typecheck'],
      dynamicDataPolicy: 'preserve-runtime-values',
      notes: ['Synthetic bounded CSS variable operation for apply/revert smoke.'],
    })),
    assertions: {
      selectedTargetGroupPacketFound: false,
      allPacketsPreserveDynamicData: true,
    },
    notes: ['Temporary smoke packet bundle. It is removed after validation.'],
  });

  await execFileAsync(
    'node',
    [
      'apps/tools/agent-runtime-observer/scripts/apply-source-apply-work-packets.mjs',
      runId,
      '--apply',
      '--confirm-source-apply-work',
    ],
    { cwd: repoRoot },
  );

  const stylesAfterApply = await readFile(stylesPath, 'utf8');
  for (const operation of operationPlans) {
    assert(
      declarationValue(stylesAfterApply, operation.variable) === operation.plannedValue,
      `Source apply did not write the planned CSS variable value: ${operation.variable}`,
    );
  }

  await execFileAsync(
    'node',
    [
      'apps/tools/agent-runtime-observer/scripts/apply-source-apply-work-packets.mjs',
      runId,
      '--apply',
      '--revert',
      '--confirm-source-revert-work',
    ],
    { cwd: repoRoot },
  );

  const stylesAfterRevert = await readFile(stylesPath, 'utf8');
  for (const operation of operationPlans) {
    assert(
      declarationValue(stylesAfterRevert, operation.variable) === operation.currentValue,
      `Source revert did not restore the target CSS variable value: ${operation.variable}`,
    );
  }
  if (stylesAfterRevert !== stylesBefore) {
    await writeFile(stylesPath, stylesBefore, 'utf8');
  }
  const stylesAfterCleanup = await readFile(stylesPath, 'utf8');
  assert(
    stylesAfterCleanup === stylesBefore,
    'Source apply work smoke cleanup did not restore the original styles.css content.',
  );

  const applyReport = await readJson(path.join(runDir, 'source-apply-work-report.json'));
  const revertReport = await readJson(path.join(runDir, 'source-apply-work-revert-report.json'));

  assert(applyReport.mode === 'apply', 'Apply report must record mode=apply.');
  assert(
    applyReport.destructiveWriteRequested === true,
    'Apply report must record a destructive write request.',
  );
  assert(
    applyReport.destructiveWriteAllowed === true,
    'Apply report must record approved destructive apply.',
  );
  assert(revertReport.mode === 'revert', 'Revert report must record mode=revert.');
  assert(
    revertReport.destructiveWriteRequested === true,
    'Revert report must record a destructive revert request.',
  );
  assert(
    revertReport.destructiveWriteAllowed === true,
    'Revert report must record approved destructive revert.',
  );
  assert(
    applyReport.packetCount === operationPlans.length,
    'Apply report must include one packet per operation plan.',
  );
  assert(
    revertReport.packetCount === operationPlans.length,
    'Revert report must include one packet per operation plan.',
  );

  const applyOperations = applyReport.packets.flatMap(packet => packet.operations);
  const revertOperations = revertReport.packets.flatMap(packet => packet.operations);
  const tokenApplyOperation = applyOperations.find(
    operation => operation.tokenPath === 'surface.panel',
  );
  const tokenRevertOperation = revertOperations.find(
    operation => operation.tokenPath === 'surface.panel',
  );
  assert(
    tokenApplyOperation?.variable === '--runtime-overview-surface',
    'Apply report did not preserve tokenPath on the token source operation.',
  );
  assert(
    tokenRevertOperation?.variable === '--runtime-overview-surface',
    'Revert report did not preserve tokenPath on the token source operation.',
  );

  const report = {
    schemaVersion: 'design-editor/source-apply-work-execution-smoke/v1',
    id: `source-apply-work-execution-smoke-${runId}`,
    runId,
    status: 'pass',
    generatedAt: new Date().toISOString(),
    result: {
      targetFile: stylesFile,
      packetCount: operationPlans.length,
      operationCount: operationPlans.length,
      targetVariables: operationPlans.map(operation => operation.variable),
      tokenPath: tokenApplyOperation.tokenPath,
      applyMode: applyReport.mode,
      applyChangedOperations: applyReport.changedOperations,
      revertMode: revertReport.mode,
      revertChangedOperations: revertReport.changedOperations,
      revertRestoredTargetVariables: operationPlans.every(
        operation =>
          declarationValue(stylesAfterRevert, operation.variable) === operation.currentValue,
      ),
      tokenPathPreservedInApplyReport: tokenApplyOperation.tokenPath === 'surface.panel',
      tokenPathPreservedInRevertReport: tokenRevertOperation.tokenPath === 'surface.panel',
      applicationSourceRestored: stylesAfterCleanup === stylesBefore,
      dynamicDataPreserved:
        applyReport.assertions.dynamicDataPreserved === true &&
        revertReport.assertions.dynamicDataPreserved === true,
    },
    notes: [
      'The smoke creates a temporary run with explicit apply and revert approval.',
      'It performs real bounded source writes to styles.css across multiple packets and immediately reverts them.',
      'One packet carries tokenPath metadata to prove token-source execution reports preserve token provenance.',
      'The temporary run directory is removed after validation; this report is retained as run evidence.',
    ],
  };
  await writeJson(reportPath, report);
  console.log(`source apply work execution smoke exported: ${path.relative(repoRoot, reportPath)}`);
} finally {
  const stylesAfter = await readFile(stylesPath, 'utf8');
  if (stylesAfter !== stylesBefore) {
    await writeFile(stylesPath, stylesBefore, 'utf8');
  }
  await rm(runDir, { recursive: true, force: true });
}

function removeUndefined(value) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entryValue]) => entryValue !== undefined),
  );
}
