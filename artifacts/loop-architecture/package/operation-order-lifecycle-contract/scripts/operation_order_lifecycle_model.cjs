'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE_ROOT, '../../../..');
const PHASE05_PATH =
  'artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json';
const PHASE10_PATH =
  'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/examples/artifact-semantic-rule-responsibility-catalog.candidate.json';
const PHASE05_PLAN_PATH =
  'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/05-domain-model-and-context-map-qualification.md';
const PHASE10_PLAN_PATH =
  'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/10-semantic-rules-and-responsibility-ownership.md';
const SCHEMA_PATH =
  'artifacts/loop-architecture/package/operation-order-lifecycle-contract/schemas/operation-order-lifecycle-contract.schema.json';
const PROPERTY_PATH =
  'artifacts/loop-architecture/package/operation-order-lifecycle-contract/vocabularies/property-semantics.json';
const CANDIDATE_PATH =
  'artifacts/loop-architecture/package/operation-order-lifecycle-contract/examples/operation-order-lifecycle.candidate.json';

const EDGE_TYPES = [
  'hard',
  'optional',
  'parallel_safe',
  'recovery',
  'invalidation',
  'separate_authority',
];
const REQUIRED_LIFECYCLES = [
  'mode',
  'coordinator',
  'pattern',
  'role',
  'execution_surface',
  'reusable_artifact',
  'worktree',
  'git',
  'contribution',
  'assignment',
  'session',
  'provider_effect',
  'validation',
  'acceptance',
  'delivery',
  'settlement',
  'loop_package',
  'documentation',
  'plan_readiness',
  'run',
  'phase',
  'agent',
  'conformance',
];

const SOURCE_PATHS = [
  'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/20-operation-order-and-lifecycle-vocabulary.md',
  'docs/operations/agent-workflow.md',
  'docs/report/engineering-work-operation/problem.md',
  'docs/report/engineering-work-operation/solution.md',
  'artifacts/loop-architecture/core/pre-route-workflow-resolution.md',
  'artifacts/loop-architecture/package/operation-modeling-framework-contract/README.md',
  PHASE05_PLAN_PATH,
  PHASE10_PLAN_PATH,
  PHASE05_PATH,
  PHASE10_PATH,
  SCHEMA_PATH,
];

function sha(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map(key => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(REPOSITORY_ROOT, relativePath), 'utf8'));
}

function internalDigest(record, physicalMeasurementPaths = []) {
  const copy = JSON.parse(JSON.stringify(record));
  delete copy.integrity.digest;
  for (const pathParts of physicalMeasurementPaths) {
    let cursor = copy;
    for (const part of pathParts.slice(0, -1)) cursor = cursor?.[part];
    if (cursor) delete cursor[pathParts.at(-1)];
  }
  return sha(canonical(copy));
}

function planRevision(relativePath) {
  const text = fs.readFileSync(path.join(REPOSITORY_ROOT, relativePath), 'utf8');
  const match = text.match(/^- Phase revision: `([0-9]+)`$/m);
  if (!match) throw new Error(`phase revision missing from ${relativePath}`);
  return Number(match[1]);
}

function sourceBinding(relativePath) {
  const bytes = fs.readFileSync(path.join(REPOSITORY_ROOT, relativePath));
  return { sourceRef: relativePath, digest: sha(bytes), mode: 'digest_bound_read_only' };
}

const NODE_SPECS = [
  ['node:intake:current-facts', 'intake', 'architecture_language_and_boundaries', 'effective'],
  ['node:scope:bounded-active-slice', 'scope', 'work_coordination_and_phase_control', 'effective'],
  [
    'node:routing:preliminary-hypothesis',
    'routing',
    'routing_and_pattern_selection',
    'preliminary',
  ],
  ['node:routing:effective-six-mode', 'routing', 'routing_and_pattern_selection', 'effective'],
  [
    'node:architecture:workflow-agent',
    'architecture',
    'routing_and_pattern_selection',
    'effective',
  ],
  [
    'node:domain:contract-closure',
    'domain_closure',
    'architecture_language_and_boundaries',
    'effective',
  ],
  [
    'node:artifact:reusable-resolution',
    'artifact_resolution',
    'workflow_loop_and_dynamic_composition',
    'effective',
  ],
  ['node:readiness:inputs-frozen', 'readiness', 'work_coordination_and_phase_control', 'effective'],
  [
    'node:readiness:responsibility',
    'readiness',
    'agent_responsibility_and_instruction_quality',
    'effective',
  ],
  [
    'node:readiness:capability',
    'readiness',
    'runtime_capability_tools_and_environment',
    'effective',
  ],
  [
    'node:readiness:effect-authority',
    'readiness',
    'authority_admission_and_assurance',
    'effective',
  ],
  ['node:readiness:phase', 'readiness', 'work_coordination_and_phase_control', 'effective'],
  [
    'node:readiness:exact-join',
    'readiness_join',
    'work_coordination_and_phase_control',
    'effective',
  ],
  [
    'node:preflight:worktree-tool',
    'preflight',
    'worktree_source_control_and_delivery',
    'effective',
  ],
  ['node:admission:instruction', 'admission', 'authority_admission_and_assurance', 'effective'],
  [
    'node:execution:materialization',
    'execution',
    'execution_handoff_synthesis_and_review',
    'effective',
  ],
  [
    'node:validation:exact-candidate',
    'validation',
    'quality_gates_evaluation_and_promotion',
    'effective',
  ],
  [
    'node:acceptance:owner-decision',
    'acceptance',
    'quality_gates_evaluation_and_promotion',
    'effective',
  ],
  ['node:delivery:integration', 'delivery', 'worktree_source_control_and_delivery', 'effective'],
  ['node:settlement:resources', 'settlement', 'runtime_state_lifecycle_and_recovery', 'effective'],
  [
    'node:observation:joined-outcome',
    'observation',
    'observability_feedback_and_improvement',
    'effective',
  ],
  [
    'node:fact:canonical-runtime',
    'investigation',
    'runtime_state_lifecycle_and_recovery',
    'effective',
  ],
  ['node:evidence:immutable', 'investigation', 'knowledge_context_and_evidence', 'effective'],
  [
    'node:review:publication',
    'investigation',
    'execution_handoff_synthesis_and_review',
    'effective',
  ],
  [
    'node:causal:evidence-assessment',
    'causal_assessment',
    'quality_gates_evaluation_and_promotion',
    'effective',
  ],
  ['node:narrative:topic-update', 'narrative', 'knowledge_context_and_evidence', 'effective'],
  [
    'node:knowledge:optional-promotion',
    'knowledge_promotion',
    'knowledge_context_and_evidence',
    'preliminary',
  ],
  [
    'node:legacy:source-digest-preserved',
    'deprecated_root',
    'artifact_memory_privacy_and_retention',
    'effective',
  ],
  [
    'node:legacy:destination-materialized',
    'deprecated_root',
    'artifact_memory_privacy_and_retention',
    'effective',
  ],
  [
    'node:legacy:consumers-cut-over',
    'deprecated_root',
    'artifact_memory_privacy_and_retention',
    'effective',
  ],
  [
    'node:legacy:relocation-validated',
    'deprecated_root',
    'quality_gates_evaluation_and_promotion',
    'effective',
  ],
  [
    'node:legacy:owner-accepted',
    'deprecated_root',
    'authority_admission_and_assurance',
    'effective',
  ],
  [
    'node:legacy:root-deleted',
    'deprecated_root',
    'artifact_memory_privacy_and_retention',
    'effective',
  ],
  [
    'node:legacy:no-recreation-enforced',
    'deprecated_root',
    'artifact_memory_privacy_and_retention',
    'effective',
  ],
  [
    'trigger:objective-change',
    'change_trigger',
    'work_coordination_and_phase_control',
    'not_applicable',
  ],
  ['trigger:context-change', 'change_trigger', 'knowledge_context_and_evidence', 'not_applicable'],
  [
    'trigger:instruction-change',
    'change_trigger',
    'agent_responsibility_and_instruction_quality',
    'not_applicable',
  ],
  [
    'trigger:head-tree-change',
    'change_trigger',
    'worktree_source_control_and_delivery',
    'not_applicable',
  ],
  [
    'trigger:assignment-change',
    'change_trigger',
    'work_coordination_and_phase_control',
    'not_applicable',
  ],
  [
    'trigger:adapter-capability-change',
    'change_trigger',
    'runtime_capability_tools_and_environment',
    'not_applicable',
  ],
  [
    'trigger:owner-rule-contract-change',
    'change_trigger',
    'architecture_language_and_boundaries',
    'not_applicable',
  ],
  [
    'trigger:lifecycle-change',
    'change_trigger',
    'runtime_state_lifecycle_and_recovery',
    'not_applicable',
  ],
].map(([nodeId, stage, domainId, decisionSemantics]) => ({
  nodeId,
  stage,
  domainId,
  decisionSemantics,
  authorityEffect: 'none',
}));

const CLAIMS = [
  ['claim:minimum-operation-chain', 'Phase 20 execution contract items 11-13', null],
  ['claim:preliminary-not-effective', 'Phase 20 execution contract item 4', null],
  ['claim:readiness-parallel-safe', 'Phase 20 execution contract item 14', null],
  ['claim:recovery-and-reassessment', 'Phase 20 execution contract items 5 and 14', null],
  ['claim:causal-investigation-boundary', 'Phase 20 execution contract items 7-8', null],
  ['claim:deprecated-root-order', 'Phase 20 execution contract item 9', null],
  ['claim:separate-authority', 'Phase 20 completion contract authority boundary', null],
].map(([claimId, statement, exclusion]) => ({ claimId, statement, exclusion, edgeRefs: [] }));

const EDGES = [];
function edge(edgeId, type, from, to, bindingRef, claimId) {
  EDGES.push({ edgeId, type, from, to, bindingRef, claimRefs: [claimId], authorityEffect: 'none' });
}

const hardChain = [
  [
    'current-to-slice',
    'node:intake:current-facts',
    'node:scope:bounded-active-slice',
    'binding:same:coordination',
  ],
  [
    'slice-to-mode',
    'node:scope:bounded-active-slice',
    'node:routing:effective-six-mode',
    'binding:context-to-routing',
  ],
  [
    'mode-to-architecture',
    'node:routing:effective-six-mode',
    'node:architecture:workflow-agent',
    'binding:same:routing',
  ],
  [
    'architecture-to-domain',
    'node:architecture:workflow-agent',
    'node:domain:contract-closure',
    'binding:routing-to-workflow',
  ],
  [
    'domain-to-artifact',
    'node:domain:contract-closure',
    'node:artifact:reusable-resolution',
    'binding:routing-to-workflow',
  ],
  [
    'artifact-to-ready-input',
    'node:artifact:reusable-resolution',
    'node:readiness:inputs-frozen',
    'binding:workflow-to-agent',
  ],
];
for (const [id, from, to, binding] of hardChain)
  edge(`edge:hard:${id}`, 'hard', from, to, binding, 'claim:minimum-operation-chain');
for (const [suffix, target, binding] of [
  ['responsibility', 'node:readiness:responsibility', 'binding:workflow-to-agent'],
  ['capability', 'node:readiness:capability', 'binding:authority-to-capability'],
  ['authority', 'node:readiness:effect-authority', 'binding:same:authority'],
  ['phase', 'node:readiness:phase', 'binding:same:coordination'],
]) {
  edge(
    `edge:hard:ready-input-to-${suffix}`,
    'hard',
    'node:readiness:inputs-frozen',
    target,
    binding,
    'claim:minimum-operation-chain',
  );
  edge(
    `edge:hard:${suffix}-to-ready-join`,
    'hard',
    target,
    'node:readiness:exact-join',
    binding,
    'claim:minimum-operation-chain',
  );
}
for (const [id, from, to, binding] of [
  [
    'ready-to-preflight',
    'node:readiness:exact-join',
    'node:preflight:worktree-tool',
    'binding:worktree-to-execution',
  ],
  [
    'preflight-to-admission',
    'node:preflight:worktree-tool',
    'node:admission:instruction',
    'binding:same:authority',
  ],
  [
    'admission-to-execution',
    'node:admission:instruction',
    'node:execution:materialization',
    'binding:coordination-to-execution',
  ],
  [
    'execution-to-validation',
    'node:execution:materialization',
    'node:validation:exact-candidate',
    'binding:observation-to-quality',
  ],
  [
    'validation-to-acceptance',
    'node:validation:exact-candidate',
    'node:acceptance:owner-decision',
    'binding:same:quality',
  ],
  [
    'acceptance-to-delivery',
    'node:acceptance:owner-decision',
    'node:delivery:integration',
    'binding:worktree-to-execution',
  ],
  [
    'delivery-to-settlement',
    'node:delivery:integration',
    'node:settlement:resources',
    'binding:execution-to-lifecycle',
  ],
  [
    'settlement-to-observation',
    'node:settlement:resources',
    'node:observation:joined-outcome',
    'binding:lifecycle-to-observation',
  ],
])
  edge(`edge:hard:${id}`, 'hard', from, to, binding, 'claim:minimum-operation-chain');

