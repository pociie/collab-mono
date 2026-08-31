#!/usr/bin/env node

const assert = require('node:assert/strict');
const {
  checkRepository,
  validateLoopDocument,
  validateProjectProfile,
  validateResponsibilityCatalog,
} = require('./check_agent_composition.cjs');

const baseline = checkRepository();
assert.deepEqual(baseline.issues, [], `baseline issues: ${baseline.issues.join('\n')}`);

const context = {
  catalogRef: 'catalog.json',
  authorityMapRef: 'authority.json',
  mergeOrder: ['framework_default', 'project_profile', 'loop_local', 'user_runtime_selection'],
  sourceLayers: new Set([
    'framework_default',
    'project_profile',
    'loop_local',
    'user_runtime_selection',
  ]),
  authorityModes: new Set(['coordination_only', 'subtree_integration']),
  responsibilities: new Set(['orchestrator', 'integration_owner']),
  humanGates: new Set(['product_direction']),
  coordinatorModes: new Set(['local_owner', 'coordination_and_integration', 'coordination_only']),
  projectProfiles: new Map(),
};
const invalid = {
  fixedAgents: ['orchestrator'],
  agentComposition: {
    frameworkCatalogRef: 'catalog.json',
    projectAuthorityMapRef: 'authority.json',
    contractMergeOrder: context.mergeOrder,
    coordinatorMode: 'coordination_only',
    projectSources: [],
    bindings: [
      {
        agentId: 'orchestrator',
        responsibilityClass: 'orchestrator',
        sourceLayer: 'framework_default',
        activation: 'fixed',
        authorityMode: 'coordination_only',
        outcomeContract: 'coordinated',
        outputContract: 'ledger',
        decisionScopes: ['routing'],
        nonAuthority: ['integration'],
        delegationPolicy: { allowed: false, maxDepth: 0, maxChildren: 0, selfClaim: 'forbidden' },
        commitBoundary: 'integration',
        escalationTriggers: ['product_direction'],
      },
    ],
    humanGates: ['unknown_gate'],
    unresolvedPolicy: 'continue_anyway',
  },
};
const issues = validateLoopDocument(invalid, 'synthetic/loop.yaml', context);
assert(issues.some(issue => issue.includes('no commit boundary')));
assert(issues.some(issue => issue.includes('separate integration_owner')));
assert(issues.some(issue => issue.includes('unknown human gate')));
assert(issues.some(issue => issue.includes('unresolvedPolicy')));

const profileCatalog = {
  authorityModes: ['independent_validation'],
  responsibilities: [{ id: 'validator', defaultAuthorityMode: 'independent_validation' }],
};
const profileMapping = {
  agentId: 'example-reviewer',
  responsibilityClass: 'validator',
  authorityMode: 'independent_validation',
  defaultOutputContract: 'example-review-report',
};
const invalidProfile = {
  role: {
    name: 'example-reviewer',
    purpose: 'Review one candidate.',
    output_contract: 'example-review-report',
    required_evidence: ['candidate'],
    skills: ['artifacts/agents/agent-operation/skill/loop-operation-modeling-cli/SKILL.md'],
    stop_conditions: ['candidate changed'],
    reporting: ['findings'],
  },
};
const profileIssues = validateProjectProfile(
  invalidProfile,
  'synthetic/profile.yaml',
  profileMapping,
  profileCatalog,
);
assert(profileIssues.some(issue => issue.includes("must have required property 'profile'")));
assert(
  profileIssues.some(issue => issue.includes("must have required property 'model_cost_bounds'")),
);

const validProfile = {
  profile: {
    version: 1,
    lifecycle_status: 'report_only_candidate',
    owner_ref: 'owner:example',
    review_triggers: ['output_contract_change'],
    retirement: { replacement_ref: null, removal_gate: 'no_current_loop_binding' },
  },
  role: {
    ...invalidProfile.role,
    model_cost_bounds: {
      allowed_quality_classes: ['balanced'],
      allowed_reasoning_efforts: ['medium'],
      allowed_service_classes: ['standard'],
      max_attempts: 2,
      max_automatic_escalations: 0,
      cost_envelope_policy_ref: 'independent-validation',
    },
  },
};
assert.deepEqual(
  validateProjectProfile(validProfile, 'synthetic/profile.yaml', profileMapping, profileCatalog),
  [],
);
const partialInstructionBundle = JSON.parse(JSON.stringify(validProfile));
partialInstructionBundle.role.instruction_bundle_schema = 'reusable-agent-instruction-bundle/v1';
partialInstructionBundle.role.persona = {
  stance: 'skeptical',
  communication_style: 'concise',
  epistemic_posture: 'preserve unknowns',
  must_not_imply: ['authority'],
  authority_effect: 'none',
};
const partialBundleIssues = validateProjectProfile(
  partialInstructionBundle,
  'synthetic/profile.yaml',
  profileMapping,
  profileCatalog,
);
assert(
  partialBundleIssues.some(issue =>
    issue.includes("must have required property 'instruction_contract'"),
  ),
);
const catalogIssues = validateResponsibilityCatalog({ status: 'active' }, 'synthetic/catalog.json');
assert(catalogIssues.some(issue => issue.includes('must remain report_only')));
assert(catalogIssues.some(issue => issue.includes('missing component responsibility workflow')));
console.log('agent composition checker tests passed');
