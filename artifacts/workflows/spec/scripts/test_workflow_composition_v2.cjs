#!/usr/bin/env node

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const { check } = require('./check_workflow_composition_v2.cjs');

const source =
  'artifacts/workflows/execution-preparation/default-ai-execution-preparation/workflow.json';
const requirementSource =
  'artifacts/workflows/requirement-realization/functional-requirement-realization/workflow.json';
const loopAssuranceSource =
  'artifacts/workflows/loop-assurance/governance-managed-loop-inspection/workflow.json';
const engineeringEvaluationSource =
  'artifacts/workflows/engineering-evaluation/reward-guided-artifact-improvement-round/workflow.json';

test('default execution preparation workflow is valid', () => {
  const record = JSON.parse(fs.readFileSync(source, 'utf8'));
  assert.deepEqual(check(record), []);
});

test('functional requirement realization workflow is valid', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  assert.deepEqual(check(record), []);
});

test('controller Loop may bind a distinct receipt-evidenced Subject topology', () => {
  const record = JSON.parse(fs.readFileSync(engineeringEvaluationSource, 'utf8'));
  assert.deepEqual(check(record), []);
});

test('subject execution scope requires an explicit Controller Subject boundary', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  record.executionTopologyBindings[0].bindingScope = 'subject_execution';
  assert.ok(
    check(record).some(item => item.startsWith('execution_topology_subject_boundary:')),
  );
});

test('governance management and exact Loop inspection compose by typed ports', () => {
  const record = JSON.parse(fs.readFileSync(loopAssuranceSource, 'utf8'));
  assert.deepEqual(check(record), []);
});

test('package semantic ownership is rejected', () => {
  const record = JSON.parse(fs.readFileSync(source, 'utf8'));
  record.edges[0].gateRefs = ['artifacts/loop-architecture/package/legacy-contract/README.md'];
  assert.ok(check(record).some(item => item.startsWith('legacy_package_semantic_owner:')));
});

test('a Loop port mismatch is rejected', () => {
  const record = JSON.parse(fs.readFileSync(source, 'utf8'));
  record.edges[0].fromPortRef =
    'artifacts/agent-loop/execution-preparation/context-resolution/loop.yaml#port:missing';
  assert.ok(check(record).includes('edge_port_binding:context-to-memory'));
});

test('Component Composition refs must resolve to report-only v2 compositions', () => {
  const record = JSON.parse(fs.readFileSync(source, 'utf8'));
  record.componentCompositionRefs = ['artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation/references/loop-composition-guide.md'];
  assert.ok(check(record).some(item => item.startsWith('component_composition_ref:')));
});

test('a Component Composition requires an explicit execution-topology binding', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  delete record.executionTopologyBindings;
  assert.ok(check(record).some(item => item.startsWith('execution_topology_bindings:')));
});

test('an Architecture-only Workflow topology is valid without a Swarm ref', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  const topology = record.executionTopologyBindings[0].eligibleTopologies[0];
  topology.topologyRequirement = 'architecture_only';
  topology.agentSwarmRef = null;
  assert.deepEqual(check(record), []);
});

test('an Architecture-only Workflow topology rejects an unexpected Swarm ref', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  const topology = record.executionTopologyBindings[0].eligibleTopologies[0];
  topology.topologyRequirement = 'architecture_only';
  assert.ok(
    check(record).some(item => item.startsWith('execution_topology_unexpected_swarm:')),
  );
});

test('a no-topology Workflow binding is valid without Pattern Architecture or Swarm refs', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  const binding = record.executionTopologyBindings[0];
  binding.eligibleTopologies = [
    {
      workflowPatternRef: null,
      workflowPatternId: null,
      coordinationPolicyRef: null,
      agentArchitectureRef: null,
      topologyRequirement: 'none',
      agentSwarmRef: null,
    },
  ];
  binding.closureRequirement =
    'topology_requirement_satisfied_and_required_coordination_closed';
  assert.deepEqual(check(record), []);
});