edge(
  'edge:optional:facts-to-preliminary',
  'optional',
  'node:intake:current-facts',
  'node:routing:preliminary-hypothesis',
  'binding:same:routing',
  'claim:preliminary-not-effective',
);
edge(
  'edge:separate-authority:preliminary-to-effective',
  'separate_authority',
  'node:routing:preliminary-hypothesis',
  'node:routing:effective-six-mode',
  'binding:same:routing',
  'claim:preliminary-not-effective',
);
for (const [a, b] of [
  ['node:readiness:responsibility', 'node:readiness:capability'],
  ['node:readiness:responsibility', 'node:readiness:effect-authority'],
  ['node:readiness:capability', 'node:readiness:phase'],
  ['node:readiness:effect-authority', 'node:readiness:phase'],
])
  edge(
    `edge:parallel:${a.split(':').at(-1)}-${b.split(':').at(-1)}`,
    'parallel_safe',
    a,
    b,
    'binding:same:coordination',
    'claim:readiness-parallel-safe',
  );

for (const [id, from, to, binding] of [
  [
    'validation-to-execution',
    'node:validation:exact-candidate',
    'node:execution:materialization',
    'binding:observation-to-quality',
  ],
  [
    'acceptance-to-validation',
    'node:acceptance:owner-decision',
    'node:validation:exact-candidate',
    'binding:same:quality',
  ],
  [
    'delivery-to-validation',
    'node:delivery:integration',
    'node:validation:exact-candidate',
    'binding:worktree-to-execution',
  ],
  [
    'settlement-to-delivery',
    'node:settlement:resources',
    'node:delivery:integration',
    'binding:execution-to-lifecycle',
  ],
])
  edge(`edge:recovery:${id}`, 'recovery', from, to, binding, 'claim:recovery-and-reassessment');

for (const [id, from, to, binding] of [
  [
    'observation-to-fact',
    'node:observation:joined-outcome',
    'node:fact:canonical-runtime',
    'binding:lifecycle-to-observation',
  ],
  [
    'fact-to-evidence',
    'node:fact:canonical-runtime',
    'node:evidence:immutable',
    'binding:same:knowledge',
  ],
  [
    'evidence-to-review',
    'node:evidence:immutable',
    'node:review:publication',
    'binding:coordination-to-execution',
  ],
  [
    'review-to-causal',
    'node:review:publication',
    'node:causal:evidence-assessment',
    'binding:observation-to-quality',
  ],
  [
    'causal-to-narrative',
    'node:causal:evidence-assessment',
    'node:narrative:topic-update',
    'binding:same:knowledge',
  ],
])
  edge(`edge:hard:${id}`, 'hard', from, to, binding, 'claim:causal-investigation-boundary');
edge(
  'edge:optional:narrative-to-knowledge',
  'optional',
  'node:narrative:topic-update',
  'node:knowledge:optional-promotion',
  'binding:same:knowledge',
  'claim:causal-investigation-boundary',
);
edge(
  'edge:separate-authority:review-to-acceptance',
  'separate_authority',
  'node:review:publication',
  'node:acceptance:owner-decision',
  'binding:same:quality',
  'claim:separate-authority',
);
edge(
  'edge:separate-authority:completion-to-settlement',
  'separate_authority',
  'node:execution:materialization',
  'node:settlement:resources',
  'binding:execution-to-lifecycle',
  'claim:separate-authority',
);

const legacyChain = [
  [
    'digest-to-destination',
    'node:legacy:source-digest-preserved',
    'node:legacy:destination-materialized',
    'binding:same:artifact',
  ],
  [
    'destination-to-cutover',
    'node:legacy:destination-materialized',
    'node:legacy:consumers-cut-over',
    'binding:same:artifact',
  ],
  [
    'cutover-to-validation',
    'node:legacy:consumers-cut-over',
    'node:legacy:relocation-validated',
    'binding:observation-to-quality',
  ],
  [
    'validation-to-owner',
    'node:legacy:relocation-validated',
    'node:legacy:owner-accepted',
    'binding:same:authority',
  ],
  [
    'owner-to-deletion',
    'node:legacy:owner-accepted',
    'node:legacy:root-deleted',
    'binding:deprecated-root',
  ],
  [
    'deletion-to-no-recreation',
    'node:legacy:root-deleted',
    'node:legacy:no-recreation-enforced',
    'binding:deprecated-root',
  ],
];
for (const [id, from, to, binding] of legacyChain)
  edge(`edge:hard:legacy-${id}`, 'hard', from, to, binding, 'claim:deprecated-root-order');

for (const [id, trigger, target, binding] of [
  [
    'objective',
    'trigger:objective-change',
    'node:scope:bounded-active-slice',
    'binding:same:coordination',
  ],
  [
    'context',
    'trigger:context-change',
    'node:scope:bounded-active-slice',
    'binding:same:knowledge',
  ],
  [
    'instruction',
    'trigger:instruction-change',
    'node:admission:instruction',
    'binding:workflow-to-agent',
  ],
  [
    'head-tree',
    'trigger:head-tree-change',
    'node:preflight:worktree-tool',
    'binding:worktree-to-execution',
  ],
  [
    'assignment',
    'trigger:assignment-change',
    'node:readiness:responsibility',
    'binding:same:coordination',
  ],
  [
    'adapter-capability',
    'trigger:adapter-capability-change',
    'node:readiness:capability',
    'binding:capability-to-execution',
  ],
  [
    'owner-rule-contract',
    'trigger:owner-rule-contract-change',
    'node:domain:contract-closure',
    'binding:routing-to-workflow',
  ],
  ['lifecycle', 'trigger:lifecycle-change', 'node:readiness:exact-join', 'binding:same:lifecycle'],
])
  edge(
    `edge:invalidation:${id}`,
    'invalidation',
    trigger,
    target,
    binding,
    'claim:recovery-and-reassessment',
  );

for (const claim of CLAIMS)
  claim.edgeRefs = EDGES.filter(item => item.claimRefs.includes(claim.claimId))
    .map(item => item.edgeId)
    .sort();

const REQUIRED_HARD_EDGE_SPECS = EDGES.filter(item => item.type === 'hard')
  .map(({ edgeId, type, from, to }) => ({ edgeId, type, from, to }))
  .sort((a, b) => a.edgeId.localeCompare(b.edgeId));

const READINESS_GATE_REFS = [
  'node:readiness:capability',
  'node:readiness:effect-authority',
  'node:readiness:phase',
  'node:readiness:responsibility',
];

const PROTECTED_MAIN_CHAIN_REFS = [
  'node:intake:current-facts',
  'node:scope:bounded-active-slice',
  'node:routing:effective-six-mode',
  'node:architecture:workflow-agent',
  'node:domain:contract-closure',
  'node:artifact:reusable-resolution',
  'node:readiness:inputs-frozen',
  'node:readiness:exact-join',
  'node:preflight:worktree-tool',
  'node:admission:instruction',
  'node:execution:materialization',
  'node:validation:exact-candidate',
  'node:acceptance:owner-decision',
  'node:delivery:integration',
  'node:settlement:resources',
  'node:observation:joined-outcome',
];

const LIFECYCLE_STATES = {
  mode: ['preliminary', 'effective_selected', 'invalidated'],
  coordinator: ['unbound', 'bound', 'active', 'closing', 'settled'],
  pattern: ['selected', 'activated', 'completed', 'accepted', 'converged'],
  role: ['profiled', 'selected', 'assigned', 'acknowledged', 'completed', 'settled'],
  execution_surface: ['available', 'qualified', 'selected', 'activated', 'completed', 'settled'],
  reusable_artifact: ['discovered', 'selected', 'bound', 'materialized', 'validated', 'accepted'],
  worktree: [
    'base_verified',
    'owned_clean',
    'owned_dirty',
    'checkpointed',
    'settlement_pending',
    'settled',
    'retired',
  ],
  git: ['base_verified', 'branch_active', 'commit_created', 'integration_pending', 'integrated'],
  contribution: ['declared', 'materialized', 'validated', 'accepted', 'integrated', 'settled'],
  assignment: ['created', 'delivered', 'acknowledged', 'working', 'completed', 'released'],
  session: ['created', 'active', 'closing', 'closed'],
  provider_effect: ['requested', 'authorized', 'attempted', 'read_back', 'reconciled'],
  validation: ['planned', 'running', 'passed', 'failed', 'accepted'],
  acceptance: ['pending', 'accepted', 'rejected', 'invalidated'],
  delivery: ['planned', 'published', 'verified', 'integrated'],
  settlement: ['open', 'pending', 'converged', 'divergent', 'closed'],
  loop_package: ['candidate', 'report_only', 'operating', 'hardening', 'superseded', 'retired'],
  documentation: ['candidate', 'current', 'superseded', 'retired'],
  plan_readiness: ['planned', 'selected', 'active', 'completed', 'superseded'],
  run: ['created', 'active', 'closing', 'closed'],
  phase: [
    'planned',
    'selected',
    'active',
    'validating',
    'accepted',
    'completed',
    'blocked',
    'replan',
  ],
  agent: ['profiled', 'assigned', 'acknowledged', 'working', 'completed', 'released', 'retained'],
  conformance: [
    'declared',
    'delivered',
    'structurally_checked',
    'runtime_observed',
    'effect_enforced',
    'outcome_accepted',
  ],
};

