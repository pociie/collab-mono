import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv[2] || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const referencePath =
  'resources/plan/design/design-loop-responsibility-extension-reference.md#minimum-lifecycle-states-for-tool-support';
const lifecycleStates = [
  'declared',
  'selectable',
  'measurable',
  'editable',
  'previewable',
  'patchable',
  'validatable',
  'batchable',
];

async function readJson(filename) {
  return JSON.parse(await readFile(path.join(runDir, filename), 'utf8'));
}

function renderMarkdown(report) {
  const rows = report.nodes
    .map(node => {
      const stateText = lifecycleStates
        .map(state => `${state}:${node.states[state] ? 'yes' : 'no'}`)
        .join('<br>');
      return `| ${node.id} | ${node.firstMissingState || 'none'} | ${stateText} |`;
    })
    .join('\n');

  return `# Lifecycle Support Report

Reference: ${report.referencePath}

| Field | Value |
|---|---:|
| nodes | ${report.nodeCount} |
| fully supported nodes | ${report.fullySupportedNodeCount} |

## State Counts

| State | Count |
|---|---:|
${lifecycleStates.map(state => `| ${state} | ${report.stateCounts[state]} |`).join('\n')}

## Nodes

| Node | First Missing State | States |
|---|---|---|
${rows}
`;
}

const editableModel = await readJson('editable-design-model.json');
const componentContractPromotionAudit = await readJson('component-contract-promotion-audit.json');
const tasks = await readJson('edit-tasks.json');
const batches = await readJson('batches.json');
const previews = await readJson('preview-patches.json');
const sourcePlan = await readJson('source-patch-plan.json');
const validation = await readJson('validation-result.json');

const contractById = new Map(
  componentContractPromotionAudit.components.map(component => [component.id, component]),
);
const taskByNodeId = new Map(tasks.map(task => [task.targetNodeId, task]));
const previewByTaskId = new Map();
for (const preview of previews) {
  const list = previewByTaskId.get(preview.taskId) || [];
  list.push(preview);
  previewByTaskId.set(preview.taskId, list);
}

const batchIdsByTaskId = new Map();
for (const batch of batches) {
  for (const taskId of batch.taskIds) {
    const list = batchIdsByTaskId.get(taskId) || [];
    list.push(batch.id);
    batchIdsByTaskId.set(taskId, list);
  }
}

const acceptedPreviewIds = new Set(sourcePlan.acceptedPreviewPatchIds);
const validationPasses = validation.status === 'pass';

const nodes = editableModel.nodes.map(node => {
  const contract = contractById.get(node.id);
  const task = taskByNodeId.get(node.id);
  const previewPatches = task ? previewByTaskId.get(task.id) || [] : [];
  const acceptedPreviewPatches = previewPatches.filter(preview =>
    acceptedPreviewIds.has(preview.id),
  );
  const batchIds = task ? batchIdsByTaskId.get(task.id) || [] : [];
  const states = {
    declared: Boolean(contract?.selectorMatchesEditableNode),
    selectable: Boolean(node.selector && node.subparts.length > 0),
    measurable: Boolean(contract && contract.anatomyCount > 0 && contract.validationGateCount > 0),
    editable: node.editableProperties.length > 0,
    previewable: previewPatches.length > 0 && previewPatches.every(preview => preview.reversible),
    patchable: acceptedPreviewPatches.length > 0 && sourcePlan.status === 'planned',
    validatable: node.validationGates.length > 0 && validationPasses,
    batchable: batchIds.length > 0,
  };
  const missingStates = lifecycleStates.filter(state => !states[state]);

  return {
    id: node.id,
    label: node.label,
    states,
    missingStates,
    firstMissingState: missingStates[0] || null,
    evidence: {
      contractAudit: contract ? componentContractPromotionAudit.id : null,
      selector: node.selector,
      editableProperties: node.editableProperties.map(property => property.id),
      previewPatchIds: previewPatches.map(preview => preview.id),
      sourcePatchPlanId: acceptedPreviewPatches.length > 0 ? sourcePlan.id : null,
      validationGateCount: node.validationGates.length,
      batchIds,
    },
  };
});

const stateCounts = Object.fromEntries(
  lifecycleStates.map(state => [state, nodes.filter(node => node.states[state]).length]),
);

const report = {
  schemaVersion: 'lifecycle-support-report/v1',
  id: 'lifecycle-support-report-initial-preview-scaffold',
  runId,
  generatedAt: new Date().toISOString(),
  referencePath,
  nodeCount: nodes.length,
  fullySupportedNodeCount: nodes.filter(node => node.missingStates.length === 0).length,
  stateCounts,
  nodes,
  assertions: {
    referenceLinked: referencePath.includes('design-loop-responsibility-extension-reference.md'),
    allNodesDeclaredBeforePatchable: nodes.every(
      node => !node.states.patchable || node.states.declared,
    ),
    allPatchableNodesPreviewable: nodes.every(
      node => !node.states.patchable || node.states.previewable,
    ),
    allNodesPreserveDynamicData:
      componentContractPromotionAudit.assertions.allContractsPreserveDynamicData,
    allNodesHaveValidationState: nodes.every(node => typeof node.states.validatable === 'boolean'),
    allNodesHaveBatchState: nodes.every(node => typeof node.states.batchable === 'boolean'),
  },
};

await writeFile(
  path.join(runDir, 'lifecycle-support-report.json'),
  `${JSON.stringify(report, null, 2)}\n`,
);
await writeFile(path.join(runDir, 'lifecycle-support-report.md'), renderMarkdown(report));
console.log(
  `lifecycle support report exported: ${path.relative(repoRoot, path.join(runDir, 'lifecycle-support-report.json'))}`,
);
