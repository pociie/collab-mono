import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv.find((arg, index) => index > 1 && !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const contractSetPath =
  'resources/plan/design/frontend-design-source-loop/contracts/agent-runtime-observer-option-e-component-contracts.json';
const editableModelPath = 'apps/tools/agent-runtime-observer/src/contracts/editableDesignModel.ts';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function unique(values) {
  return [...new Set(values)];
}

function parseEditableNodes(source) {
  const nodeBlocks = source.split(/\n  \{\n/).slice(1);
  return nodeBlocks
    .map(block => {
      const id = block.match(/id: '([^']+)'/)?.[1];
      const selector = block.match(/selector: "([^"]+)"/)?.[1];
      const componentFilesMatch = block.match(
        /componentFiles: \[([\s\S]*?)\],\n    editableProperties:/,
      );
      const componentFiles = componentFilesMatch
        ? [...componentFilesMatch[1].matchAll(/'([^']+)'/g)].map(match => match[1])
        : [];
      return id ? { id, selector, componentFiles } : null;
    })
    .filter(Boolean);
}

function validateContractShape(contractSet) {
  return (
    contractSet.schemaVersion === 'component-design-contract-set/v1' &&
    typeof contractSet.id === 'string' &&
    typeof contractSet.surfaceId === 'string' &&
    Array.isArray(contractSet.sourceReferences) &&
    Array.isArray(contractSet.components) &&
    contractSet.components.every(
      component =>
        typeof component.id === 'string' &&
        typeof component.label === 'string' &&
        typeof component.group === 'string' &&
        typeof component.selector === 'string' &&
        Array.isArray(component.anatomy) &&
        Array.isArray(component.slots) &&
        component.layout &&
        Array.isArray(component.states) &&
        component.dynamicDataPolicy &&
        Array.isArray(component.dynamicDataPolicy.maskSlots),
    )
  );
}

const contractSet = JSON.parse(await readFile(path.join(repoRoot, contractSetPath), 'utf8'));
const editableSource = await readFile(path.join(repoRoot, editableModelPath), 'utf8');
const editableNodes = parseEditableNodes(editableSource);
const editableById = new Map(editableNodes.map(node => [node.id, node]));
const contractById = new Map(contractSet.components.map(component => [component.id, component]));

const missingEditableNodeIds = contractSet.components
  .filter(component => !editableById.has(component.id))
  .map(component => component.id);
const missingContractIds = editableNodes
  .filter(node => !contractById.has(node.id))
  .map(node => node.id);

const componentAudits = contractSet.components.map(component => {
  const editableNode = editableById.get(component.id);
  return {
    id: component.id,
    selectorMatchesEditableNode: Boolean(
      editableNode && editableNode.selector === component.selector,
    ),
    sourceFilesCovered: Boolean(
      editableNode &&
      editableNode.componentFiles.every(sourceFile => component.sourceFiles.includes(sourceFile)),
    ),
    dynamicValuesPreserved:
      component.dynamicDataPolicy.exactValuesRequired === false &&
      component.dynamicDataPolicy.maskSlots.length > 0,
    validationGateCount: component.validation?.length || 0,
    slotCount: component.slots.length,
    anatomyCount: component.anatomy.length,
  };
});

const report = {
  schemaVersion: 'component-contract-promotion-audit/v1',
  id: 'component-contract-promotion-audit-initial-preview-scaffold',
  runId,
  generatedAt: new Date().toISOString(),
  contractSetPath,
  contractSetId: contractSet.id,
  surfaceId: contractSet.surfaceId,
  componentCount: contractSet.components.length,
  editableNodeCount: editableNodes.length,
  matchedComponentCount: componentAudits.filter(component => component.selectorMatchesEditableNode)
    .length,
  missingEditableNodeIds,
  missingContractIds,
  components: componentAudits,
  assertions: {
    schemaShapeValid: validateContractShape(contractSet),
    allContractsMatchEditableNodes:
      missingEditableNodeIds.length === 0 &&
      componentAudits.every(component => component.selectorMatchesEditableNode),
    allEditableNodesHaveContracts: missingContractIds.length === 0,
    allContractsPreserveDynamicData: componentAudits.every(
      component => component.dynamicValuesPreserved,
    ),
    allContractsHaveValidation: componentAudits.every(
      component => component.validationGateCount > 0,
    ),
    allContractsHaveAnatomyAndSlots: componentAudits.every(
      component => component.slotCount > 0 && component.anatomyCount > 0,
    ),
  },
  notes: [
    'This audit proves reference material was promoted into stable source-loop contracts for the first editable pilot components.',
    'The audit intentionally checks dynamic data preservation instead of exact mock value parity.',
    `Editable nodes inspected: ${unique(editableNodes.map(node => node.id)).join(', ')}`,
  ],
};

assert(
  report.assertions.schemaShapeValid,
  'Component contract set must have the expected schema shape.',
);
assert(
  report.assertions.allContractsMatchEditableNodes,
  'Every component contract must match an editable node selector.',
);
assert(
  report.assertions.allEditableNodesHaveContracts,
  'Every editable node must have a promoted component contract.',
);
assert(
  report.assertions.allContractsPreserveDynamicData,
  'Every component contract must preserve dynamic data.',
);
assert(
  report.assertions.allContractsHaveValidation,
  'Every component contract must declare validation gates.',
);
assert(
  report.assertions.allContractsHaveAnatomyAndSlots,
  'Every component contract must declare anatomy and slots.',
);

const outputPath = path.join(runDir, 'component-contract-promotion-audit.json');
const markdownPath = path.join(runDir, 'component-contract-promotion-audit.md');
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`);
await writeFile(
  markdownPath,
  [
    '# Component Contract Promotion Audit',
    '',
    `Run: \`${runId}\``,
    '',
    `Contract set: \`${contractSetPath}\``,
    '',
    `Matched components: ${report.matchedComponentCount}/${report.componentCount}`,
    '',
    '## Component Coverage',
    '',
    '| Component | Selector Match | Dynamic Data Preserved | Validation Gates | Slots | Anatomy |',
    '|---|---:|---:|---:|---:|---:|',
    ...componentAudits.map(
      component =>
        `| \`${component.id}\` | ${component.selectorMatchesEditableNode ? 'yes' : 'no'} | ${component.dynamicValuesPreserved ? 'yes' : 'no'} | ${component.validationGateCount} | ${component.slotCount} | ${component.anatomyCount} |`,
    ),
    '',
  ].join('\n'),
);

console.log(`component contract promotion audit exported: ${path.relative(repoRoot, outputPath)}`);