test('a no-topology Workflow binding rejects reusable topology refs', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  const binding = record.executionTopologyBindings[0];
  const topology = binding.eligibleTopologies[0];
  topology.topologyRequirement = 'none';
  topology.agentSwarmRef = null;
  binding.closureRequirement =
    'topology_requirement_satisfied_and_required_coordination_closed';
  assert.ok(
    check(record).some(item => item.startsWith('execution_topology_unexpected_binding:')),
  );
});

test('a Workflow topology binding rejects a Swarm paired to another Loop architecture', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  record.executionTopologyBindings[0].nodeId = 'prepare-context';
  assert.ok(check(record).some(item => item.startsWith('execution_topology_architecture_pair:')));
});

test('a Workflow topology binding rejects a mismatched pattern coordination policy pair', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  record.executionTopologyBindings[0].eligibleTopologies[0].coordinationPolicyRef =
    'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/bounded-revision/coordination-policy.json';
  assert.ok(check(record).some(item => item.startsWith('execution_topology_workflow_pattern:')));
  assert.ok(check(record).some(item => item.startsWith('execution_topology_pattern_policy_pair:')));
});

test('a Workflow topology binding rejects a mismatched Architecture Swarm pair', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  record.executionTopologyBindings[0].eligibleTopologies[0].agentArchitectureRef =
    'artifacts/agents/research/architectures/component-algorithm-research.pipeline.json';
  assert.ok(check(record).some(item => item.startsWith('execution_topology_swarm_pair:')));
});

test('parallel pattern and Swarm allowlists are rejected by the v2 schema', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  delete record.executionTopologyBindings[0].eligibleTopologies;
  record.executionTopologyBindings[0].eligibleWorkflowPatternIds = ['pipeline'];
  record.executionTopologyBindings[0].eligibleAgentSwarmRefs = [
    'artifacts/agent-swarms/requirement-realization/functional-requirement-realization/swarm.json',
  ];
  assert.ok(check(record).some(item => item.startsWith('workflow_schema:')));
});

test('a Workflow topology binding requires all selected topology and closure outputs', () => {
  const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
  record.executionTopologyBindings[0].requiredComponentOutputIds = ['selected-agent-swarm'];
  assert.ok(check(record).includes('execution_topology_outputs:realization-agent-swarm'));
});

for (const outputId of [
  'artifact-reuse-plan',
  'subject-operation-scope-binding',
  'swarm-agreement-decision',
  'role-context-projection',
  'execution-structure-admission-decision',
  'execution-shape-transition-decision',
]) {
  test(`a Workflow topology binding requires ${outputId}`, () => {
    const record = JSON.parse(fs.readFileSync(requirementSource, 'utf8'));
    record.executionTopologyBindings[0].requiredComponentOutputIds =
      record.executionTopologyBindings[0].requiredComponentOutputIds.filter(id => id !== outputId);
    assert.ok(check(record).includes('execution_topology_outputs:realization-agent-swarm'));
  });
}

test('a Workset Workflow with a Subject receipt requires native-operation guardrails', () => {
  const record = JSON.parse(fs.readFileSync(engineeringEvaluationSource, 'utf8'));
  record.guardrails = record.guardrails.filter(
    item => item !== 'no_controller_intervention_as_subject_operation_evidence',
  );
  assert.ok(
    check(record).includes(
      'subject_operation_guardrail:no_controller_intervention_as_subject_operation_evidence',
    ),
  );
});

test('a Subject receipt input must bind exactly once', () => {
  const record = JSON.parse(fs.readFileSync(engineeringEvaluationSource, 'utf8'));
  record.inputBindings = record.inputBindings.filter(
    binding => binding.workflowInputId !== 'subject-topology-operation-receipt',
  );
  assert.ok(
    check(record).includes(
      'subject_operation_receipt_binding:subject-topology-operation-receipt:0',
    ),
  );
});
