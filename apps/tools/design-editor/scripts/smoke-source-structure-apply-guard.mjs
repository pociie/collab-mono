import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const applyPlanPath = path.join(evidenceRunDir, 'source-structure-apply-plan.json');
const reportPath = path.join(evidenceRunDir, 'source-structure-apply-guard-report.json');
const selectedDetailFile =
  'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx';
const selectedDetailPath = path.join(repoRoot, selectedDetailFile);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

await mkdir(evidenceRunDir, { recursive: true });

const [applyPlan, sourceBefore] = await Promise.all([
  readFile(applyPlanPath, 'utf8').then(JSON.parse),
  readFile(selectedDetailPath, 'utf8'),
]);

assert(
  applyPlan.schemaVersion === 'design-editor/source-structure-apply-plan/v1',
  'Apply plan must use design-editor/source-structure-apply-plan/v1.',
);
assert(applyPlan.runId === evidenceRunId, 'Apply plan must belong to the evidence run.');
assert(
  applyPlan.status === 'requires-explicit-approval',
  'Apply plan must still require explicit approval.',
);
assert(applyPlan.sourceApplyAllowed === false, 'Apply plan must not allow source apply.');
assert(applyPlan.writesSource === false, 'Apply plan must not write source.');
assert(
  applyPlan.createsSourceApplyPacket === false,
  'Apply plan must not create source apply packets.',
);

const attemptedCommands = applyPlan.plannedActions.flatMap(action =>
  action.blockedCommands.map(command => ({
    id: `source-structure-apply-guard-${action.id}-${command.includes(' revert ') ? 'revert' : 'apply'}`,
    actionId: action.id,
    command,
    mode: command.includes(' revert ') ? 'revert' : 'apply',
    status: 'blocked-missing-explicit-source-structure-approval',
    reason:
      'Source-structure apply/revert commands require a later explicit approval and apply packet before writes can be enabled.',
  })),
);

const report = {
  schemaVersion: 'design-editor/source-structure-apply-guard-report/v1',
  id: `source-structure-apply-guard-report-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt: new Date().toISOString(),
  sourceStructureApplyPlanId: applyPlan.id,
  status: 'blocked',
  sourceApplyAllowed: false,
  writesSource: false,
  mutatesSourceApplyWork: false,
  createsSourceApplyPacket: false,
  attemptedCommands,
  summary: {
    attemptedCommandCount: attemptedCommands.length,
    blockedCommandCount: attemptedCommands.length,
    sourceWriteCount: 0,
  },
  assertions: {
    referencesApplyPlan: applyPlan.schemaVersion === 'design-editor/source-structure-apply-plan/v1',
    applyPlanRequiresExplicitApproval: applyPlan.status === 'requires-explicit-approval',
    allApplyCommandsBlocked: attemptedCommands
      .filter(command => command.mode === 'apply')
      .every(command => command.status === 'blocked-missing-explicit-source-structure-approval'),
    allRevertCommandsBlocked: attemptedCommands
      .filter(command => command.mode === 'revert')
      .every(command => command.status === 'blocked-missing-explicit-source-structure-approval'),
    noSourceWrites: true,
    noSourceApplyWorkMutation: true,
    noSourceApplyPacketCreated: true,
    runtimeExpressionImpactStillGuarded: applyPlan.plannedActions.every(
      action =>
        action.runtimeExpressionAcknowledgementRequired === false ||
        action.dynamicDataPolicy === 'preserve-runtime-values-outside-selected-target',
    ),
    applicationSourceUnchanged: true,
  },
  notes: [
    'This smoke exports a non-executing source-structure apply guard report.',
    'Blocked apply/revert command shapes are recorded as evidence only; no command is executed and no source-apply packet is created.',
    'A future source-structure apply tool must require explicit approval and snippet re-check evidence before writes are allowed.',
  ],
};

assert(
  report.attemptedCommands.length === applyPlan.summary.blockedCommandCount,
  'Guard should record all blocked command shapes from the apply plan.',
);
assert(
  report.attemptedCommands.some(command => command.mode === 'apply'),
  'Guard should record a blocked apply command shape.',
);
assert(
  report.attemptedCommands.some(command => command.mode === 'revert'),
  'Guard should record a blocked revert command shape.',
);
assert(report.assertions.allApplyCommandsBlocked, 'Apply command shapes must remain blocked.');
assert(report.assertions.allRevertCommandsBlocked, 'Revert command shapes must remain blocked.');
assert(report.assertions.noSourceWrites, 'Guard must not write source.');
assert(report.assertions.noSourceApplyWorkMutation, 'Guard must not mutate source apply work.');
assert(report.assertions.noSourceApplyPacketCreated, 'Guard must not create source apply packets.');
assert(
  report.assertions.runtimeExpressionImpactStillGuarded,
  'Runtime expression impact must remain guarded.',
);

const sourceAfter = await readFile(selectedDetailPath, 'utf8');
assert(
  sourceBefore === sourceAfter,
  'Application source changed during source structure apply guard smoke.',
);

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`source structure apply guard report exported: ${path.relative(repoRoot, reportPath)}`);
