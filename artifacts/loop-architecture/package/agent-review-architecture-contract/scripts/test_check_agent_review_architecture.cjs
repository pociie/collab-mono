'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const YAML = require('yaml');

const { checkArchitecture, computedDigest } = require('./check_agent_review_architecture.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const EXAMPLE = path.join(PACKAGE, 'examples/multi-lens-review.example.json');
const PANEL_EXAMPLE = path.join(PACKAGE, 'examples/panel-quorum.example.json');
const LOOP_MANIFEST = path.resolve(PACKAGE, '../../../agent-loop/operation/agent-review/loop.yaml');

function loadExample() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

function loadPanelExample() {
  return JSON.parse(fs.readFileSync(PANEL_EXAMPLE, 'utf8'));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function redigest(record) {
  record.integrity.digest = computedDigest(record);
  return record;
}

function ids(record) {
  return checkArchitecture(record).map(finding => finding.id);
}

function deterministicGateCase() {
  const record = clone(loadExample());
  record.architectureId = 'agent-review:deterministic-gate-offline';
  record.selection.executionMode = 'single_task';
  record.selection.reviewMode = 'deterministic_gate';
  record.selection.primaryPattern = 'pipeline';
  record.selection.nestedPatterns = [];
  record.selection.rejectedCandidates = [
    {
      reviewMode: 'single_independent_reviewer',
      reason: 'Closed mechanical criteria do not justify a model-backed reviewer.',
    },
  ];
  record.reviewContract.reviewerBindings = [];
  record.reviewContract.correlationMatrixRef = null;
  record.reviewContract.aggregation.rule = 'deterministic_receipt';
  record.reviewContract.aggregation.conflictPolicy = 'not_applicable';
  record.reviewContract.aggregation.requiredInputPolicy = 'exact';
  record.runtimePolicy.executionSurface = 'local_coordinator_only';
  record.runtimePolicy.executionSurfaceCapabilityRef = null;
  record.runtimePolicy.queueCapacity = 0;
  record.runtimePolicy.maxConcurrentReviewers = 0;
  return redigest(record);
}

function singleReviewerCase() {
  const record = clone(loadExample());
  record.architectureId = 'agent-review:single-independent-reviewer-offline';
  record.selection.executionMode = 'single_task';
  record.selection.reviewMode = 'single_independent_reviewer';
  record.selection.primaryPattern = 'pipeline';
  record.selection.nestedPatterns = [];
  record.selection.rejectedCandidates = [
    {
      reviewMode: 'multi_lens_review',
      reason: 'One exact semantic rubric does not justify multiple reviewer lanes.',
    },
  ];
  record.reviewContract.reviewerBindings = record.reviewContract.reviewerBindings.slice(0, 1);
  record.reviewContract.correlationMatrixRef = null;
  record.reviewContract.aggregation.rule = 'single_recommendation';
  record.reviewContract.aggregation.requiredInputPolicy = 'exact';
  record.runtimePolicy.queueCapacity = 1;
  record.runtimePolicy.maxConcurrentReviewers = 1;
  return redigest(record);
}

function evaluatorOptimizerCase() {
  const record = clone(loadExample());
  record.architectureId = 'agent-review:evaluator-optimizer-offline';
  record.selection.executionMode = 'loop';
  record.selection.reviewMode = 'evaluator_optimizer';
  record.selection.primaryPattern = 'generator_validator';
  record.selection.nestedPatterns = ['pipeline'];
  record.selection.rejectedCandidates = [
    {
      reviewMode: 'single_independent_reviewer',
      reason: 'The candidate owner needs one bounded revision from grounded validator feedback.',
    },
  ];
  record.reviewContract.reviewerBindings = record.reviewContract.reviewerBindings.slice(0, 1);
  record.reviewContract.correlationMatrixRef = null;
  record.reviewContract.aggregation.rule = 'all_inputs_required';
  record.reviewContract.aggregation.requiredInputPolicy = 'all_lenses';
  record.correction.enabled = true;
  record.correction.maxRounds = 2;
  record.runtimePolicy.queueCapacity = 1;
  record.runtimePolicy.maxConcurrentReviewers = 1;
  return redigest(record);
}

function qualifiedAssuranceCase() {
  const record = clone(loadExample());
  record.architectureId = 'agent-review:qualified-assurance-chain-offline';
  record.selection.executionMode = 'orchestration';
  record.selection.reviewMode = 'qualified_assurance_chain';
  record.selection.primaryPattern = 'pipeline';
  record.selection.nestedPatterns = ['fan_out_fan_in'];
  record.selection.rejectedCandidates = [
    {
      reviewMode: 'multi_lens_review',
      reason: 'Protected control evidence requires qualified assurance predecessors.',
    },
  ];
  record.reviewContract.reviewerBindings[0].lens = 'safety_assurance';
  record.reviewContract.reviewerBindings[1].lens = 'architecture_assurance';
  record.assurance.required = true;
  record.assurance.competenceContractRefs = ['contract:reviewer-competence'];
  record.assurance.authorityContractRefs = ['contract:assurance-authority'];
  record.assurance.transitionContractRefs = ['contract:assurance-control-transition'];
  return redigest(record);
}

test('valid multi-lens example is accepted', () => {
  assert.deepEqual(checkArchitecture(loadExample()), []);
});

test('valid panel quorum example is accepted and reuses one vote contract', () => {
  const record = loadPanelExample();
  assert.equal(
    new Set(record.reviewContract.reviewerBindings.map(item => item.outputContract)).size,
    1,
  );
  assert.deepEqual(checkArchitecture(record), []);
});

test('valid deterministic gate offline case is accepted', () => {
  assert.deepEqual(checkArchitecture(deterministicGateCase()), []);
});

test('valid single independent reviewer offline case is accepted', () => {
  assert.deepEqual(checkArchitecture(singleReviewerCase()), []);
});

test('valid evaluator optimizer offline case is accepted', () => {
  assert.deepEqual(checkArchitecture(evaluatorOptimizerCase()), []);
});

test('valid qualified assurance chain offline case is accepted', () => {
  assert.deepEqual(checkArchitecture(qualifiedAssuranceCase()), []);
});

test('read-only agent review loop permits investigation routing', () => {
  const loop = YAML.parse(fs.readFileSync(LOOP_MANIFEST, 'utf8'));
  assert.ok(loop.executionPolicy.allowedPurposes.includes('validate'));
  assert.ok(loop.executionPolicy.allowedModes.includes('investigation'));
});

test('digest is stable across object key order', () => {
  const record = loadExample();
  const reordered = Object.fromEntries(Object.entries(record).reverse());
  assert.equal(computedDigest(record), computedDigest(reordered));
});

test('record digest mismatch is rejected', () => {
  const record = clone(loadExample());
  record.integrity.digest = `sha256:${'0'.repeat(64)}`;
  assert.ok(ids(record).includes('integrity_digest_mismatch'));
});

test('review mode and pattern must agree', () => {
  const record = clone(loadExample());
  record.selection.primaryPattern = 'pipeline';
  redigest(record);
  assert.ok(ids(record).includes('mode_pattern_mismatch'));
});

test('review mode and required-input policy must agree', () => {
  const record = clone(loadExample());
  record.reviewContract.aggregation.requiredInputPolicy = 'exact';
  redigest(record);
  assert.ok(ids(record).includes('mode_input_policy_mismatch'));
});

test('subject requires immutable candidate and governing digests', () => {
  const record = clone(loadExample());
  delete record.subject.candidateDigest;
  delete record.subject.rubricSetDigest;
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('reviewer cannot mutate candidate', () => {
  const record = clone(loadExample());
  record.reviewContract.reviewerBindings[0].mayMutateCandidate = true;
  redigest(record);
  assert.ok(ids(record).includes('reviewer_candidate_mutation'));
});

test('model-backed reviewer requires prompt contract', () => {
  const record = clone(loadExample());
  record.reviewContract.reviewerBindings[0].promptEngineeringContractRef = null;
  redigest(record);
  assert.ok(ids(record).includes('reviewer_prompt_contract_missing'));
});

test('reviewer must separate from candidate acceptance and integration owners', () => {
  const record = clone(loadExample());
  record.reviewContract.reviewerBindings[0].independentFromRefs = ['owner:someone-else'];
  redigest(record);
  assert.ok(ids(record).includes('reviewer_owner_independence_missing'));
});

test('reviewer identity cannot alias candidate acceptance or integration owners', () => {
  const example = loadExample();
  for (const ownerRef of [
    example.subject.candidateOwnerRef,
    example.decisionBoundary.acceptanceOwnerRef,
    example.decisionBoundary.integrationOwnerRef,
  ]) {
    const record = clone(example);
    record.reviewContract.reviewerBindings[0].reviewerOwnerRef = ownerRef;
    redigest(record);
    assert.ok(ids(record).includes('reviewer_downstream_owner_conflict'));
  }

  const record = clone(example);
  record.decisionBoundary.integrationOwnerRef = record.reviewContract.reviewerBindings[0].bindingId;
  redigest(record);
  assert.ok(ids(record).includes('reviewer_downstream_owner_conflict'));
});

test('reviewer separation cannot claim independence from itself', () => {
  const record = clone(loadExample());
  record.reviewContract.reviewerBindings[0].independentFromRefs.push(
    record.reviewContract.reviewerBindings[0].reviewerOwnerRef,
  );
  redigest(record);
  assert.ok(ids(record).includes('reviewer_independence_self_reference'));
});

test('independent reviewer owners are unique', () => {
  const record = clone(loadExample());
  record.reviewContract.reviewerBindings[1].reviewerOwnerRef =
    record.reviewContract.reviewerBindings[0].reviewerOwnerRef;
  redigest(record);
  assert.ok(ids(record).includes('duplicate_reviewer_reviewerOwnerRef'));
});

test('panel quorum is fan-out fan-in rather than expert-pool topology', () => {
  const record = clone(loadPanelExample());
  record.selection.primaryPattern = 'expert_pool';
  redigest(record);
  assert.ok(ids(record).includes('mode_pattern_mismatch'));
});

test('nested expert pool requires specialist selection evidence', () => {
  const record = clone(loadExample());
  record.selection.nestedPatterns = ['expert_pool'];
  redigest(record);
  assert.ok(ids(record).includes('expert_pool_selection_evidence_missing'));
});

test('primary pattern cannot be repeated as nested topology', () => {
  const record = clone(loadExample());
  record.selection.nestedPatterns = ['fan_out_fan_in'];
  redigest(record);
  assert.ok(ids(record).includes('primary_pattern_repeated_as_nested'));
});

test('hierarchical execution wrapper requires supervisor wrapper', () => {
  const record = clone(loadExample());
  record.selection.executionWrapperPatterns = ['hierarchical_delegation'];
  redigest(record);
  assert.ok(ids(record).includes('hierarchy_supervisor_wrapper_missing'));
});

test('reviewer output artifacts are unique even when output contract types repeat', () => {
  const record = clone(loadPanelExample());
  record.reviewContract.reviewerBindings[1].outputArtifactRef =
    record.reviewContract.reviewerBindings[0].outputArtifactRef;
  redigest(record);
  assert.ok(ids(record).includes('duplicate_reviewer_outputArtifactRef'));
});

test('multiple reviewers require correlation matrix evidence', () => {
  const record = clone(loadExample());
  record.reviewContract.correlationMatrixRef = null;
  redigest(record);
  assert.ok(ids(record).includes('correlation_matrix_missing'));
});

test('candidate owner cannot accept its own candidate', () => {
  const record = clone(loadExample());
  record.decisionBoundary.acceptanceOwnerRef = record.subject.candidateOwnerRef;
  for (const binding of record.reviewContract.reviewerBindings) {
    binding.independentFromRefs = [record.subject.candidateOwnerRef];
  }
  redigest(record);
  assert.ok(ids(record).includes('candidate_acceptance_owner_conflict'));
});

test('acceptance and integration owners and contracts remain distinct', () => {
  const record = clone(loadExample());
  record.decisionBoundary.integrationOwnerRef = record.decisionBoundary.acceptanceOwnerRef;
  record.decisionBoundary.integrationContractRef = record.decisionBoundary.acceptanceContractRef;
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('acceptance_integration_owner_conflict'));
  assert.ok(findings.includes('acceptance_integration_contract_conflict'));
});

test('quorum thresholds and veto lenses must resolve', () => {
  const record = clone(loadPanelExample());
  record.reviewContract.aggregation.quorumPolicy.approvalThreshold = 4;
  record.reviewContract.aggregation.quorumPolicy.vetoLenses = ['missing_lens'];
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('quorum_threshold_invalid'));
  assert.ok(findings.includes('quorum_veto_lens_unknown'));
});

test('quorum policy is rejected outside panel mode', () => {
  const record = clone(loadExample());
  record.reviewContract.aggregation.quorumPolicy =
    clone(loadPanelExample()).reviewContract.aggregation.quorumPolicy;
  redigest(record);
  assert.ok(ids(record).includes('quorum_policy_mode_mismatch'));
});

test('worker-backed execution requires capability evidence', () => {
  const record = clone(loadExample());
  record.runtimePolicy.executionSurfaceCapabilityRef = null;
  redigest(record);
  assert.ok(ids(record).includes('execution_surface_capability_missing'));
});

test('review queue capacity must cover bindings and concurrency', () => {
  const record = clone(loadExample());
  record.runtimePolicy.queueCapacity = 1;
  record.runtimePolicy.maxConcurrentReviewers = 2;
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('review_capacity_invalid'));
  assert.ok(findings.includes('review_queue_capacity_insufficient'));
});

test('worker-backed review requires usable concurrency capacity', () => {
  const record = clone(loadExample());
  record.runtimePolicy.maxConcurrentReviewers = 0;
  redigest(record);
  assert.ok(ids(record).includes('worker_concurrency_capacity_missing'));
});

test('record cannot self-assert validated status', () => {
  const record = clone(loadExample());
  record.status = 'validated';
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('evaluator optimizer is bounded and candidate-owner controlled', () => {
  const record = clone(loadExample());
  record.selection.reviewMode = 'evaluator_optimizer';
  record.selection.primaryPattern = 'generator_validator';
  record.reviewContract.aggregation.rule = 'all_inputs_required';
  record.correction.enabled = true;
  record.correction.maxRounds = 3;
  record.correction.candidateMutationOwnerRef = 'binding:reviewer';
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('correction_owner_mismatch'));
  assert.ok(findings.includes('schema') || findings.includes('correction_round_bound'));
});

test('qualified assurance requires exact lenses and predecessor contracts', () => {
  const record = clone(loadExample());
  record.selection.reviewMode = 'qualified_assurance_chain';
  record.selection.primaryPattern = 'pipeline';
  record.assurance.required = true;
  redigest(record);
  const findings = ids(record);
  assert.ok(findings.includes('assurance_lens_missing'));
  assert.ok(findings.includes('assurance_predecessor_missing'));
  assert.ok(findings.includes('mode_required_nested_pattern_missing'));
});

test('unknown common metric is rejected', () => {
  const record = clone(loadExample());
  record.observability.requiredMetricIds.push('review.unregistered_score');
  redigest(record);
  assert.ok(ids(record).includes('unknown_common_metric'));
});

test('selected review mode cannot be listed as rejected', () => {
  const record = clone(loadExample());
  record.selection.rejectedCandidates.push({
    reviewMode: 'multi_lens_review',
    reason: 'This contradictory decision must be rejected by the checker.',
  });
  redigest(record);
  assert.ok(ids(record).includes('selected_mode_also_rejected'));
});

test('execution mode and review mode are separate closed vocabularies', () => {
  const record = clone(loadExample());
  record.selection.executionMode = 'multi_lens_review';
  redigest(record);
  assert.ok(ids(record).includes('schema'));
});

test('selected architecture pattern must be compatible with execution mode', () => {
  const record = clone(loadExample());
  record.selection.executionMode = 'single_task';
  redigest(record);
  assert.ok(ids(record).includes('execution_mode_pattern_incompatible'));
});

test('common pattern metric bundle is mandatory', () => {
  const record = clone(loadExample());
  record.observability.requiredMetricIds = record.observability.requiredMetricIds.filter(
    metricId => metricId !== 'quality.pattern_accepted_outcome_ratio',
  );
  redigest(record);
  assert.ok(ids(record).includes('required_pattern_metric_missing'));
});

test('common agent-review metric bundle is mandatory', () => {
  const record = clone(loadExample());
  record.observability.requiredMetricIds = record.observability.requiredMetricIds.filter(
    metricId => metricId !== 'flow.accepted_output_cycle_seconds',
  );
  redigest(record);
  assert.ok(ids(record).includes('required_review_metric_missing'));
});

test('canonical acceptance joins are mandatory', () => {
  const record = clone(loadExample());
  record.observability.requiredJoinRefs = record.observability.requiredJoinRefs.filter(
    joinRef => joinRef !== 'acceptanceContribution',
  );
  redigest(record);
  assert.ok(ids(record).includes('required_acceptance_join_missing'));
});

test('collapsed legacy join names are rejected', () => {
  const record = clone(loadExample());
  record.observability.requiredJoinRefs.push('join:acceptance-delivery');
  redigest(record);
  assert.ok(ids(record).includes('noncanonical_observability_join'));
});

test('observability contracts are digest-bound', () => {
  const record = clone(loadExample());
  record.observability.workflowPatternContractDigest = `sha256:${'0'.repeat(64)}`;
  redigest(record);
  assert.ok(ids(record).includes('observability_contract_binding_mismatch'));
});
