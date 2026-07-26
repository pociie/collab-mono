import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const responsibilityReferencePath =
  'resources/plan/design/design-loop-responsibility-extension-reference.md';

const gapRules = {
  'design-contract-gap': {
    step: 'Is the design element defined as a component, subpart, slot, token, layout rule, or interaction state?',
    owner: 'Design Source Loop',
    followUp:
      'Promote the missing element into a source design contract before editor/source patch work.',
  },
  'information-slot-gap': {
    step: 'Is the displayed information category declared as a slot?',
    owner: 'Design Source Loop',
    followUp: 'Add slot role, dynamic/static policy, and reading order.',
  },
  'token-taxonomy-gap': {
    step: 'Does the repeated visual style have a token or role?',
    owner: 'Design Source Loop',
    followUp: 'Add token taxonomy and CSS/source ownership rule.',
  },
  'layout-contract-gap': {
    step: 'Is the layout ratio, region, scroll policy, or responsive behavior declared?',
    owner: 'Design Source Loop',
    followUp: 'Add layout contract and responsive rule.',
  },
  'selector-gap': {
    step: 'Can the current app expose it through a stable selector or slot marker?',
    owner: 'Visual Parity Remediation Loop',
    followUp: 'Add or preserve stable data-component/data-slot coverage.',
  },
  'measurement-gap': {
    step: 'Can the loop measure it through anatomy, style, geometry, crop, or scorecard evidence?',
    owner: 'Visual Parity Remediation Loop',
    followUp: 'Extend anatomy, subpart matrix, scorecard, crop, or visual contract.',
  },
  'masking-gap': {
    step: 'Are dynamic values separated from fixed design structure?',
    owner: 'Visual Parity Remediation Loop + Design Source Loop',
    followUp: 'Update dynamic slot policy, masks, and accepted data delta rules.',
  },
  'editable-model-gap': {
    step: 'Can the editor represent it as an editable property?',
    owner: 'Design Editor Tool / editable model',
    followUp: 'Keep editable model metadata aligned with promoted component contracts.',
  },
  'preview-gap': {
    step: 'Can the editor preview it without changing source files?',
    owner: 'Design Editor Tool / runtime preview adapter',
    followUp: 'Keep preview overrides reversible and avoid mutating source files.',
  },
  'source-apply-gap': {
    step: 'Can accepted preview changes be translated into a bounded source patch?',
    owner: 'Design Editor Tool / source patch adapter',
    followUp: 'Keep source apply gated by coordinator approval until dry-run evidence is reviewed.',
  },
  'validation-gap': {
    step: 'Can post-apply validation judge improvement, regression, or accepted dynamic-data difference?',
    owner: 'Visual Parity Remediation Loop',
    followUp: 'Add validation metric, score delta, or component-specific check.',
  },
  'batching-gap': {
    step: 'Can multiple related edits be safely batched or parallelized?',
    owner: 'Design Editor Tool + Visual Parity Remediation Loop',
    followUp: 'Serialize shared write scopes and keep dispatch queue advisory.',
  },
  'governance-gap': {
    step: 'Does the repeated rule have a standard handling policy?',
    owner: 'Design Plan Governance',
    followUp: 'Promote the rule into the responsibility reference or loop package document.',
  },
};

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

function uniqueById(items) {
  const seen = new Set();
  return items.filter(item => {
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });
}

function countBy(values) {
  return values.reduce((counts, value) => {
    counts[value] = (counts[value] || 0) + 1;
    return counts;
  }, {});
}

function taskWriteScopes(tasks, requestId, targetNodeIds) {
  const scopes = tasks
    .filter(task => task.requestId === requestId || targetNodeIds.includes(task.targetNodeId))
    .flatMap(task => task.writeScope || []);
  return [...new Set(scopes)].sort();
}

function renderMarkdown(report) {
  const records = report.records
    .map(
      record => `## ${record.id}

Date: ${report.generatedAt}
Request / Gap: ${record.requestText}
Gap Type: ${record.gapType}
First Missing Lifecycle Step: ${record.firstMissingLifecycleStep}
Responsible Layer: ${record.responsibleLayer}
Changed Contracts: ${record.changedContracts.join(', ') || 'none'}
Changed Tooling: ${record.changedTooling.join(', ') || 'none'}
Changed Validation: ${record.changedValidation.join(', ') || 'none'}
Write Scope: ${record.writeScope.join(', ') || 'none'}
Preview Support: ${record.previewSupport}
Source Apply Support: ${record.sourceApplySupport}
Validation Result: ${record.validationResult}
Follow-up: ${record.followUp}
`,
    )
    .join('\n');

  return `# Responsibility Extension Log

Reference: ${report.responsibilityReferencePath}

| Field | Value |
|---|---:|
| records | ${report.recordCount} |
| source apply gaps approval gated | ${report.assertions.allSourceApplyGapsRemainApprovalGated ? 'yes' : 'no'} |
| dynamic data policy preserved | ${report.assertions.dynamicDataPolicyPreserved ? 'yes' : 'no'} |

${records}
`;
}

