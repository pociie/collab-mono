#!/usr/bin/env node

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const { checkRepository, validateSwarm } = require('./check_agent_swarms.cjs');

const root = process.cwd();
const swarmRef =
  'artifacts/agent-swarms/requirement-realization/functional-requirement-realization/swarm.json';

test('current reusable Agent Swarms converge', () => {
  assert.deepEqual(checkRepository().issues, []);
});

test('member bounds cannot exceed eligible architecture roles', () => {
  const record = JSON.parse(fs.readFileSync(path.join(root, swarmRef), 'utf8'));
  record.memberPolicy.maximumActiveMembers = 99;
  assert.ok(validateSwarm(record, swarmRef).some(issue => issue.endsWith('invalid_member_bounds')));
});

test('one reusable Agent Profile may back multiple logical role instances', () => {
  const ref =
    'artifacts/agent-swarms/evidence-governance/persistent-engineering-workset-lanes/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  const architecture = JSON.parse(
    fs.readFileSync(path.join(root, record.agentArchitectureRef), 'utf8'),
  );
  const logicalLaneIds = new Set(record.memberPolicy.capacityEnvelope.logicalLaneRoleIds);
  const laneProfiles = architecture.roleBindings
    .filter(role => logicalLaneIds.has(role.id))
    .map(role => role.profileRef);
  assert.equal(laneProfiles.length, 5);
  assert.equal(new Set(laneProfiles).size, 1);
  assert.equal(architecture.primaryPattern, 'hierarchical_delegation');
  assert.deepEqual(architecture.nestedPatterns, ['supervisor', 'pipeline', 'generator_validator']);
  assert.deepEqual(validateSwarm(record, ref), []);
});

test('subject-aware Swarm preserves Architecture objective-owning subjects', () => {
  const ref =
    'artifacts/agent-swarms/evidence-governance/persistent-engineering-workset-lanes/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  record.memberSubjectPolicy.subjectRoleIds.pop();
  assert.ok(
    validateSwarm(record, ref).some(issue =>
      issue.endsWith('member_subjects_must_match_architecture'),
    ),
  );
});

test('v3 Swarm rejects an embedded semantic-context policy', () => {
  const ref =
    'artifacts/agent-swarms/evidence-governance/persistent-engineering-workset-lanes/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  record.memberSemanticPolicy = { contextMapRef: 'architecture-specific-context-map' };
  assert.ok(
    validateSwarm(record, ref).some(issue => issue.includes('schema')),
  );
});

test('Swarm coordinator cannot replace an objective-owning subject', () => {
  const ref =
    'artifacts/agent-swarms/evidence-governance/persistent-engineering-workset-lanes/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  record.memberSubjectPolicy.subjectRoleIds.push('controller');
  assert.ok(
    validateSwarm(record, ref).some(issue =>
      issue.includes('coordinator_cannot_replace_objective_owning_subject'),
    ),
  );
});

test('configured hierarchy ceiling must cover coordinator and maximum members', () => {
  const ref =
    'artifacts/agent-swarms/evidence-governance/persistent-engineering-workset-lanes/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  record.memberPolicy.capacityEnvelope.configuredAgentCeiling = 6;
  assert.ok(
    validateSwarm(record, ref).some(issue =>
      issue.endsWith('configured_agent_ceiling_below_topology_bound'),
    ),
  );
});

test('logical capacity lanes must remain eligible role identities', () => {
  const ref =
    'artifacts/agent-swarms/evidence-governance/persistent-engineering-workset-lanes/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  record.memberPolicy.capacityEnvelope.logicalLaneRoleIds.push('missing-lane');
  assert.ok(
    validateSwarm(record, ref).some(issue =>
      issue.endsWith('capacity_lane_role_not_eligible:missing-lane'),
    ),
  );
});

test('runtime assignment identity is rejected from reusable source', () => {
  const record = JSON.parse(fs.readFileSync(path.join(root, swarmRef), 'utf8'));
  record.memberPolicy.workerId = 'worker-1';
  assert.ok(
    validateSwarm(record, swarmRef).some(issue => issue.includes('runtime_state_forbidden')),
  );
});

