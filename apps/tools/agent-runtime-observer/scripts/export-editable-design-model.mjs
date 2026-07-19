import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../../../..');
const defaultRunId = '2026-07-09-module-priority-preview-scaffold';
const runId = process.argv.find((arg, index) => index > 1 && !arg.startsWith('--')) || defaultRunId;
const runDir = path.join(repoRoot, 'resources/artifacts/design-editor/runs', runId);
const editableModelPath = 'apps/tools/agent-runtime-observer/src/contracts/editableDesignModel.ts';
const contractSetPath =
  'resources/plan/design/frontend-design-source-loop/contracts/agent-runtime-observer-option-e-component-contracts.json';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function parseStringArray(block, propertyName) {
  const match = block.match(new RegExp(`${propertyName}: \\[([\\s\\S]*?)\\]`));
  if (!match) return [];
  return [...match[1].matchAll(/'([^']+)'/g)].map(item => item[1]);
}

function parseEditableProperties(block) {
  const match = block.match(/editableProperties: \[([\s\S]*?)\],\n    writeScopes:/);
  if (!match) return [];
  return [...match[1].matchAll(/\{\n([\s\S]*?)\n      \}/g)]
    .map(propertyMatch => {
      const propertyBlock = propertyMatch[1];
      return {
        id: propertyBlock.match(/id: '([^']+)'/)?.[1],
        kind: propertyBlock.match(/kind: '([^']+)'/)?.[1],
        target: propertyBlock.match(/target: "([^"]+)"/)?.[1],
        previewAdapter: propertyBlock.match(/previewAdapter: '([^']+)'/)?.[1],
        sourceAdapter: propertyBlock.match(/sourceAdapter: '([^']+)'/)?.[1],
        validationGate: propertyBlock.match(/validationGate: '([^']+)'/)?.[1],
      };
    })
    .filter(property => property.id && property.kind && property.target && property.previewAdapter);
}

function parseEditableNodes(source) {
  const blocks = [...source.matchAll(/\n  \{\n([\s\S]*?)\n  \},/g)];
  return blocks
    .map(match => {
      const block = match[1];
      const id = block.match(/id: '([^']+)'/)?.[1];
      const label = block.match(/label: '([^']+)'/)?.[1];
      const group = block.match(/group: '([^']+)'/)?.[1];
      const selector = block.match(/selector: "([^"]+)"/)?.[1];
      return {
        id,
        label,
        group,
        selector,
        componentFiles: parseStringArray(block, 'componentFiles'),
        editableProperties: parseEditableProperties(block),
        writeScopes: parseStringArray(block, 'writeScopes'),
        validationGates: parseStringArray(block, 'validationGates'),
      };
    })
    .filter(node => node.id && node.label && node.group && node.selector);
}

function validateModelShape(model) {
  return (
    model.schemaVersion === 'editable-design-model/v1' &&
    model.surfaceId === 'agent-runtime-observer' &&
    Array.isArray(model.nodes) &&
    model.nodes.every(
      node =>
        node.id &&
        node.label &&
        node.group &&
        node.selector &&
        Array.isArray(node.componentFiles) &&
        Array.isArray(node.subparts) &&
        Array.isArray(node.slots) &&
        Array.isArray(node.editableProperties) &&
        node.editableProperties.every(
          property => property.id && property.kind && property.target && property.previewAdapter,
        ) &&
        Array.isArray(node.writeScopes) &&
        Array.isArray(node.validationGates),
    )
  );
}

const editableSource = await readFile(path.join(repoRoot, editableModelPath), 'utf8');
const contractSet = JSON.parse(await readFile(path.join(repoRoot, contractSetPath), 'utf8'));
const contractById = new Map(contractSet.components.map(component => [component.id, component]));
const nodes = parseEditableNodes(editableSource).map(node => {
  const contract = contractById.get(node.id);
  return {
    ...node,
    subparts:
      contract?.anatomy.map(part => ({
        id: part.id,
        selector: part.selector,
        role: part.role,
      })) || [],
    slots:
      contract?.slots.map(slot => ({
        id: slot.id,
        role: slot.role,
        valuePolicy: slot.valuePolicy,
      })) || [],
  };
});

const model = {
  schemaVersion: 'editable-design-model/v1',
  surfaceId: 'agent-runtime-observer',
  sourcePlan: 'resources/plan/design/frontend-design-loop-editor-development-plan.md',
  nodes,
};

const contractIds = new Set(contractSet.components.map(component => component.id));
const modelIds = new Set(nodes.map(node => node.id));
const missingContractIds = nodes.filter(node => !contractIds.has(node.id)).map(node => node.id);
const missingModelIds = contractSet.components
  .filter(component => !modelIds.has(component.id))
  .map(component => component.id);

assert(
  validateModelShape(model),
  'Editable design model export must match editable-design-model/v1 shape.',
);
assert(
  missingContractIds.length === 0,
  `Editable model nodes without component contracts: ${missingContractIds.join(', ')}`,
);
assert(
  missingModelIds.length === 0,
  `Component contracts without editable model nodes: ${missingModelIds.join(', ')}`,
);
assert(
  nodes.every(node => node.subparts.length > 0 && node.slots.length > 0),
  'Every editable node must be enriched with contract anatomy and slots.',
);
assert(
  nodes.every(node => node.writeScopes.length > 0),
  'Every editable node must declare write scopes.',
);
assert(
  nodes.every(node => node.validationGates.length > 0),
  'Every editable node must declare validation gates.',
);

const outputPath = path.join(runDir, 'editable-design-model.json');
const markdownPath = path.join(runDir, 'editable-design-model.md');
await writeFile(outputPath, `${JSON.stringify(model, null, 2)}\n`);
await writeFile(
  markdownPath,
  [
    '# Editable Design Model Export',
    '',
    `Run: \`${runId}\``,
    '',
    `Source: \`${editableModelPath}\``,
    '',
    `Contract set: \`${contractSetPath}\``,
    '',
    '| Node | Properties | Subparts | Slots | Write Scopes |',
    '|---|---:|---:|---:|---:|',
    ...nodes.map(
      node =>
        `| \`${node.id}\` | ${node.editableProperties.length} | ${node.subparts.length} | ${node.slots.length} | ${node.writeScopes.length} |`,
    ),
    '',
  ].join('\n'),
);

console.log(`editable design model exported: ${path.relative(repoRoot, outputPath)}`);
