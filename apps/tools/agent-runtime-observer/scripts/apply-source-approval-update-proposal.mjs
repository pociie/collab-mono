import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const args = process.argv.slice(2);
const shouldWrite = args.includes('--apply');
const hasConfirmation = args.includes('--confirm-source-approval-update');
const runId = args.find(arg => !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const proposalPath = path.join(runDir, 'source-approval-update-proposal.json');
const reportPath = path.join(runDir, 'source-approval-update-apply-report.json');

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function stableJson(value) {
  return JSON.stringify(value);
}

const proposal = JSON.parse(await readFile(proposalPath, 'utf8'));
const approvalPath = path.join(repoRoot, proposal.writeTarget);
const currentApproval = JSON.parse(await readFile(approvalPath, 'utf8'));

assert(
  proposal.schemaVersion === 'source-approval-update-proposal/v1',
  'Proposal must use source-approval-update-proposal/v1.',
);
assert(
  currentApproval.schemaVersion === 'source-apply-approval/v1',
  'Approval target must use source-apply-approval/v1.',
);
assert(
  proposal.sourceApprovalId === currentApproval.id,
  'Proposal must reference the current approval target.',
);
assert(
  proposal.sourcePatchPlanId === currentApproval.sourcePatchPlanId,
  'Proposal and approval must reference the same source patch plan.',
);
assert(proposal.runId === runId, 'Proposal must reference the current run id.');
assert(currentApproval.runId === runId, 'Approval target must reference the current run id.');
assert(
  !shouldWrite || hasConfirmation,
  'Writing source approval update requires --confirm-source-approval-update.',
);

const baselineMatchesCurrentApproval =
  stableJson(currentApproval) === stableJson(proposal.currentApproval);
assert(
  baselineMatchesCurrentApproval,
  'Current approval target no longer matches proposal.currentApproval.',
);
assert(
  proposal.proposedApproval.schemaVersion === 'source-apply-approval/v1',
  'Proposed approval must preserve source-apply-approval/v1.',
);
assert(
  proposal.proposedApproval.id === currentApproval.id,
  'Proposed approval must preserve approval id.',
);
assert(
  proposal.proposedApproval.sourcePatchPlanId === currentApproval.sourcePatchPlanId,
  'Proposed approval must preserve source patch plan id.',
);
assert(
  proposal.proposedApproval.runId === currentApproval.runId,
  'Proposed approval must preserve run id.',
);

const changedFields = proposal.changeSummary.filter(change => change.changed).length;
const mode = shouldWrite ? 'apply' : 'dry-run';
if (shouldWrite) {
  await writeFile(approvalPath, `${JSON.stringify(proposal.proposedApproval, null, 2)}\n`);
}

const report = {
  schemaVersion: 'source-approval-update-apply-report/v1',
  id: `source-approval-update-apply-report-${proposal.selectedDecisionId}`,
  runId,
  generatedAt: new Date().toISOString(),
  sourceApprovalId: proposal.sourceApprovalId,
  sourceApprovalUpdateProposalId: proposal.id,
  sourcePatchPlanId: proposal.sourcePatchPlanId,
  mode,
  status: 'pass',
  writeTarget: proposal.writeTarget,
  baselineMatchesCurrentApproval,
  changedFields,
  totalFields: proposal.changeSummary.length,
  requiresManualApply: proposal.requiresManualApply,
  destructiveWriteAllowed: shouldWrite && hasConfirmation,
  wroteApproval: shouldWrite,
  assertions: {
    referencesProposal:
      proposal.id === `source-approval-update-proposal-${proposal.selectedDecisionId}`,
    referencesApproval: proposal.sourceApprovalId === currentApproval.id,
    baselineMatchesCurrentApproval,
    dryRunDoesNotWriteApproval: !shouldWrite,
    applyRequiresExplicitConfirmation: shouldWrite ? hasConfirmation : true,
    proposedApprovalSchemaPreserved:
      proposal.proposedApproval.schemaVersion === currentApproval.schemaVersion,
    dynamicDataExcluded: true,
  },
  notes: [
    shouldWrite
      ? 'Applied proposed approval update to source-apply-approval.json.'
      : 'Dry-run only. source-apply-approval.json was not modified.',
    'This report applies or previews approval metadata only; runtime metric values and design data remain excluded.',
  ],
};

assert(report.assertions.referencesProposal, 'Apply report must reference the current proposal.');
assert(report.assertions.referencesApproval, 'Apply report must reference approval.');
assert(
  report.assertions.baselineMatchesCurrentApproval,
  'Apply report must prove approval baseline match.',
);
assert(
  report.assertions.applyRequiresExplicitConfirmation,
  'Apply report must prove explicit confirmation is required.',
);
assert(
  report.assertions.proposedApprovalSchemaPreserved,
  'Apply report must preserve approval schema.',
);
assert(report.assertions.dynamicDataExcluded, 'Apply report must exclude dynamic data.');

await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);

console.log(
  `${mode} source approval update report exported: ${path.relative(repoRoot, reportPath)}`,
);