const LIFECYCLE_MAPPINGS = [
  [
    'mapping:mode-effective-to-routing',
    'mode',
    'effective_selected',
    'node:routing:effective-six-mode',
    ['join:routing-decision-revision'],
  ],
  [
    'mapping:pattern-activated-to-execution',
    'pattern',
    'activated',
    'node:execution:materialization',
    ['join:pattern-activation-receipt'],
  ],
  [
    'mapping:role-ack-to-readiness',
    'role',
    'acknowledged',
    'node:readiness:responsibility',
    ['join:assignment-acknowledgement'],
  ],
  [
    'mapping:surface-qualified-to-capability',
    'execution_surface',
    'qualified',
    'node:readiness:capability',
    ['join:capability-probe'],
  ],
  [
    'mapping:artifact-bound-to-resolution',
    'reusable_artifact',
    'bound',
    'node:artifact:reusable-resolution',
    ['join:artifact-revision'],
  ],
  [
    'mapping:worktree-settled-to-settlement',
    'worktree',
    'settled',
    'node:settlement:resources',
    ['join:worktree-settlement-receipt'],
  ],
  [
    'mapping:git-integrated-to-delivery',
    'git',
    'integrated',
    'node:delivery:integration',
    ['join:accepted-commit-tree', 'join:integration-readback'],
  ],
  [
    'mapping:contribution-accepted-to-acceptance',
    'contribution',
    'accepted',
    'node:acceptance:owner-decision',
    ['join:candidate-fingerprint'],
  ],
  [
    'mapping:assignment-completed-to-execution',
    'assignment',
    'completed',
    'node:execution:materialization',
    ['join:output-reference'],
  ],
  [
    'mapping:session-closed-to-settlement',
    'session',
    'closed',
    'node:settlement:resources',
    ['join:session-close-receipt'],
  ],
  [
    'mapping:provider-readback-to-delivery',
    'provider_effect',
    'read_back',
    'node:delivery:integration',
    ['join:effect-target', 'join:provider-readback'],
  ],
  [
    'mapping:validation-passed-to-validation',
    'validation',
    'passed',
    'node:validation:exact-candidate',
    ['join:candidate-commit-tree'],
  ],
  [
    'mapping:acceptance-accepted-to-acceptance',
    'acceptance',
    'accepted',
    'node:acceptance:owner-decision',
    ['join:owner-decision-digest'],
  ],
  [
    'mapping:delivery-integrated-to-delivery',
    'delivery',
    'integrated',
    'node:delivery:integration',
    ['join:delivery-target-readback'],
  ],
  [
    'mapping:settlement-converged-to-settlement',
    'settlement',
    'converged',
    'node:settlement:resources',
    ['join:resource-set'],
  ],
  [
    'mapping:loop-report-only-to-artifact',
    'loop_package',
    'report_only',
    'node:artifact:reusable-resolution',
    ['join:loop-package-digest'],
  ],
  [
    'mapping:documentation-current-to-narrative',
    'documentation',
    'current',
    'node:narrative:topic-update',
    ['join:document-revision'],
  ],
  [
    'mapping:plan-active-to-phase-readiness',
    'plan_readiness',
    'active',
    'node:readiness:phase',
    ['join:phase-plan-digest'],
  ],
  [
    'mapping:run-active-to-coordination',
    'run',
    'active',
    'node:readiness:responsibility',
    ['join:run-task-dispatch'],
  ],
  [
    'mapping:phase-accepted-to-acceptance',
    'phase',
    'accepted',
    'node:acceptance:owner-decision',
    ['join:phase-transition-record'],
  ],
  [
    'mapping:agent-completed-to-execution',
    'agent',
    'completed',
    'node:execution:materialization',
    ['join:worker-output'],
  ],
  [
    'mapping:conformance-accepted-to-acceptance',
    'conformance',
    'outcome_accepted',
    'node:acceptance:owner-decision',
    ['join:conformance-evidence'],
  ],
  [
    'mapping:coordinator-settled-to-settlement',
    'coordinator',
    'settled',
    'node:settlement:resources',
    ['join:dispatch-resource-reconciliation'],
  ],
].map(([mappingId, namespaceRef, state, operationNodeRef, joinRefs]) => ({
  mappingId,
  namespaceRef,
  state,
  operationNodeRef,
  joinRefs,
  mappingKind: 'evidence_join_not_state_equivalence',
  authorityEffect: 'none',
}));

const DIVERGENCE_RULES = [
  ['divergence:worker-completed-not-phase-accepted', 'agent', 'completed', 'phase', 'accepted'],
  ['divergence:commit-not-integrated', 'git', 'commit_created', 'delivery', 'integrated'],
  ['divergence:worktree-settled-not-session-closed', 'worktree', 'settled', 'session', 'closed'],
  [
    'divergence:provider-readback-not-settlement',
    'provider_effect',
    'read_back',
    'settlement',
    'converged',
  ],
  ['divergence:validation-passed-not-acceptance', 'validation', 'passed', 'acceptance', 'accepted'],
  ['divergence:pattern-completed-not-converged', 'pattern', 'completed', 'pattern', 'converged'],
  ['divergence:declared-not-enforced', 'conformance', 'declared', 'conformance', 'effect_enforced'],
].map(([ruleId, sourceNamespace, sourceState, targetNamespace, targetState]) => ({
  ruleId,
  sourceNamespace,
  sourceState,
  targetNamespace,
  targetState,
  disposition: 'must_not_infer',
  findingCode: 'lifecycle_divergence',
}));

function adjacency(nodes, edges, direction = 'forward') {
  const ids = nodes.map(node => node.nodeId).sort();
  const table = new Map(ids.map(id => [id, []]));
  for (const item of edges) {
    const key = direction === 'forward' ? item.from : item.to;
    const value = direction === 'forward' ? item.to : item.from;
    if (table.has(key)) table.get(key).push(value);
  }
  return ids.map(nodeId => ({ nodeId, refs: [...new Set(table.get(nodeId))].sort() }));
}

function topological(nodes, edges) {
  const protocol = nodes
    .filter(node => node.stage !== 'change_trigger')
    .map(node => node.nodeId)
    .sort();
  const allowed = new Set(protocol);
  const hard = edges.filter(
    item => item.type === 'hard' && allowed.has(item.from) && allowed.has(item.to),
  );
  const indegree = new Map(protocol.map(id => [id, 0]));
  const forward = new Map(protocol.map(id => [id, []]));
  for (const item of hard) {
    indegree.set(item.to, indegree.get(item.to) + 1);
    forward.get(item.from).push(item.to);
  }
  const ready = protocol.filter(id => indegree.get(id) === 0).sort();
  const order = [];
  let edgeVisits = 0;
  while (ready.length) {
    const current = ready.shift();
    order.push(current);
    for (const target of forward.get(current).sort()) {
      edgeVisits += 1;
      indegree.set(target, indegree.get(target) - 1);
      if (indegree.get(target) === 0) {
        ready.push(target);
        ready.sort();
      }
    }
  }
  return { order, cycle: order.length !== protocol.length, nodeVisits: order.length, edgeVisits };
}

function closureByAdjacency(seedRefs, edges) {
  const hardForward = new Map();
  for (const item of edges.filter(entry => entry.type === 'hard')) {
    if (!hardForward.has(item.from)) hardForward.set(item.from, []);
    hardForward.get(item.from).push(item.to);
  }
  const seen = new Set(seedRefs);
  const queue = [...seedRefs].sort();
  let nodeVisits = 0;
  let edgeVisits = 0;
  while (queue.length) {
    const current = queue.shift();
    nodeVisits += 1;
    for (const target of (hardForward.get(current) || []).sort()) {
      edgeVisits += 1;
      if (!seen.has(target)) {
        seen.add(target);
        queue.push(target);
        queue.sort();
      }
    }
  }
  return { refs: [...seen].sort(), nodeVisits, edgeVisits };
}

function closureByScan(seedRefs, edges) {
  const seen = new Set(seedRefs);
  let changed = true;
  let edgeVisits = 0;
  while (changed) {
    changed = false;
    for (const item of edges
      .filter(entry => entry.type === 'hard')
      .sort((a, b) => a.edgeId.localeCompare(b.edgeId))) {
      edgeVisits += 1;
      if (seen.has(item.from) && !seen.has(item.to)) {
        seen.add(item.to);
        changed = true;
      }
    }
  }
  return { refs: [...seen].sort(), nodeVisits: seen.size, edgeVisits };
}

function propertyPointers(value, pointer = '#', output = new Set()) {
  if (Array.isArray(value)) {
    for (const item of value) propertyPointers(item, `${pointer}/*`, output);
  } else if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      const child = `${pointer}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`;
      output.add(child);
      propertyPointers(value[key], child, output);
    }
  }
  return [...output].sort();
}

const PROPERTY_SEMANTIC_DEFINITIONS = [
  [
    'identity',
    [
      '#/schemaVersion',
      '#/kind',
      '#/candidateRef',
      '#/candidateRevision',
      '#/status',
      '#/authorityEffect',
      '#/stateMutationPerformed',
      '#/runtimeIntegrationAuthorized',
      '#/routingDecision',
    ],
    ['consumer:operation-order-lifecycle-checker', 'consumer:phase20-independent-validator'],
    'required_closed_candidate_identity',
    'invalid_candidate_identity',
    'not_applicable_is_not_permitted',
    'none',
    'accepted_successor_replaces_the_v1_identity',
    'small_required_identity_cost',
  ],
  [
    'predecessor-evidence',
    ['#/phaseBinding', '#/sourceBindings'],
    [
      'consumer:operation-order-lifecycle-checker',
      'consumer:phase20-independent-validator',
      'consumer:phase20-successor-readiness',
    ],
    'required_exact_raw_internal_and_revision_binding',
    'predecessor_identity_unavailable_and_candidate_invalid',
    'only_explicit_artifact_or_plan_revision_separation_can_be_not_applicable',
    'no_digest_or_revision_default',
    'accepted_predecessor_rebinding_supersedes_the_exact_source',
    'shared_once_instead_of_repeated_per_edge',
  ],
  [
    'edge-blocker-evidence',
    ['#/sharedDefinitions/bindingDefinitions', '#/findings'],
    [
      'consumer:operation-order-lifecycle-checker',
      'consumer:phase20-independent-validator',
      'consumer:semantic-owner-disposition',
    ],
    'required_for_every_operation_edge_binding',
    'unresolved_edge_evidence_would_be_silently_lost',
    'same_domain_contract_and_translation_fields_require_explicit_not_applicable',
    'pending_without_an_exact_owner_disposition',
    'all_bound_edges_resolve_or_an_accepted_successor_changes_the_binding_contract',
    'normalized_binding_and_digest_refs_avoid_per_edge_evidence_copying',
  ],
  [
    'graph-topology',
    ['#/operationGraph', '#/topologyProjection'],
    [
      'consumer:operation-order-lifecycle-checker',
      'consumer:phase20-independent-validator',
      'consumer:operation-graph-inspector',
    ],
    'required_stable_graph_and_hard_order_projection',
    'topology_or_protected_gate_evidence_invalid',
    'non_hard_edge_serial_order_is_explicitly_not_applicable',
    'derive_indexes_on_demand',
    'accepted_graph_schema_or_operation_order_revision_replaces_v1',
    'stable_ids_plus_on_demand_indexes',
  ],
  [
    'invalidation-oracle',
    ['#/invalidation'],
    [
      'consumer:operation-order-lifecycle-checker',
      'consumer:phase20-independent-validator',
      'consumer:change-impact-validator',
    ],
    'required_per_change_trigger',
    'full_validation_or_unavailable',
    'not_applicable_only_when_the_trigger_is_removed_by_an_accepted_graph_revision',
    'full_validation',
    'accepted_oracle_revision_replaces_the_algorithm',
    'digests_and_counts_preserve_semantic_equivalence_without_serializing_findings',
  ],
  [
    'lifecycle-joins',
    ['#/lifecycle'],
    [
      'consumer:operation-order-lifecycle-checker',
      'consumer:phase20-independent-validator',
      'consumer:lifecycle-reconciler',
    ],
    'required_namespace_specific_state_join_and_divergence_evidence',
    'lifecycle_axis_is_unavailable_not_converged',
    'only_a_named_namespace_state_can_be_explicitly_not_applicable',
    'no_cross_namespace_state_equivalence',
    'accepted_lifecycle_contract_revision_replaces_the_namespace_or_join',
    'shared_namespace_and_mapping definitions',
  ],
  [
    'context-map-boundary',
    ['#/contextMapBoundary'],
    [
      'consumer:operation-order-lifecycle-checker',
      'consumer:phase20-independent-validator',
      'consumer:domain-context-map-owner',
    ],
    'required_revision_separation_and_compatibility_evidence',
    'context_map_compatibility_unavailable',
    'reciprocal_collaboration_is_explicitly_allowed_not_omitted',
    'no_operation_order_inference',
    'accepted_context_map_or_operation_graph_revision_rebinds_the_boundary',
    'single_boundary_record',
  ],
  [
    'causal-boundary',
    ['#/causalBoundary'],
    [
      'consumer:operation-order-lifecycle-checker',
      'consumer:phase20-independent-validator',
      'consumer:causal-assessment-owner',
    ],
    'required_event_causal_and_narrative_separation',
    'causal_disposition_unavailable',
    'not_applicable_requires_an_explicit_evidence_bound_causal_disposition',
    'causation_id_is_event_lineage_only',
    'accepted_causal_claim_contract_revision_replaces_the_boundary',
    'compact_required-field vocabulary',
  ],
  [
    'deprecated-root-gates',
    ['#/deprecatedRootProtocol'],
    [
      'consumer:operation-order-lifecycle-checker',
      'consumer:phase20-independent-validator',
      'consumer:deprecated-root-owner',
    ],
    'required_before_any_legacy_deletion',
    'deletion_remains_forbidden',
    'not_applicable_only_after_an_accepted_owner_decision_removes_the_legacy_root',
    'legacy_roots_are_read_only_inputs_never_output_targets',
    'accepted_zero_consumer_deletion_and_no_recreation_receipts_retire_the_protocol',
    'one_shared_gate_record_for_both_deprecated_roots',
  ],
  [
    'requirement-and-validation',
    ['#/requirementDispositions', '#/validation'],
    ['consumer:phase20-independent-validator', 'consumer:phase20-acceptance-owner'],
    'required_report_only_completion_evidence',
    'completion_contract_unavailable',
    'not_applicable_requires_a_typed_requirement_disposition',
    'semantic_acceptance_required_independent',
    'accepted_phase_transition_supersedes_candidate_validation_only',
    'bounded_five_requirement_projection',
  ],
  [
    'generated-effect',
    ['#/generatedEffect'],
    ['consumer:phase20-independent-validator', 'consumer:loop-operation-modeling-cli'],
    'required_when_prepared_cli_output_is_retained',
    'capability_unproven',
    'explicit_no_generated_effect_is_required_when_no_output_exists',
    'no_authority_effect',
    'validator_settlement_or_a_new_source_commit_invalidates_the_observation',
    'one_source_bound_effect_receipt',
  ],
  [
    'optimization-observation',
    ['#/optimizationMeasurements'],
    ['consumer:phase20-independent-validator', 'consumer:engineering-optimization-review'],
    'required_observation_not_gate',
    'measurement_unavailable_without_semantic_pass',
    'environment_specific_runtime_measurements_may_be_explicitly_unavailable',
    'no_budget_or_acceptance_default',
    'accepted_measurement_method_revision_replaces_the_observation',
    'counts_and_digests_preferred_to_repeated_semantic_payload',
  ],
  [
    'property-catalog-binding',
    [
      '#/sharedDefinitions/propertySemanticsRef',
      '#/sharedDefinitions/propertySemanticsDigest',
      '#/propertySemanticsBinding',
    ],
    ['consumer:operation-order-lifecycle-checker', 'consumer:phase20-independent-validator'],
    'required_complete_pointer_coverage',
    'property_meaning_unavailable_and_candidate_invalid',
    'not_applicable_is_defined_by_the_resolved_semantic_group',
    'no_generic_semantics_default',
    'accepted_successor_schema_and_consumers_retire_the_catalog',
    'grouped_pointer_lists_remove_repeated_semantics_refs',
  ],
  [
    'integrity',
    ['#/integrity'],
    ['consumer:operation-order-lifecycle-checker', 'consumer:phase20-independent-validator'],
    'required_candidate_fingerprint',
    'candidate_identity_unavailable',
    'not_applicable_is_not_permitted',
    'sha256_sorted_json',
    'accepted_successor_integrity_contract_replaces_v1',
    'single_digest',
  ],
];