test('unchanged failure scope is a reusable dispatch boundary', () => {
  const ref =
    'artifacts/agent-swarms/evidence-governance/persistent-engineering-workset-lanes/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  record.dispatchPolicy.unchangedFailureScope = 'runtime_session';
  assert.ok(
    validateSwarm(record, ref).some(issue =>
      issue.includes('/dispatchPolicy/unchangedFailureScope'),
    ),
  );
});

test('shared failure escalation requires explicit evidence', () => {
  const ref =
    'artifacts/agent-swarms/evidence-governance/persistent-engineering-workset-lanes/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  record.dispatchPolicy.sharedFailureScopeEvidenceRequired = false;
  assert.ok(
    validateSwarm(record, ref).some(issue =>
      issue.includes('/dispatchPolicy/sharedFailureScopeEvidenceRequired'),
    ),
  );
});

test('Workflow pattern binding must match the referenced coordination policy', () => {
  const record = JSON.parse(fs.readFileSync(path.join(root, swarmRef), 'utf8'));
  record.topologyCompatibility.workflowPatternBindings[0].coordinationPolicyRef =
    'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/bounded-revision/coordination-policy.json';
  assert.ok(
    validateSwarm(record, swarmRef).some(issue =>
      issue.endsWith('coordination_policy_pattern_mismatch:pipeline'),
    ),
  );
});

test('declared responsibility classes must equal activatable Architecture roles', () => {
  const record = JSON.parse(fs.readFileSync(path.join(root, swarmRef), 'utf8'));
  record.topologyCompatibility.responsibilityClasses.pop();
  assert.ok(
    validateSwarm(record, swarmRef).some(issue =>
      issue.endsWith('responsibility_classes_must_match_activatable_architecture_roles'),
    ),
  );
});

test('Workflow pattern binding modes must respect the six-mode routing policy', () => {
  const ref = 'artifacts/agent-swarms/research/component-algorithm-research/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  const fanOut = record.topologyCompatibility.workflowPatternBindings.find(
    binding => binding.patternId === 'fan_out_fan_in',
  );
  fanOut.compatibleModes.push('loop');
  assert.ok(
    validateSwarm(record, ref).some(issue =>
      issue.endsWith('binding_pattern_not_compatible_with_mode_policy:fan_out_fan_in:loop'),
    ),
  );
});

test('Swarm agreement mechanism must match the selected coordination policy', () => {
  const ref = 'artifacts/agent-swarms/research/component-algorithm-research/swarm.json';
  const record = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  record.topologyCompatibility.workflowPatternBindings[0].agreementPolicy.mechanism =
    'quorum_with_veto';
  assert.ok(
    validateSwarm(record, ref).some(issue =>
      issue.endsWith('agreement_mechanism_policy_mismatch:pipeline'),
    ),
  );
});

test('Swarm agreement roles must resolve to Architecture roles', () => {
  const record = JSON.parse(fs.readFileSync(path.join(root, swarmRef), 'utf8'));
  const agreement = record.topologyCompatibility.workflowPatternBindings[0].agreementPolicy;
  agreement.participantRoleIds.push('unknown-role');
  assert.ok(
    validateSwarm(record, swarmRef).some(issue =>
      issue.endsWith('unknown_agreement_participant:pipeline:unknown-role'),
    ),
  );
});

test('Swarm agreement roles must be activatable by member policy', () => {
  const record = JSON.parse(fs.readFileSync(path.join(root, swarmRef), 'utf8'));
  record.memberPolicy.eligibleRoleIds = record.memberPolicy.eligibleRoleIds.filter(
    roleId => roleId !== 'integration-owner',
  );
  record.topologyCompatibility.responsibilityClasses =
    record.topologyCompatibility.responsibilityClasses.filter(
      responsibility => responsibility !== 'integration_owner',
    );
  assert.ok(
    validateSwarm(record, swarmRef).some(issue =>
      issue.endsWith('agreement_participant_not_activatable:pipeline:integration-owner'),
    ),
  );
});
