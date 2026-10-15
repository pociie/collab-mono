#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  readJson: readInputExample,
  semanticFindings: inputSemanticFindings,
} = require('../../default-ai-execution-control/scripts/check_input_contract_examples.cjs');
const { loadUnits, validateUnits } = require('./check_loop_architecture_compositions.cjs');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('current Loop Architecture compositions conform', () => {
  assert.deepEqual(validateUnits(loadUnits()), []);
});

test('every artifact port must be injected', () => {
  const units = clone(loadUnits());
  units[0].record.injections.pop();
  assert.ok(validateUnits(units).some(item => item.includes('missing injection')));
});

test('every composition input must be bound', () => {
  const units = clone(loadUnits());
  units[0].record.inputBindings = units[0].record.inputBindings.filter(
    binding => binding.inputId !== 'artifact-candidate-projection',
  );
  assert.ok(validateUnits(units).some(item => item.includes('is not bound')));
});

test('normal component edges must remain acyclic', () => {
  const units = clone(loadUnits());
  units[0].record.edges.push({
    from: { componentId: 'adaptive-control', portId: 'reassessment-decision' },
    to: { componentId: 'workflow-coordination', portId: 'workflow-execution-snapshot' },
  });
  assert.ok(validateUnits(units).some(item => item.includes('must be acyclic')));
});

test('Agent Swarm candidates must bind an injected Agent Architecture candidate', () => {
  const units = clone(loadUnits());
  const injection = units[0].record.injections.find(
    item => item.artifactPortId === 'agent-architecture-candidates',
  );
  injection.source.artifactRefs = [
    'artifacts/agents/execution-preparation/architectures/focused-preparation-generator-validator.json',
  ];
  assert.ok(
    validateUnits(units).some(item =>
      item.includes('must reference an injected Agent Architecture candidate'),
    ),
  );
});

test('static Agent Architecture and Agent Swarm candidates are non-exhaustive snapshots', () => {
  const units = clone(loadUnits());
  const injection = units[0].record.injections.find(
    item => item.artifactPortId === 'agent-architecture-candidates',
  );
  delete injection.source.candidateSetSemantics;
  assert.ok(validateUnits(units).some(item => item.includes('must be non-exhaustive snapshots')));
});

test('qualified Knowledge candidates preserve normalized kind and matching revision', () => {
  const projection = readInputExample('examples/artifact-candidate-projection.v2.example.json');
  projection.candidates[0].knowledgeMetadata.contentRevision = 'stale-content-revision';
  assert.ok(inputSemanticFindings(projection).some(item => item.includes('content revision')));
});

test('coordination receives Agent Architecture and Agent Swarm from topology selection', () => {
  const units = clone(loadUnits());
  const injection = units[0].record.injections.find(
    item => item.artifactPortId === 'agent-architecture',
  );
  injection.source = {
    kind: 'artifact_refs',
    artifactRefs: [
      'artifacts/agents/requirement-realization/architectures/requirement-realization.pipeline.json',
    ],
  };
  assert.ok(
    validateUnits(units).some(item =>
      item.includes('Agent Architecture coordination injection must come from topology selection'),
    ),
  );
});

test('mode activation and stage policies stay aligned', () => {
  const units = clone(loadUnits());
  const binding = units[0].record.modeActivation.modes.find(item => item.mode === 'loop');
  binding.activeStageIds.pop();
  assert.ok(
    validateUnits(units).some(item => item.includes('active stages do not match stage policy')),
  );
});

test('every stage belongs to exactly one domain concern', () => {
  const units = clone(loadUnits());
  units[0].record.domainConcerns.groups[2].stageIds.pop();
  assert.ok(
    validateUnits(units).some(item => item.includes('is not assigned to a domain concern')),
  );

  const duplicateUnits = clone(loadUnits());
  duplicateUnits[0].record.domainConcerns.groups[1].stageIds.push('routing');
  assert.ok(
    validateUnits(duplicateUnits).some(item =>
      item.includes('is assigned to more than one domain concern'),
    ),
  );
});

test('domain concerns exclude task-specific artifacts and preserve native ownership', () => {
  const [unit] = loadUnits();
  assert.equal(
    unit.record.domainConcerns.taskSpecificArtifactDisposition,
    'exclude_from_domain_grouping',
  );
  assert.equal(unit.record.domainConcerns.nativeComponentOwnership, 'preserve_by_reference');
  assert.ok(unit.record.domainConcerns.groups.every(group => group.stageIds.length >= 2));
});

test('composition cannot store a prompt body', () => {
  const units = clone(loadUnits());
  units[0].record.promptBody = 'forbidden';
  assert.ok(validateUnits(units).some(item => item.includes('forbidden inline or runtime field')));
});

test('central artifact catalogs remain prohibited', () => {
  const units = clone(loadUnits());
  units[0].record.artifactAssembly.centralCatalogAllowed = true;
  assert.ok(validateUnits(units).some(item => item.includes('centralCatalogAllowed')));
});