function propertySemanticDefinitionRows() {
  return PROPERTY_SEMANTIC_DEFINITIONS.map(
    ([
      id,
      ,
      consumerRefs,
      requiredState,
      omissionMeaning,
      notApplicableMeaning,
      compatibilityDefault,
      retirementCondition,
      overheadDisposition,
    ]) => ({
      semanticsRef: `property-semantics:${id}/v1`,
      semanticOwnerRef: 'owner:loop-architecture',
      consumerRefs,
      requiredState,
      omissionMeaning,
      notApplicableMeaning,
      compatibilityDefault,
      retirementCondition,
      overheadDisposition,
    }),
  );
}

function semanticsRefForPointer(pointer) {
  for (const [id, prefixes] of PROPERTY_SEMANTIC_DEFINITIONS)
    if (prefixes.some(prefix => pointer === prefix || pointer.startsWith(`${prefix}/`)))
      return `property-semantics:${id}/v1`;
  return 'property-semantics:identity/v1';
}

function propertySemantics(candidate) {
  const grouped = new Map(propertySemanticDefinitionRows().map(item => [item.semanticsRef, []]));
  for (const pointer of propertyPointers(candidate))
    grouped.get(semanticsRefForPointer(pointer)).push(pointer);
  return {
    schemaVersion: 1,
    kind: 'operation-order-lifecycle-property-semantics/v1',
    status: 'report_only',
    authorityEffect: 'none',
    semanticDefinitions: propertySemanticDefinitionRows(),
    propertyGroups: [...grouped]
      .filter(([, pointers]) => pointers.length)
      .map(([semanticsRef, propertyPointers]) => ({ semanticsRef, propertyPointers })),
  };
}

function countShape(value) {
  let objectProperties = 0;
  let arrayItems = 0;
  const strings = [];
  function visit(item) {
    if (Array.isArray(item)) {
      arrayItems += item.length;
      for (const child of item) visit(child);
    } else if (item && typeof item === 'object') {
      objectProperties += Object.keys(item).length;
      for (const child of Object.values(item)) visit(child);
    } else if (typeof item === 'string') strings.push(item);
  }
  visit(value);
  const counts = new Map();
  for (const item of strings.filter(text => Buffer.byteLength(text) >= 32))
    counts.set(item, (counts.get(item) || 0) + 1);
  const repeated = [...counts.entries()]
    .filter(([, count]) => count > 1)
    .sort(([a], [b]) => a.localeCompare(b));
  return {
    objectProperties,
    arrayItems,
    repeatedStringValueCount: repeated.length,
    repeatedStringOccurrences: repeated.reduce((sum, [, count]) => sum + count, 0),
    repeatedStringBytes: repeated.reduce(
      (sum, [text, count]) => sum + Buffer.byteLength(text) * (count - 1),
      0,
    ),
    repeatedStringDigest: sha(canonical(repeated)),
  };
}

function deriveBindings(phase05, phase10, nodes, edges) {
  const nodeDomains = new Map(nodes.map(item => [item.nodeId, item.domainId]));
  const contextEdges = phase05.contextMapEdges;
  const deferments = new Map(phase05.deferments.map(item => [item.defermentRef, item]));
  const responsibilities = new Map(
    phase10.responsibilityBindings.map(item => [item.payload.responsibilityId, item]),
  );
  const operationOwner = responsibilities.get('responsibility:operation-binding');
  const pairKeys = new Map();
  for (const item of edges) {
    const sourceDomainRef = nodeDomains.get(item.from);
    const targetDomainRef = nodeDomains.get(item.to);
    const pairKey = `${sourceDomainRef}->${targetDomainRef}`;
    if (!pairKeys.has(pairKey)) pairKeys.set(pairKey, { sourceDomainRef, targetDomainRef });
    item.bindingRef = `binding:domain-pair:${sourceDomainRef}:to:${targetDomainRef}`;
  }
  return [...pairKeys.values()]
    .map(({ sourceDomainRef, targetDomainRef }) => {
      const sameDomain = sourceDomainRef === targetDomainRef;
      const matches = contextEdges.filter(
        item => item.sourceDomainId === sourceDomainRef && item.targetDomainId === targetDomainRef,
      );
      const contextEdge = matches.length === 1 ? matches[0] : null;
      const exactDeferments = (contextEdge?.defermentRefs || [])
        .map(ref => deferments.get(ref))
        .filter(Boolean)
        .sort((a, b) => a.defermentRef.localeCompare(b.defermentRef));
      const disposition = sameDomain
        ? 'blocking_same_domain_rule_pending'
        : contextEdge
          ? 'blocking_accepted_predecessor_deferment'
          : 'blocking_missing_context_map_contract';
      const bindingRef = `binding:domain-pair:${sourceDomainRef}:to:${targetDomainRef}`;
      return {
        bindingRef,
        edgeRefs: edges
          .filter(item => item.bindingRef === bindingRef)
          .map(item => item.edgeId)
          .sort(),
        phase05: {
          sourceDomainRef,
          targetDomainRef,
          contextMapEdgeRef: contextEdge?.edgeRef || null,
          relationshipDisposition: sameDomain
            ? 'not_applicable_same_domain'
            : contextEdge?.qualificationDisposition || 'missing_context_map_contract',
          relationshipEvidenceDigest: contextEdge ? sha(canonical(contextEdge)) : null,
        },
        phase10: {
          ruleRef: null,
          ruleDisposition: 'operation_edge_rule_pending',
          ownerBindingRef: 'responsibility:operation-binding',
          ownerDisposition: operationOwner?.payload.owner.status || 'unavailable',
          ownerRef: operationOwner?.payload.owner.ownerRef || null,
          ownerBindingContentDigest: operationOwner?.envelope.contentDigest || null,
        },
        providedContract: sameDomain
          ? { status: 'not_applicable', refs: [] }
          : {
              status: contextEdge?.providedContract.status || 'missing_context_map_contract',
              refs: [],
            },
        consumedContract: sameDomain
          ? { status: 'not_applicable', refs: [] }
          : {
              status: contextEdge?.consumedContract.status || 'missing_context_map_contract',
              refs: [],
            },
        translation: sameDomain
          ? { status: 'not_applicable', ownerRef: null }
          : {
              status: contextEdge?.translationBoundary.kind || 'missing_context_map_contract',
              ownerRef: contextEdge?.translationBoundary.ownerDisposition?.ownerRef || null,
              ownerDisposition:
                contextEdge?.translationBoundary.ownerDisposition?.status ||
                'missing_context_map_contract',
            },
        sourceEvidenceRef: 'phaseBinding.predecessors',
        defermentRefs: exactDeferments.map(item => item.defermentRef),
        defermentEvidence: exactDeferments.map(item => ({
          defermentRef: item.defermentRef,
          targetRef: item.targetRef,
          status: item.status,
          aspects: [...item.aspects].sort(),
          policyRef: item.policyRef,
          digest: sha(canonical(item)),
        })),
        disposition,
      };
    })
    .sort((a, b) => a.bindingRef.localeCompare(b.bindingRef));
}

function predecessorBindings(phase05, phase10) {
  const phase05RawDigest = sha(fs.readFileSync(path.join(REPOSITORY_ROOT, PHASE05_PATH)));
  const phase10RawDigest = sha(fs.readFileSync(path.join(REPOSITORY_ROOT, PHASE10_PATH)));
  const operationOwner = phase10.responsibilityBindings.find(
    item => item.payload.responsibilityId === 'responsibility:operation-binding',
  );
  return {
    phase05: {
      artifactRef: PHASE05_PATH,
      artifactKind: phase05.kind,
      artifactRefIdentity: phase05.irRef,
      artifactRevision: phase05.irRevision,
      artifactPhaseId: phase05.phaseBinding.phaseRef,
      artifactContractPhaseRevision: phase05.phaseBinding.phaseRevision,
      contextMapRevision: phase05.phase10Consumption.contextMapRevision,
      currentPlanRef: PHASE05_PLAN_PATH,
      currentPlanRevision: planRevision(PHASE05_PLAN_PATH),
      rawDigest: phase05RawDigest,
      internalDigest: internalDigest(phase05),
      acceptedInputEvidenceRef: `${PHASE10_PATH}#/phaseBinding/phase05Candidate`,
      acceptedInputDisposition: phase10.phaseBinding.phase05Candidate.status,
      compatibilityDisposition: 'artifact_revision_2_accepted_input_plan_revision_4_distinct',
    },
    phase10: {
      artifactRef: PHASE10_PATH,
      artifactKind: phase10.kind,
      artifactRefIdentity: phase10.catalogRef,
      artifactRevision: phase10.catalogRevision,
      artifactPhaseId: phase10.phaseBinding.phaseId,
      artifactContractPhaseRevision: phase10.phaseBinding.phaseRevision,
      currentPlanRef: PHASE10_PLAN_PATH,
      currentPlanRevision: planRevision(PHASE10_PLAN_PATH),
      rawDigest: phase10RawDigest,
      internalDigest: internalDigest(phase10, [
        ['optimizationMeasurements', 'candidate', 'bytes'],
        ['optimizationMeasurements', 'candidate', 'objectProperties'],
        ['optimizationMeasurements', 'candidate', 'arrayItems'],
      ]),
      operationBindingRef: 'responsibility:operation-binding',
      operationBindingContentDigest: operationOwner?.envelope.contentDigest || null,
      acceptedInputDisposition: 'accepted_predecessor_by_phase20_dispatch',
      compatibilityDisposition: 'artifact_and_plan_revision_2_compatible',
    },
    compatibility: {
      phase05RawDigestMatchesPhase10:
        phase05RawDigest === phase10.phaseBinding.phase05Candidate.rawDigest,
      phase05InternalDigestMatchesPhase10:
        internalDigest(phase05) === phase10.phaseBinding.phase05Candidate.internalDigest,
      phase05PopulationDigestsMatchPhase10:
        phase05.populationDigests.domainPopulation ===
          phase10.phaseBinding.populationDigests.domains &&
        phase05.populationDigests.materialRulePopulation ===
          phase10.phaseBinding.populationDigests.rules &&
        phase05.populationDigests.contextMapEdgePopulation ===
          phase10.phaseBinding.populationDigests.edges &&
        phase05.populationDigests.deferments === phase10.phaseBinding.populationDigests.deferments,
      authorityEffect: 'none',
    },
  };
}