const requests = await readJson('edit-requests.json');
const tasks = await readJson('edit-tasks.json');
const validation = await readJson('validation-result.json');
const sourceApproval = await readJson('source-apply-approval.json');
const componentContractPromotionAudit = await readJson('component-contract-promotion-audit.json');
const liveQueueSnapshot = await readJson('live-queue-snapshot.json');
const sourceApplyGateSummary =
  sourceApproval.status === 'approved'
    ? `planned and coordinator-approved ${sourceApproval.approvedModes.join('+') || 'none'} mode gated`
    : `planned and ${sourceApproval.status}-approval gated`;
const sourceApplyGapsRemainApprovalGated =
  sourceApproval.status === 'approved'
    ? sourceApproval.approvedModes.length > 0
    : sourceApproval.status === 'pending';

const allRequests = uniqueById([...requests, ...liveQueueSnapshot.snapshot.requests]);
const records = allRequests.flatMap(request =>
  request.gapClassification.map(gapType => {
    const rule = gapRules[gapType] || {
      step: 'Unknown missing lifecycle step.',
      owner: 'Unclassified',
      followUp: 'Classify this gap in the responsibility reference before implementation.',
    };
    const writeScope = taskWriteScopes(tasks, request.id, request.targetNodeIds);
    return {
      id: `${request.id}-${gapType}`,
      requestId: request.id,
      requestText: request.requestText,
      targetNodeIds: request.targetNodeIds,
      gapType,
      firstMissingLifecycleStep: rule.step,
      responsibleLayer: rule.owner,
      changedContracts: [
        'resources/plan/design/frontend-design-source-loop/contracts/agent-runtime-observer-option-e-component-contracts.json',
        'resources/plan/design/editor-model/agent-runtime-observer-editable-map.md',
      ],
      changedTooling: [
        'apps/tools/agent-runtime-observer/src/components/design-editor/',
        'apps/tools/agent-runtime-observer/scripts/',
      ],
      changedValidation: [
        'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/validation-result.json',
        'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/component-contract-promotion-audit.json',
      ],
      writeScope,
      previewSupport:
        gapType === 'preview-gap' || gapType === 'editable-model-gap'
          ? 'reversible runtime preview scaffolded'
          : 'not directly applicable',
      sourceApplySupport:
        gapType === 'source-apply-gap' ? sourceApplyGateSummary : 'not directly applicable',
      validationResult: validation.status,
      followUp: rule.followUp,
      evidence: [
        'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/edit-requests.json',
        'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/live-queue-snapshot.json',
        'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/validation-result.json',
      ],
    };
  }),
);

const report = {
  schemaVersion: 'responsibility-extension-report/v1',
  id: 'responsibility-extension-report-initial-preview-scaffold',
  runId,
  generatedAt: new Date().toISOString(),
  responsibilityReferencePath,
  sourceArtifacts: [
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/edit-requests.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/live-queue-snapshot.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/edit-tasks.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/validation-result.json',
  ],
  recordCount: records.length,
  gapTypeCounts: countBy(records.map(record => record.gapType)),
  ownerCounts: countBy(records.map(record => record.responsibleLayer)),
  records,
  assertions: {
    referenceLinked: responsibilityReferencePath.endsWith(
      'design-loop-responsibility-extension-reference.md',
    ),
    allRecordsHaveGapType: records.every(record => Boolean(record.gapType)),
    allRecordsHaveResponsibleLayer: records.every(
      record => record.responsibleLayer !== 'Unclassified',
    ),
    allSourceApplyGapsRemainApprovalGated: records
      .filter(record => record.gapType === 'source-apply-gap')
      .every(() => sourceApplyGapsRemainApprovalGated),
    dynamicDataPolicyPreserved:
      componentContractPromotionAudit.assertions.allContractsPreserveDynamicData,
  },
};

await writeFile(
  path.join(runDir, 'responsibility-extension-report.json'),
  `${JSON.stringify(report, null, 2)}\n`,
);
await writeFile(path.join(runDir, 'responsibility-extension-log.md'), renderMarkdown(report));
console.log(
  `responsibility extension report exported: ${path.relative(repoRoot, path.join(runDir, 'responsibility-extension-report.json'))}`,
);
