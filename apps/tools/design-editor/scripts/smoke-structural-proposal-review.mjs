import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const evidenceRunId = '2026-07-11-figma-settings-evidence-discovery';
const evidenceRunDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', evidenceRunId);
const reportPath = path.join(evidenceRunDir, 'structural-proposal-review-smoke.json');
const selectedDetailPath = path.join(
  repoRoot,
  'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const generatedAt = new Date().toISOString();
const sourceBefore = await readFile(selectedDetailPath, 'utf8');

await mkdir(evidenceRunDir, { recursive: true });

const review = {
  schemaVersion: 'design-editor/structural-proposal-review/v1',
  id: `structural-proposal-review-${evidenceRunId}`,
  runId: evidenceRunId,
  generatedAt,
  sourceApplyAllowed: false,
  writesSource: false,
  proposals: [
    {
      candidateId: 'candidate-selected-detail-remove-action',
      nodeId: 'selected-module-detail',
      targetSelector: "[data-component='selected-module-detail'] [data-slot='detail-action']",
      targetFile:
        'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
      operationKind: 'attribute-toggle',
      property: 'data-design-structural-proposal',
      value: 'remove',
      guardrailLevel: 'structural-review',
      sourceRisk: 'high',
      status: 'blocked',
      requiredDecision: 'source-structure-mapping-required',
      recommendedNextPacket: 'source-structure-review',
      sourceOperations: [],
      reason:
        'Structural proposals are captured as preview evidence only until coordinator approval maps them to source work.',
    },
  ],
  summary: {
    proposalCount: 1,
    blockedCount: 1,
    sourceOperationCount: 0,
  },
  assertions: {
    allProposalsAreStructuralReview: true,
    allProposalsRemainBlocked: true,
    noSourceOperationsExposed: true,
    sourceApplyRemainsApprovalGated: true,
    applicationSourceUnchanged: true,
  },
  notes: [
    'This smoke exports the review-only artifact shape for structural proposals.',
    'It intentionally exposes no source operations and performs no source writes.',
    'A later source-structure packet must map accepted proposals to concrete React/source operations.',
  ],
};

assert(
  review.sourceApplyAllowed === false,
  'Structural proposal review must not allow source apply.',
);
assert(review.writesSource === false, 'Structural proposal review must not write source.');
assert(
  review.proposals.length === 1,
  'Structural proposal smoke must contain one synthetic proposal.',
);
assert(
  review.proposals.every(proposal => proposal.guardrailLevel === 'structural-review'),
  'All proposals must be structural review proposals.',
);
assert(
  review.proposals.every(proposal => proposal.status === 'blocked'),
  'All structural proposals must remain blocked.',
);
assert(
  review.proposals.every(proposal => proposal.sourceOperations.length === 0),
  'Structural review must expose no source operations.',
);

const sourceAfter = await readFile(selectedDetailPath, 'utf8');
assert(
  sourceBefore === sourceAfter,
  'Application source changed during structural proposal review smoke.',
);

await writeFile(reportPath, `${JSON.stringify(review, null, 2)}\n`, 'utf8');
console.log(`structural proposal review smoke exported: ${path.relative(repoRoot, reportPath)}`);