function findingForBinding(binding) {
  const types = {
    blocking_accepted_predecessor_deferment: {
      code: 'operation_edge_rule_contract_translation_deferred',
      disposition: 'blocked_by_accepted_predecessor_deferment',
    },
    blocking_missing_context_map_contract: {
      code: 'operation_edge_context_map_contract_missing',
      disposition: 'blocked_by_missing_context_map_contract',
    },
    blocking_same_domain_rule_pending: {
      code: 'operation_edge_rule_pending',
      disposition: 'blocked_by_same_domain_operation_rule_decision',
    },
  };
  const type = types[binding.disposition];
  if (!type) throw new Error(`unknown binding disposition ${binding.disposition}`);
  return {
    findingId: `finding:${binding.bindingRef.replaceAll(':', '-')}`,
    severity: 'blocking',
    code: type.code,
    subjectRef: binding.bindingRef,
    edgeRefs: [...binding.edgeRefs],
    bindingDigest: sha(canonical(binding)),
    disposition: type.disposition,
  };
}

function semanticFindingSort(a, b) {
  return [a.category, a.code, a.subjectRef]
    .join('\u0000')
    .localeCompare([b.category, b.code, b.subjectRef].join('\u0000'));
}

function semanticOracle(candidate, seedRefs, closureAlgorithm) {
  const edges = candidate.operationGraph.edges;
  const closure =
    closureAlgorithm === 'adjacency'
      ? closureByAdjacency(seedRefs, edges)
      : closureByScan(seedRefs, edges);
  const affected = new Set(closure.refs);
  const findings = [];
  const add = (category, code, subjectRef) => findings.push({ category, code, subjectRef });
  const hardWithinClosure = edges.filter(
    item => item.type === 'hard' && affected.has(item.from) && affected.has(item.to),
  );
  const scopedNodes = candidate.operationGraph.nodeDefinitions.filter(item =>
    affected.has(item.nodeId),
  );
  if (topological(scopedNodes, hardWithinClosure).cycle)
    add('cycle', 'hard_cycle', 'affected-closure');

  for (const required of REQUIRED_HARD_EDGE_SPECS) {
    if (!affected.has(required.from)) continue;
    const actual = edges.find(item => item.edgeId === required.edgeId);
    if (
      !actual ||
      actual.type !== required.type ||
      actual.from !== required.from ||
      actual.to !== required.to
    )
      add('reachability', 'required_hard_edge_missing_or_drifted', required.edgeId);
  }

  const relevantBindingRefs = new Set(
    edges.filter(item => affected.has(item.from)).map(item => item.bindingRef),
  );
  for (const bindingRef of [...relevantBindingRefs].sort()) {
    const binding = candidate.sharedDefinitions.bindingDefinitions.find(
      item => item.bindingRef === bindingRef,
    );
    if (!binding) {
      add('owner', 'edge_binding_missing', bindingRef);
      continue;
    }
    const expectedEdges = edges
      .filter(item => item.bindingRef === bindingRef)
      .map(item => item.edgeId)
      .sort();
    if (canonical(binding.edgeRefs) !== canonical(expectedEdges))
      add('owner', 'edge_binding_parity_drift', bindingRef);
    if (
      !binding.phase05 ||
      !binding.phase10?.ownerBindingContentDigest ||
      binding.sourceEvidenceRef !== 'phaseBinding.predecessors' ||
      !binding.defermentEvidence ||
      !binding.disposition
    )
      add('owner', 'edge_owner_evidence_incomplete', bindingRef);
    else add('owner', binding.disposition, bindingRef);
  }

  const mappingById = new Map(
    (candidate.lifecycle.mappings || []).map(item => [item.mappingId, item]),
  );
  for (const expected of LIFECYCLE_MAPPINGS.filter(item => affected.has(item.operationNodeRef))) {
    if (canonical(mappingById.get(expected.mappingId)) !== canonical(expected))
      add('mapping', 'lifecycle_mapping_drift', expected.mappingId);
  }

  const ordered = findings.sort(semanticFindingSort);
  const categoryCounts = Object.fromEntries(
    ['cycle', 'reachability', 'owner', 'mapping'].map(category => [
      category,
      ordered.filter(item => item.category === category).length,
    ]),
  );
  return {
    affectedNodeRefs: closure.refs,
    affectedEdgeRefs: edges
      .filter(item => affected.has(item.from))
      .map(item => item.edgeId)
      .sort(),
    nodeVisits: closure.nodeVisits,
    edgeVisits: closure.edgeVisits,
    findings: ordered,
    findingDigest: sha(canonical(ordered)),
    categoryCounts,
  };
}

function semanticOracleProjection(candidate, seedRefs) {
  const scoped = semanticOracle(candidate, seedRefs, 'adjacency');
  const full = semanticOracle(candidate, seedRefs, 'scan');
  return {
    affectedEdgeCount: scoped.affectedEdgeRefs.length,
    affectedEdgeDigest: sha(canonical(scoped.affectedEdgeRefs)),
    findingCategoryCounts: scoped.categoryCounts,
    changeScoped: {
      nodeVisits: scoped.nodeVisits,
      edgeVisits: scoped.edgeVisits,
      findingCount: scoped.findings.length,
      orderedFindingDigest: scoped.findingDigest,
    },
    fullOracle: {
      nodeVisits: full.nodeVisits,
      edgeVisits: full.edgeVisits,
      findingCount: full.findings.length,
      orderedFindingDigest: full.findingDigest,
    },
    semanticEquivalent:
      canonical(scoped.affectedNodeRefs) === canonical(full.affectedNodeRefs) &&
      canonical(scoped.affectedEdgeRefs) === canonical(full.affectedEdgeRefs) &&
      canonical(scoped.findings) === canonical(full.findings),
    stableOrder:
      canonical([...scoped.findings].sort(semanticFindingSort)) === canonical(scoped.findings),
  };
}

