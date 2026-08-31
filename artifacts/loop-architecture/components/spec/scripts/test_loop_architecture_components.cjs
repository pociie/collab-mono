#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const { loadUnits, validateUnits } = require('./check_loop_architecture_components.cjs');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('current Loop Architecture components conform', () => {
  assert.deepEqual(validateUnits(loadUnits()), []);
});

test('Agent Swarm cannot be injected from the Agent Architecture owner root', () => {
  const units = clone(loadUnits());
  const component = units.find(unit => unit.record.id.includes('agent-architecture-coordination'));
  const port = component.record.artifactPorts.find(candidate => candidate.role === 'agent_swarm');
  port.defaultArtifactRefs = [
    'artifacts/agents/requirement-realization/architectures/requirement-realization.pipeline.json',
  ];
  assert.ok(validateUnits(units).some(item => item.includes('outside accepted roots')));
});

test('components cannot inline an Agent Architecture role graph', () => {
  const units = clone(loadUnits());
  units[0].record.roleBindings = [];
  assert.ok(validateUnits(units).some(item => item.includes('forbidden inline or runtime field')));
});

test('components require a local compliance descriptor', () => {
  const units = clone(loadUnits());
  units[0].record.complianceRef =
    'artifacts/loop-architecture/components/spec/missing-compliance.json';
  assert.ok(validateUnits(units).some(item => item.includes('complianceRef must equal')));
});

test('components cannot bind another component algorithm as local', () => {
  const units = clone(loadUnits());
  const component = units.find(unit => unit.record.id.includes('execution-routing'));
  const port = component.record.artifactPorts.find(
    candidate => candidate.role === 'architecture_algorithm',
  );
  port.acceptedRoots = [
    'artifacts/loop-architecture/components/adaptive-execution-control/algorithms/',
  ];
  assert.ok(validateUnits(units).some(item => item.includes('local algorithm root')));
});

test('components can inject only patterns bound to their framework capability', () => {
  const units = clone(loadUnits());
  const routing = units.find(unit => unit.record.id.includes('execution-routing'));
  const workflow = units.find(unit => unit.record.id.includes('agentic-architecture'));
  const port = routing.record.artifactPorts.find(candidate => candidate.role === 'routing_pattern');
  port.acceptedRoots = ['artifacts/loop-architecture/components/agentic-architecture/patterns/'];
  port.defaultArtifactRefs = [
    workflow.record.artifactPorts.find(candidate => candidate.role === 'workflow_pattern')
      .defaultArtifactRefs[0],
  ];
  assert.ok(
    validateUnits(units).some(item =>
      item.includes('must bind back to the component that injects its framework policy'),
    ),
  );
});