function candidateSkeleton(propertyDigest = 'sha256:pending') {
  const phase05 = readJson(PHASE05_PATH);
  const phase10 = readJson(PHASE10_PATH);
  const predecessors = predecessorBindings(phase05, phase10);
  const nodes = [...NODE_SPECS].sort((a, b) => a.nodeId.localeCompare(b.nodeId));
  const edges = EDGES.map(item => ({ ...item })).sort((a, b) => a.edgeId.localeCompare(b.edgeId));
  const bindings = deriveBindings(phase05, phase10, nodes, edges);
  const topo = topological(nodes, edges);
  const hardEdges = edges.filter(item => item.type === 'hard');
  const forward = adjacency(nodes, hardEdges, 'forward');
  const reverse = adjacency(nodes, hardEdges, 'reverse');
  const invalidationTriggers = edges
    .filter(item => item.type === 'invalidation')
    .map(item => {
      const optimized = closureByAdjacency([item.to], edges);
      const oracle = closureByScan([item.to], edges);
      return {
        triggerRef: item.from,
        seedRefs: [item.to],
        affectedNodeRefs: optimized.refs,
        affectedSubgraphDigest: sha(canonical(optimized.refs)),
        nodeVisits: optimized.nodeVisits,
        edgeVisits: optimized.edgeVisits,
        oracleEquivalent: canonical(optimized.refs) === canonical(oracle.refs),
      };
    })
    .sort((a, b) => a.triggerRef.localeCompare(b.triggerRef));
  const bindingFindings = bindings
    .filter(item => item.disposition.startsWith('blocking'))
    .map(findingForBinding);
  const candidate = {
    schemaVersion: 1,
    kind: 'operation-order-lifecycle-contract/v1',
    candidateRef: 'operation-order-lifecycle:artifact-governance-phase20-revision2',
    candidateRevision: 2,
    status: 'report_only_candidate_with_blocking_findings',
    authorityEffect: 'none',
    stateMutationPerformed: false,
    runtimeIntegrationAuthorized: false,
    phaseBinding: {
      phaseId: 'phase-20-operation-order-and-lifecycle-vocabulary',
      phaseRevision: 2,
      assignmentBaseCommit: 'e700c134e910ea385dfee729dbd7c79f3be1c952',
      assignmentBaseTree: '447a41119284a70bc85f03c0b79abc244a40a7ac',
      rejectedCandidateCommit: '472ddbc3fe0293bcad71e64529c65a628735bed4',
      rejectedCandidateTree: '0f1e232adf14a8d37d222f3e23af9dd76129c658',
      correctionFingerprint:
        'sha256:d91f5654001415c8ee6662bd8f5d1c61e7dbadca1915de0358659382accaa82d',
      predecessors,
      authorityEffect: 'none',
    },
    routingDecision: {
      mode: 'orchestration',
      primaryPattern: 'pipeline',
      nestedPattern: 'generator_validator',
      executionSurface: 'orca_orchestration',
      writerCount: 1,
      contributionShape: 'multiple_dependent',
      aggregationOwnerRef: 'owner:loop-architecture',
      revisionLimit: 1,
      stopPolicy: 'replan_on_rejection_or_material_owner_or_framework_change',
      materialChangeReassessment: 'required',
      authorityEffect: 'none',
    },
    sourceBindings: SOURCE_PATHS.map(sourceBinding),
    sharedDefinitions: {
      bindingDefinitions: bindings,
      propertySemanticsRef: PROPERTY_PATH,
      propertySemanticsDigest: propertyDigest,
    },
    operationGraph: {
      graphRef: 'operation-graph:engineering-operation/v1',
      graphRevision: 1,
      objectType: 'operation_order_graph',
      nodeDefinitions: nodes,
      edges,
      edgeTypeVocabulary: EDGE_TYPES,
      sourceClaims: CLAIMS,
    },
    topologyProjection: {
      projectionKind: 'deterministic_hard_edge_topology',
      hardEdgeTypes: ['hard'],
      requiredHardEdgeRefs: hardEdges.map(item => item.edgeId).sort(),
      protectedMainChainNodeRefs: PROTECTED_MAIN_CHAIN_REFS,
      readinessFanIn: {
        sourceNodeRef: 'node:readiness:inputs-frozen',
        gateNodeRefs: READINESS_GATE_REFS,
        joinNodeRef: 'node:readiness:exact-join',
        semantics: 'all_required_gates_must_reach_exact_join',
      },
      separatelyOwnedGateNodeRefs: [
        'node:readiness:responsibility',
        'node:readiness:capability',
        'node:readiness:effect-authority',
        'node:readiness:phase',
        'node:preflight:worktree-tool',
        'node:admission:instruction',
        'node:validation:exact-candidate',
        'node:acceptance:owner-decision',
        'node:delivery:integration',
        'node:settlement:resources',
      ],
      topologicalOrder: topo.order,
      rootNodeRefs: topo.order.filter(nodeId => !hardEdges.some(item => item.to === nodeId)).sort(),
      forwardAdjacency: { materialization: 'on_demand', digest: sha(canonical(forward)) },
      reverseAdjacency: { materialization: 'on_demand', digest: sha(canonical(reverse)) },
      nodeVisits: topo.nodeVisits,
      edgeVisits: topo.edgeVisits,
      cycleDetected: topo.cycle,
    },
    invalidation: {
      algorithm: 'minimum-hard-forward-semantic-closure/v2',
      cacheKeyInputs: [
        'graph-schema-digest',
        'owner-rule-digest',
        'source-digests',
        'lifecycle-digest',
      ],
      missingInputDisposition: 'full_validation_or_unavailable',
      triggers: invalidationTriggers,
      fullChangeScopedFindingEquivalence: false,
      findingOrder: 'category-code-subject',
    },
    lifecycle: {
      namespaceDefinitions: REQUIRED_LIFECYCLES.map(namespaceId => ({
        namespaceId,
        states: LIFECYCLE_STATES[namespaceId],
        authorityEffect: 'none',
      })),
      mappings: LIFECYCLE_MAPPINGS,
      divergenceRules: DIVERGENCE_RULES,
      collapsePolicy: 'separate_axes_exact_joins_only',
    },
    contextMapBoundary: {
      contextMapRef: 'semantic-ir:artifact-architecture-domain-qualification-candidate',
      contextMapArtifactRevision: phase05.irRevision,
      contextMapRevision: phase05.phase10Consumption.contextMapRevision,
      contextMapArtifactContractPhaseRevision: phase05.phaseBinding.phaseRevision,
      currentPhase05PlanRevision: planRevision(PHASE05_PLAN_PATH),
      contextMapObjectType: 'domain_collaboration_context_map',
      operationGraphRef: 'operation-graph:engineering-operation/v1',
      operationGraphRevision: 1,
      operationGraphObjectType: 'operation_order_graph',
      reciprocalCollaborationAllowed: true,
      contextEdgesImplyOperationOrder: false,
      compatibilityCheck: 'exact_artifact_revision_bound_contract_translation_and_bypass_review',
      compatibilityDisposition:
        'artifact_contract_revision_2_is_distinct_from_current_plan_revision_4',
      unresolvedContextEdgeRefs: phase05.contextMapEdges.map(item => item.edgeRef).sort(),
    },
    causalBoundary: {
      causationIdMeaning: 'event_lineage_only',
      timestampMeaning: 'observation_time_only',
      narrativeMeaning: 'authored_topic_context_only',
      causalClaimRequiredFields: [
        'competingHypotheses',
        'falsificationEvidence',
        'joinCoverage',
        'confidence',
        'limitations',
        'disposition',
      ],
      missingCriticalJoinDisposition: 'unavailable',
      legacyReconstructionStates: ['complete', 'partial', 'unavailable'],
      authorityPropagation: 'none',
    },
    deprecatedRootProtocol: {
      roots: ['artifacts/loop-architecture/evidence/**', 'artifacts/review/**'],
      activeOutputTarget: false,
      outputTargetDisposition: 'read_only_migration_input_never_active_output',
      orderedNodeRefs: legacyChain
        .map(([, from]) => from)
        .concat('node:legacy:no-recreation-enforced'),
      sourceDigestPreservationRequired: true,
      destinationMaterializationRequired: true,
      zeroConsumerRequiredBeforeDeletion: true,
      relocationValidationRequiredBeforeDeletion: true,
      authorityGateRequiredBeforeDeletion: true,
      ownerAcceptanceRequiredBeforeDeletion: true,
      deletionAuthorityRef: 'responsibility:deprecated-root-deletion',
      relocationAuthorityRef: 'responsibility:deprecated-root-relocation',
      noRecreationAuthorityRef: 'responsibility:deprecated-root-no-recreation',
      responsibilityBindingDigests: {
        deletion: phase10.responsibilityBindings.find(
          item => item.payload.responsibilityId === 'responsibility:deprecated-root-deletion',
        )?.envelope.contentDigest,
        relocation: phase10.responsibilityBindings.find(
          item => item.payload.responsibilityId === 'responsibility:deprecated-root-relocation',
        )?.envelope.contentDigest,
        noRecreation: phase10.responsibilityBindings.find(
          item => item.payload.responsibilityId === 'responsibility:deprecated-root-no-recreation',
        )?.envelope.contentDigest,
      },
    },
    requirementDispositions: [
      ['P-EWO-002', 'represented_with_blocking_owner_bindings'],
      ['P-EWO-004', 'represented_report_only'],
      ['P-EWO-007', 'represented_with_exact_join_requirements'],
      ['P-EWO-011', 'represented_with_context_map_separation_and_blocking_contract_findings'],
      ['P-EWO-012', 'represented_with_deterministic_indexes_and_incremental_oracle'],
    ].map(([requirementId, disposition]) => ({
      requirementId,
      disposition,
      authorityEffect: 'none',
    })),
    findings: bindingFindings.sort(findingSort),
    validation: {
      structuralValidity: true,
      hardGraphAcyclic: !topo.cycle,
      reachabilityValid: true,
      orphanFree: true,
      mappingValid: true,
      proseDriftFree: true,
      lifecycleDivergenceProtected: true,
      changeScopedFullEquivalent: invalidationTriggers.every(item => item.oracleEquivalent),
      semanticAcceptance: 'required_independent',
      successorActivation: 'none',
    },
    generatedEffect: {
      producerCommand: 'npm --prefix apps/tools/loop-operation-modeling run build',
      outputRoot: 'apps/tools/loop-operation-modeling/dist/',
      trackingDisposition: 'ignored_reproducible_generated_effect',
      sourceRef: 'final_candidate_commit_required',
      retainPolicy: 'retain_for_independent_validator_when_build_succeeds',
      observedStatus: 'ready_on_supported_runtime',
      buildStatus: 'succeeded_with_existing_prepared_dependencies',
      capabilitiesOutcome: 'ready',
      toolVersion: '0.1.0',
      nodeCompatibility: {
        repositoryRequirement: '>=22.22 <23',
        observedRuntime: 'v22.23.1',
        disposition: 'supported_runtime',
      },
      failureCode: null,
      authorityEffect: 'none',
    },
    propertySemanticsBinding: {
      ref: PROPERTY_PATH,
      digest: propertyDigest,
      digestKind: 'canonical_sorted_json',
      coverage: 'every_candidate_property_pointer',
      overheadDisposition: 'observed_not_gate',
    },
    optimizationMeasurements: {
      interpretation: 'observed_values_not_budgets',
      methods: [
        'utf8_repository_formatted_bytes',
        'recursive_object_property_count',
        'recursive_array_item_count',
        'exact_repeated_strings_at_least_32_bytes',
        'hard_graph_node_and_edge_visits',
        'minimum_forward_invalidation_closure',
        'on_demand_single_hop_adjacency',
      ],
      payload: { bytes: 0, objectProperties: 0, arrayItems: 0 },
      repeatedStrings: {
        minimumStringBytes: 32,
        valueCount: 0,
        occurrences: 0,
        repeatedBytes: 0,
        digest: sha('pending'),
      },
      graph: {
        nodes: nodes.length,
        edges: edges.length,
        hardNodeVisits: topo.nodeVisits,
        hardEdgeVisits: topo.edgeVisits,
        maximumInvalidationFanOut: Math.max(
          ...invalidationTriggers.map(item => item.affectedNodeRefs.length),
        ),
        averageInvalidationFanOutMilli: Math.round(
          (invalidationTriggers.reduce((sum, item) => sum + item.affectedNodeRefs.length, 0) *
            1000) /
            invalidationTriggers.length,
        ),
        forwardLookupHops: 1,
        reverseLookupHops: 1,
      },
      runtimeObservation: {
        status: 'local_execution_envelope_only',
        coldWarmRequired: true,
        dimensions: ['wall_ms', 'cpu_user_us', 'cpu_system_us', 'rss_kib', 'finding_order_digest'],
      },
      thresholds: 'owner_decision_required',
    },
    integrity: {
      algorithm: 'sha256',
      canonicalization: 'sorted-json-without-integrity-digest/v1',
      digest: 'sha256:pending',
    },
  };
  for (const trigger of candidate.invalidation.triggers)
    trigger.semanticOracle = semanticOracleProjection(candidate, trigger.seedRefs);
  candidate.invalidation.fullChangeScopedFindingEquivalence = candidate.invalidation.triggers.every(
    item =>
      item.oracleEquivalent &&
      item.semanticOracle.semanticEquivalent &&
      item.semanticOracle.stableOrder,
  );
  candidate.validation.changeScopedFullEquivalent =
    candidate.invalidation.fullChangeScopedFindingEquivalence;
  return candidate;
}

async function repositoryFormat(text, parser) {
  const prettier = await import('prettier');
  const config = (await prettier.resolveConfig(path.join(REPOSITORY_ROOT, 'package.json'))) || {};
  return prettier.format(text, { ...config, parser });
}

async function stabilizeCandidate(propertyDigest) {
  const candidate = candidateSkeleton(propertyDigest);
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const shape = countShape(candidate);
    candidate.optimizationMeasurements.payload.objectProperties = shape.objectProperties;
    candidate.optimizationMeasurements.payload.arrayItems = shape.arrayItems;
    candidate.optimizationMeasurements.repeatedStrings = {
      minimumStringBytes: 32,
      valueCount: shape.repeatedStringValueCount,
      occurrences: shape.repeatedStringOccurrences,
      repeatedBytes: shape.repeatedStringBytes,
      digest: shape.repeatedStringDigest,
    };
    candidate.integrity.digest = 'sha256:pending';
    candidate.integrity.digest = sha(canonical(candidate));
    const formatted = await repositoryFormat(`${JSON.stringify(candidate, null, 2)}\n`, 'json');
    const bytes = Buffer.byteLength(formatted);
    if (candidate.optimizationMeasurements.payload.bytes === bytes) return { candidate, formatted };
    candidate.optimizationMeasurements.payload.bytes = bytes;
  }
  throw new Error('candidate physical measurements did not stabilize');
}

async function buildArtifacts() {
  const first = await stabilizeCandidate('sha256:pending');
  const semantics = propertySemantics(first.candidate);
  const semanticsText = await repositoryFormat(`${JSON.stringify(semantics, null, 2)}\n`, 'json');
  const stabilized = await stabilizeCandidate(sha(canonical(semantics)));
  const finalSemantics = propertySemantics(stabilized.candidate);
  const finalSemanticsText = await repositoryFormat(
    `${JSON.stringify(finalSemantics, null, 2)}\n`,
    'json',
  );
  if (sha(canonical(finalSemantics)) !== stabilized.candidate.propertySemanticsBinding.digest)
    throw new Error('property semantics digest did not stabilize');
  return {
    candidate: stabilized.candidate,
    candidateText: stabilized.formatted,
    semantics: finalSemantics,
    semanticsText: finalSemanticsText,
  };
}

function findingSort(a, b) {
  return [a.severity, a.code, a.subjectRef, a.findingId]
    .join('\u0000')
    .localeCompare([b.severity, b.code, b.subjectRef, b.findingId].join('\u0000'));
}

function hasPath(candidate, from, to) {
  return closureByAdjacency([from], candidate.operationGraph.edges).refs.includes(to);
}

function validateCandidate(candidate, propertyCatalog = null) {
  const findings = [];
  const add = (severity, code, subjectRef, message) =>
    findings.push({
      findingId: `validation:${code}:${subjectRef}`,
      severity,
      code,
      subjectRef,
      message,
    });
  const expectedTop = [
    'schemaVersion',
    'kind',
    'candidateRef',
    'candidateRevision',
    'status',
    'authorityEffect',
    'stateMutationPerformed',
    'runtimeIntegrationAuthorized',
    'phaseBinding',
    'routingDecision',
    'sourceBindings',
    'sharedDefinitions',
    'operationGraph',
    'topologyProjection',
    'invalidation',
    'lifecycle',
    'contextMapBoundary',
    'causalBoundary',
    'deprecatedRootProtocol',
    'requirementDispositions',
    'findings',
    'validation',
    'generatedEffect',
    'propertySemanticsBinding',
    'optimizationMeasurements',
    'integrity',
  ];
  if (canonical(Object.keys(candidate).sort()) !== canonical(expectedTop.sort()))
    add(
      'error',
      'closed_shape_drift',
      'candidate',
      'Top-level candidate properties differ from the closed v1 shape.',
    );
  if (
    candidate.authorityEffect !== 'none' ||
    candidate.stateMutationPerformed !== false ||
    candidate.runtimeIntegrationAuthorized !== false
  )
    add(
      'error',
      'authority_widening',
      'candidate',
      'The candidate must remain report-only with no state mutation or runtime authorization.',
    );
  for (const binding of candidate.sourceBindings || []) {
    const sourcePath = path.join(REPOSITORY_ROOT, binding.sourceRef || '');
    if (
      !binding.sourceRef ||
      !fs.existsSync(sourcePath) ||
      sha(fs.readFileSync(sourcePath)) !== binding.digest
    )
      add(
        'error',
        'source_binding_drift',
        binding.sourceRef || 'missing-source-ref',
        'A digest-bound source is absent or changed.',
      );
  }
  const phase05 = readJson(PHASE05_PATH);
  const phase10 = readJson(PHASE10_PATH);
  const expectedPredecessors = predecessorBindings(phase05, phase10);
  if (canonical(candidate.phaseBinding?.predecessors) !== canonical(expectedPredecessors))
    add(
      'error',
      'predecessor_identity_drift',
      'phaseBinding.predecessors',
      'Phase 05/10 raw, internal, accepted artifact, contract revision, current plan revision, or compatibility evidence drifted.',
    );
  if (
    expectedPredecessors.phase05.rawDigest !== phase10.phaseBinding.phase05Candidate.rawDigest ||
    expectedPredecessors.phase05.internalDigest !==
      phase10.phaseBinding.phase05Candidate.internalDigest ||
    !Object.values(expectedPredecessors.compatibility)
      .filter(value => typeof value === 'boolean')
      .every(Boolean)
  )
    add(
      'error',
      'predecessor_compatibility_drift',
      'phaseBinding.predecessors.compatibility',
      'Accepted Phase 05 and Phase 10 artifact identities are not compatible.',
    );
  const nodes = candidate.operationGraph?.nodeDefinitions || [];
  const edges = candidate.operationGraph?.edges || [];
  const nodeIds = nodes.map(item => item.nodeId);
  const edgeIds = edges.map(item => item.edgeId);
  const nodeDomains = new Map(nodes.map(item => [item.nodeId, item.domainId]));
  if (new Set(nodeIds).size !== nodeIds.length)
    add('error', 'duplicate_node', 'operationGraph', 'Node IDs must be unique.');
  if (new Set(edgeIds).size !== edgeIds.length)
    add('error', 'duplicate_edge', 'operationGraph', 'Edge IDs must be unique.');
  const nodeSet = new Set(nodeIds);
  const bindingSet = new Set(
    (candidate.sharedDefinitions?.bindingDefinitions || []).map(item => item.bindingRef),
  );
  for (const bindingRef of bindingSet)
    if (!edges.some(item => item.bindingRef === bindingRef))
      add('error', 'orphan_binding', bindingRef, 'Binding is not consumed by an operation edge.');
  const claimMap = new Map(
    (candidate.operationGraph?.sourceClaims || []).map(item => [item.claimId, item]),
  );
  for (const item of edges) {
    if (!EDGE_TYPES.includes(item.type))
      add('error', 'unknown_edge_type', item.edgeId, `Unknown edge type ${item.type}.`);
    if (!nodeSet.has(item.from) || !nodeSet.has(item.to))
      add('error', 'orphan_edge', item.edgeId, 'Edge endpoint is absent.');
    if (!bindingSet.has(item.bindingRef))
      add('error', 'missing_edge_binding', item.edgeId, 'Edge binding is absent.');
    if (!item.claimRefs?.length || item.claimRefs.some(ref => !claimMap.has(ref)))
      add('error', 'prose_drift', item.edgeId, 'Edge lacks a valid source claim.');
  }
  for (const claim of claimMap.values()) {
    const actual = edges
      .filter(item => item.claimRefs.includes(claim.claimId))
      .map(item => item.edgeId)
      .sort();
    if (!claim.exclusion && canonical(actual) !== canonical(claim.edgeRefs))
      add('error', 'prose_drift', claim.claimId, 'Claim-to-edge projection differs.');
  }
  const topo = topological(nodes, edges);
  if (topo.cycle)
    add('error', 'hard_cycle', 'operationGraph', 'Hard-order graph contains a cycle.');
  if (canonical(topo.order) !== canonical(candidate.topologyProjection?.topologicalOrder || []))
    add(
      'error',
      'topology_projection_drift',
      'topologyProjection',
      'Stored topological projection differs from the deterministic derivation.',
    );
  const actualHardSpecs = edges
    .filter(item => item.type === 'hard')
    .map(({ edgeId, type, from, to }) => ({ edgeId, type, from, to }))
    .sort((a, b) => a.edgeId.localeCompare(b.edgeId));
  if (canonical(actualHardSpecs) !== canonical(REQUIRED_HARD_EDGE_SPECS))
    add(
      'error',
      'protected_stage_bypass',
      'operationGraph.edges',
      'The complete minimum hard chain, investigation chain, legacy chain, or protected gate set drifted.',
    );
  if (
    canonical(candidate.topologyProjection?.requiredHardEdgeRefs) !==
      canonical(REQUIRED_HARD_EDGE_SPECS.map(item => item.edgeId)) ||
    canonical(candidate.topologyProjection?.protectedMainChainNodeRefs) !==
      canonical(PROTECTED_MAIN_CHAIN_REFS) ||
    canonical(candidate.topologyProjection?.readinessFanIn) !==
      canonical({
        sourceNodeRef: 'node:readiness:inputs-frozen',
        gateNodeRefs: READINESS_GATE_REFS,
        joinNodeRef: 'node:readiness:exact-join',
        semantics: 'all_required_gates_must_reach_exact_join',
      })
  )
    add(
      'error',
      'readiness_fan_in_bypass',
      'topologyProjection',
      'Protected chain or all-required readiness fan-in declaration drifted.',
    );
  for (const gateRef of READINESS_GATE_REFS) {
    const requiredInput = edges.some(
      item =>
        item.type === 'hard' && item.from === 'node:readiness:inputs-frozen' && item.to === gateRef,
    );
    const requiredJoin = edges.some(
      item =>
        item.type === 'hard' && item.from === gateRef && item.to === 'node:readiness:exact-join',
    );
    if (!requiredInput || !requiredJoin)
      add(
        'error',
        'readiness_fan_in_bypass',
        gateRef,
        'Every separately owned readiness gate must receive frozen inputs and reach the exact join.',
      );
  }
  const milestones = PROTECTED_MAIN_CHAIN_REFS;
  for (let index = 0; index < milestones.length - 1; index += 1)
    if (!hasPath(candidate, milestones[index], milestones[index + 1]))
      add(
        'error',
        'unreachable_stage',
        milestones[index + 1],
        `Required predecessor ${milestones[index]} is unreachable.`,
      );
  const protectedTargets = new Set(
    milestones.slice(milestones.indexOf('node:architecture:workflow-agent')),
  );
  for (const item of edges.filter(
    entry =>
      entry.type === 'hard' &&
      entry.from === 'node:routing:preliminary-hypothesis' &&
      protectedTargets.has(entry.to),
  ))
    add(
      'error',
      'preliminary_promotion_bypass',
      item.edgeId,
      'Preliminary routing cannot hard-order a protected effective stage.',
    );
  for (const item of edges.filter(entry => entry.type === 'hard')) {
    const fromIndex = milestones.indexOf(item.from);
    const toIndex = milestones.indexOf(item.to);
    if (fromIndex >= 0 && toIndex > fromIndex + 1)
      add(
        'error',
        'protected_stage_bypass',
        item.edgeId,
        'Hard edge bypasses one or more separately owned protocol stages.',
      );
  }
  const lifecycleNamespaces = candidate.lifecycle?.namespaceDefinitions || [];
  const namespaceMap = new Map(lifecycleNamespaces.map(item => [item.namespaceId, item.states]));
  for (const required of REQUIRED_LIFECYCLES)
    if (!namespaceMap.has(required))
      add(
        'error',
        'lifecycle_namespace_missing',
        required,
        'Required lifecycle namespace is absent.',
      );
  for (const mapping of candidate.lifecycle?.mappings || []) {
    if (!namespaceMap.get(mapping.namespaceRef)?.includes(mapping.state))
      add(
        'error',
        'mapping_state_invalid',
        mapping.mappingId,
        'Mapping state does not resolve in its namespace.',
      );
    if (!nodeSet.has(mapping.operationNodeRef) || !mapping.joinRefs?.length)
      add(
        'error',
        'mapping_join_missing',
        mapping.mappingId,
        'Mapping requires a valid operation node and exact join refs.',
      );
  }
  if (candidate.lifecycle?.collapsePolicy !== 'separate_axes_exact_joins_only')
    add('error', 'lifecycle_collapse', 'lifecycle', 'Lifecycle axes must remain separate.');
  const expectedNamespaces = REQUIRED_LIFECYCLES.map(namespaceId => ({
    namespaceId,
    states: LIFECYCLE_STATES[namespaceId],
    authorityEffect: 'none',
  }));
  if (
    canonical(lifecycleNamespaces) !== canonical(expectedNamespaces) ||
    canonical(candidate.lifecycle?.mappings) !== canonical(LIFECYCLE_MAPPINGS) ||
    canonical(candidate.lifecycle?.divergenceRules) !== canonical(DIVERGENCE_RULES)
  )
    add(
      'error',
      'lifecycle_semantics_drift',
      'lifecycle',
      'Namespace-specific states, exact joins, or divergence prohibitions drifted.',
    );
  const expectedContextMapBoundary = {
    contextMapRef: phase05.irRef,
    contextMapArtifactRevision: phase05.irRevision,
    contextMapRevision: phase05.phase10Consumption.contextMapRevision,
    contextMapArtifactContractPhaseRevision: phase05.phaseBinding.phaseRevision,
    currentPhase05PlanRevision: planRevision(PHASE05_PLAN_PATH),
    contextMapObjectType: 'domain_collaboration_context_map',
    operationGraphRef: 'operation-graph:engineering-operation/v1',
    operationGraphRevision: 1,
    operationGraphObjectType: 'operation_order_graph',
    reciprocalCollaborationAllowed: true,
    contextEdgesImplyOperationOrder: false,
    compatibilityCheck: 'exact_artifact_revision_bound_contract_translation_and_bypass_review',
    compatibilityDisposition:
      'artifact_contract_revision_2_is_distinct_from_current_plan_revision_4',
    unresolvedContextEdgeRefs: phase05.contextMapEdges.map(item => item.edgeRef).sort(),
  };
  if (canonical(candidate.contextMapBoundary) !== canonical(expectedContextMapBoundary))
    add(
      'error',
      'context_map_conflation',
      'contextMapBoundary',
      'Context map and operation-order graph revisions, object types and compatibility must remain exact and separate.',
    );
  const expectedBindings = deriveBindings(
    phase05,
    phase10,
    nodes.map(item => ({ ...item })),
    edges.map(item => ({ ...item })),
  );
  if (
    canonical(candidate.sharedDefinitions?.bindingDefinitions || []) !== canonical(expectedBindings)
  )
    add(
      'error',
      'predecessor_binding_drift',
      'sharedDefinitions.bindingDefinitions',
      'Every edge binding must reproduce the exact Phase 05/10 domain pair, rule, contract, translation, source and deferment evidence.',
    );
  const expectedBindingFindings = expectedBindings.map(findingForBinding).sort(findingSort);
  if (canonical(candidate.findings || []) !== canonical(expectedBindingFindings))
    add(
      'error',
      'blocking_finding_parity_drift',
      'findings',
      'Typed blocker code, edge refs, binding digest and disposition must exactly match each unresolved binding.',
    );
  const blockerDistribution = Object.fromEntries(
    [
      'blocking_accepted_predecessor_deferment',
      'blocking_missing_context_map_contract',
      'blocking_same_domain_rule_pending',
    ].map(disposition => [
      disposition,
      expectedBindings.filter(item => item.disposition === disposition).length,
    ]),
  );
  if (
    canonical(blockerDistribution) !==
    canonical({
      blocking_accepted_predecessor_deferment: 2,
      blocking_missing_context_map_contract: 32,
      blocking_same_domain_rule_pending: 8,
    })
  )
    add(
      'error',
      'blocking_finding_distribution_drift',
      'sharedDefinitions.bindingDefinitions',
      'The exact predecessor blocker distribution must remain 2 accepted deferments, 32 missing context-map contracts and 8 same-domain rules.',
    );
  for (const binding of candidate.sharedDefinitions?.bindingDefinitions || []) {
    if (
      !binding.phase05 ||
      !binding.phase10 ||
      !binding.providedContract ||
      !binding.consumedContract ||
      !binding.translation ||
      binding.sourceEvidenceRef !== 'phaseBinding.predecessors' ||
      !binding.defermentRefs ||
      !binding.defermentEvidence ||
      !binding.edgeRefs
    )
      add(
        'error',
        'owner_rule_contract_drift',
        binding.bindingRef,
        'Binding lost a Phase 05/10 owner, rule, contract, translation, source or deferment field.',
      );
    if (
      binding.disposition.startsWith('blocking') &&
      !candidate.findings?.some(
        item => item.subjectRef === binding.bindingRef && item.severity === 'blocking',
      )
    )
      add(
        'error',
        'missing_blocking_finding',
        binding.bindingRef,
        'Unresolved binding must remain a typed blocking finding.',
      );
    if (
      binding.disposition === 'blocking_accepted_predecessor_deferment' &&
      (!binding.phase05.contextMapEdgeRef ||
        binding.defermentRefs.length !== 1 ||
        binding.defermentEvidence.length !== 1)
    )
      add(
        'error',
        'accepted_deferment_evidence_missing',
        binding.bindingRef,
        'Accepted predecessor deferment blockers require one exact context edge and deferment record.',
      );
    if (
      binding.disposition === 'blocking_missing_context_map_contract' &&
      (binding.phase05.contextMapEdgeRef ||
        binding.defermentRefs.length ||
        binding.defermentEvidence.length)
    )
      add(
        'error',
        'missing_context_map_disposition_drift',
        binding.bindingRef,
        'A missing-context-map blocker must not claim an accepted predecessor deferment.',
      );
    if (
      binding.disposition === 'blocking_same_domain_rule_pending' &&
      (binding.phase05.sourceDomainRef !== binding.phase05.targetDomainRef ||
        binding.providedContract.status !== 'not_applicable' ||
        binding.consumedContract.status !== 'not_applicable' ||
        binding.translation.status !== 'not_applicable' ||
        binding.defermentRefs.length)
    )
      add(
        'error',
        'same_domain_rule_disposition_drift',
        binding.bindingRef,
        'Same-domain blockers require explicit contract/translation non-applicability and a distinct pending-rule disposition.',
      );
    for (const item of edges.filter(edgeItem => edgeItem.bindingRef === binding.bindingRef)) {
      if (
        binding.phase05?.sourceDomainRef !== nodeDomains.get(item.from) ||
        binding.phase05?.targetDomainRef !== nodeDomains.get(item.to)
      )
        add(
          'error',
          'owner_rule_contract_drift',
          item.edgeId,
          'Edge binding domains do not match its exact operation endpoints.',
        );
    }
  }
  const legacy = candidate.deprecatedRootProtocol?.orderedNodeRefs || [];
  const expectedLegacy = [
    'node:legacy:source-digest-preserved',
    'node:legacy:destination-materialized',
    'node:legacy:consumers-cut-over',
    'node:legacy:relocation-validated',
    'node:legacy:owner-accepted',
    'node:legacy:root-deleted',
    'node:legacy:no-recreation-enforced',
  ];
  if (
    canonical(legacy) !== canonical(expectedLegacy) ||
    expectedLegacy
      .slice(0, -1)
      .some((ref, index) => !hasPath(candidate, ref, expectedLegacy[index + 1]))
  )
    add(
      'error',
      'deprecated_root_deletion_bypass',
      'deprecatedRootProtocol',
      'Deletion requires preservation, materialization, cutover, validation and owner acceptance.',
    );
  const responsibilityDigest = responsibilityId =>
    phase10.responsibilityBindings.find(item => item.payload.responsibilityId === responsibilityId)
      ?.envelope.contentDigest;
  const expectedLegacyProtocol = {
    roots: ['artifacts/loop-architecture/evidence/**', 'artifacts/review/**'],
    activeOutputTarget: false,
    outputTargetDisposition: 'read_only_migration_input_never_active_output',
    orderedNodeRefs: expectedLegacy,
    sourceDigestPreservationRequired: true,
    destinationMaterializationRequired: true,
    zeroConsumerRequiredBeforeDeletion: true,
    relocationValidationRequiredBeforeDeletion: true,
    authorityGateRequiredBeforeDeletion: true,
    ownerAcceptanceRequiredBeforeDeletion: true,
    deletionAuthorityRef: 'responsibility:deprecated-root-deletion',
    relocationAuthorityRef: 'responsibility:deprecated-root-relocation',
    noRecreationAuthorityRef: 'responsibility:deprecated-root-no-recreation',
    responsibilityBindingDigests: {
      deletion: responsibilityDigest('responsibility:deprecated-root-deletion'),
      relocation: responsibilityDigest('responsibility:deprecated-root-relocation'),
      noRecreation: responsibilityDigest('responsibility:deprecated-root-no-recreation'),
    },
  };
  if (canonical(candidate.deprecatedRootProtocol) !== canonical(expectedLegacyProtocol))
    add(
      'error',
      'deprecated_root_semantics_drift',
      'deprecatedRootProtocol',
      'Legacy digest preservation, materialization, zero-consumer, output-target, authority and acceptance deletion gates must remain enabled and exact.',
    );
  const causal = candidate.causalBoundary || {};
  const expectedCausalBoundary = {
    causationIdMeaning: 'event_lineage_only',
    timestampMeaning: 'observation_time_only',
    narrativeMeaning: 'authored_topic_context_only',
    causalClaimRequiredFields: [
      'competingHypotheses',
      'falsificationEvidence',
      'joinCoverage',
      'confidence',
      'limitations',
      'disposition',
    ],
    missingCriticalJoinDisposition: 'unavailable',
    legacyReconstructionStates: ['complete', 'partial', 'unavailable'],
    authorityPropagation: 'none',
  };
  if (canonical(causal) !== canonical(expectedCausalBoundary))
    add(
      'error',
      'causal_boundary_collapse',
      'causalBoundary',
      'Event lineage, causal assessment and narrative must remain separate.',
    );
  for (const trigger of candidate.invalidation?.triggers || []) {
    const optimized = closureByAdjacency(trigger.seedRefs, edges);
    const oracle = closureByScan(trigger.seedRefs, edges);
    if (
      canonical(optimized.refs) !== canonical(oracle.refs) ||
      canonical(optimized.refs) !== canonical(trigger.affectedNodeRefs)
    )
      add(
        'error',
        'incremental_oracle_incomplete',
        trigger.triggerRef,
        'Change-scoped closure differs from the full independent oracle.',
      );
    const expectedSemanticOracle = semanticOracleProjection(candidate, trigger.seedRefs);
    if (canonical(trigger.semanticOracle) !== canonical(expectedSemanticOracle))
      add(
        'error',
        'incremental_semantic_oracle_incomplete',
        trigger.triggerRef,
        'Change-scoped cycle, reachability, owner, mapping and stable ordered findings differ from the full affected-closure oracle.',
      );
  }
  if (candidate.invalidation?.fullChangeScopedFindingEquivalence !== true)
    add(
      'error',
      'incremental_oracle_incomplete',
      'invalidation',
      'Full/change-scoped finding equivalence must be true.',
    );
  const expectedRequirements = ['P-EWO-002', 'P-EWO-004', 'P-EWO-007', 'P-EWO-011', 'P-EWO-012'];
  if (
    canonical((candidate.requirementDispositions || []).map(item => item.requirementId)) !==
    canonical(expectedRequirements)
  )
    add(
      'error',
      'requirement_coverage_drift',
      'requirementDispositions',
      'Phase 20 requirement coverage is incomplete or reordered.',
    );
  const sortedFindings = [...(candidate.findings || [])].sort(findingSort);
  if (canonical(sortedFindings) !== canonical(candidate.findings || []))
    add(
      'error',
      'finding_order_unstable',
      'findings',
      'Findings must use stable severity/code/subject/id order.',
    );
  if (propertyCatalog) {
    const actualPointers = propertyPointers(candidate);
    const declaredPointers = (propertyCatalog.propertyGroups || [])
      .flatMap(item => item.propertyPointers || [])
      .sort();
    if (canonical(actualPointers) !== canonical(declaredPointers))
      add(
        'error',
        'property_semantics_coverage',
        'propertySemanticsBinding',
        'Every candidate property pointer requires semantics.',
      );
    const semantics = new Map(
      (propertyCatalog.semanticDefinitions || []).map(item => [item.semanticsRef, item]),
    );
    if (
      canonical(propertyCatalog.semanticDefinitions || []) !==
      canonical(propertySemanticDefinitionRows())
    )
      add(
        'error',
        'property_semantics_material_difference_missing',
        'propertySemanticsBinding',
        'Identity, predecessor, blocker, topology, invalidation, lifecycle, context, causal, legacy, validation, generated-effect, observation and integrity properties require distinct semantics.',
      );
    const pointerCounts = new Map();
    for (const group of propertyCatalog.propertyGroups || []) {
      const definition = semantics.get(group.semanticsRef);
      if (!definition || !(group.propertyPointers || []).length)
        add(
          'error',
          'property_semantics_incomplete',
          group.semanticsRef || 'missing-semantics-ref',
          'Property semantic group must resolve and contain pointers.',
        );
      for (const key of [
        'semanticOwnerRef',
        'consumerRefs',
        'requiredState',
        'omissionMeaning',
        'notApplicableMeaning',
        'compatibilityDefault',
        'retirementCondition',
        'overheadDisposition',
      ])
        if (definition?.[key] === undefined)
          add(
            'error',
            'property_semantics_incomplete',
            group.semanticsRef || 'missing-semantics-ref',
            `Resolved semantics are missing ${key}.`,
          );
      for (const propertyPointer of group.propertyPointers || []) {
        pointerCounts.set(propertyPointer, (pointerCounts.get(propertyPointer) || 0) + 1);
        if (semanticsRefForPointer(propertyPointer) !== group.semanticsRef)
          add(
            'error',
            'property_semantics_group_drift',
            propertyPointer,
            'Property pointer resolved to the wrong material semantic group.',
          );
      }
    }
    for (const [propertyPointer, count] of pointerCounts)
      if (count !== 1)
        add(
          'error',
          'property_semantics_coverage',
          propertyPointer,
          'Every candidate property pointer must occur exactly once.',
        );
    if (sha(canonical(propertyCatalog)) !== candidate.propertySemanticsBinding?.digest)
      add(
        'error',
        'property_semantics_digest_drift',
        'propertySemanticsBinding',
        'Property-semantics digest differs.',
      );
  }
  const integrityCopy = JSON.parse(JSON.stringify(candidate));
  const storedIntegrity = integrityCopy.integrity?.digest;
  integrityCopy.integrity.digest = 'sha256:pending';
  if (sha(canonical(integrityCopy)) !== storedIntegrity)
    add('error', 'integrity_drift', 'integrity', 'Candidate canonical digest differs.');
  return findings.sort(findingSort);
}

module.exports = {
  PACKAGE_ROOT,
  REPOSITORY_ROOT,
  CANDIDATE_PATH,
  PROPERTY_PATH,
  SCHEMA_PATH,
  canonical,
  sha,
  buildArtifacts,
  validateCandidate,
  closureByAdjacency,
  closureByScan,
  semanticOracle,
  semanticOracleProjection,
  propertyPointers,
  findingSort,
  countShape,
};
