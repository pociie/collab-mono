#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/agent-review-architecture.schema.json'), 'utf8'),
);
const METRIC_CATALOG = JSON.parse(
  fs.readFileSync(
    path.resolve(
      PACKAGE,
      '../../observation/execution-supervision/operational-observability/vocabularies/operational-metric-policy.json',
    ),
    'utf8',
  ),
);
const METRIC_IDS = new Set((METRIC_CATALOG.metrics || []).map(metric => metric.id));
const ROUTING_POLICY = JSON.parse(
  fs.readFileSync(
    path.resolve(
      PACKAGE,
      '../../../loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy/ai-execution-routing.policy.json',
    ),
    'utf8',
  ),
);
const PATTERN_MODE_COMPATIBILITY = new Map(
  (ROUTING_POLICY.architectureRoutingProfiles || []).map(profile => [
    profile.id,
    new Set(profile.compatibleModeIds || []),
  ]),
);
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const OBSERVABILITY_CONTRACTS = {
  workflowPattern: {
    ref: 'artifacts/agent-loop/observation/execution-supervision/operational-observability/schemas/workflow-pattern-observation.schema.json',
    digestField: 'workflowPatternContractDigest',
    refField: 'workflowPatternContractRef',
  },
  operationalObservation: {
    ref: 'artifacts/agent-loop/observation/execution-supervision/operational-observability/schemas/operational-observation-snapshot.schema.json',
    digestField: 'operationalObservationContractDigest',
    refField: 'operationalObservationContractRef',
  },
};
const REQUIRED_PATTERN_METRIC_IDS = new Set([
  'coordination.pattern_activation_ratio',
  'coordination.completion_delivery_acceptance_ratio',
  'quality.pattern_selection_evidence_coverage_ratio',
  'quality.pattern_output_contract_coverage_ratio',
  'quality.pattern_accepted_outcome_ratio',
  'quality.pattern_convergence_ratio',
  'quality.pattern_join_coverage_ratio',
]);
const REQUIRED_REVIEW_METRIC_IDS = new Set([
  'coordination.review_queue_depth',
  'coordination.fan_in_wait_seconds',
  'quality.first_pass_validation_ratio',
  'quality.acceptance_evidence_coverage_ratio',
  'quality.rework_amplification_ratio',
  'flow.accepted_output_cycle_seconds',
  'cost.accepted_criterion_token_count',
]);
const REQUIRED_ACCEPTANCE_JOIN_REFS = new Set([
  'taskAcceptance',
  'acceptanceContribution',
  'contributionDelivery',
  'deliverySettlement',
]);
const CANONICAL_JOIN_REFS = new Set([
  'phaseRun',
  'runTask',
  'taskDispatch',
  'dispatchSession',
  'sessionUsage',
  ...REQUIRED_ACCEPTANCE_JOIN_REFS,
]);

const MODE_RULES = {
  deterministic_gate: {
    pattern: 'pipeline',
    minReviewers: 0,
    maxReviewers: 0,
    aggregation: 'deterministic_receipt',
    requiredInputPolicy: 'exact',
    correction: false,
    allowedNested: [],
  },
  single_independent_reviewer: {
    pattern: 'pipeline',
    minReviewers: 1,
    maxReviewers: 1,
    aggregation: 'single_recommendation',
    requiredInputPolicy: 'exact',
    correction: false,
    allowedNested: [],
  },
  multi_lens_review: {
    pattern: 'fan_out_fan_in',
    minReviewers: 2,
    aggregation: 'all_inputs_required',
    requiredInputPolicy: 'all_lenses',
    correction: false,
    allowedNested: ['expert_pool'],
  },
  evaluator_optimizer: {
    pattern: 'generator_validator',
    minReviewers: 1,
    aggregation: 'all_inputs_required',
    requiredInputPolicy: 'all_lenses',
    correction: true,
    allowedNested: ['pipeline'],
  },
  panel_quorum: {
    pattern: 'fan_out_fan_in',
    minReviewers: 3,
    aggregation: 'quorum',
    requiredInputPolicy: 'quorum_with_veto',
    correction: false,
    allowedNested: ['expert_pool'],
    quorum: true,
  },
  qualified_assurance_chain: {
    pattern: 'pipeline',
    minReviewers: 2,
    aggregation: 'all_inputs_required',
    requiredInputPolicy: 'all_lenses',
    correction: false,
    allowedNested: ['fan_out_fan_in', 'expert_pool'],
    requiredNested: ['fan_out_fan_in'],
    assurance: true,
  },
};

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function computedDigest(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(copy)))
    .digest('hex')}`;
}

function fileDigest(file) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')}`;
}

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

function schemaFindings(record) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(SCHEMA);
  if (validate(record)) return [];
  return (validate.errors || []).map(error =>
    issue(
      'schema',
      error.message || 'schema validation failed',
      error.instancePath ? `$${error.instancePath.replaceAll('/', '.')}` : '$',
    ),
  );
}

function duplicateValues(values) {
  return [...new Set(values.filter(value => values.filter(item => item === value).length > 1))];
}

function semanticFindings(record) {
  const findings = [];
  const reviewMode = record.selection?.reviewMode;
  const executionMode = record.selection?.executionMode;
  const rule = MODE_RULES[reviewMode];
  const bindings = Array.isArray(record.reviewContract?.reviewerBindings)
    ? record.reviewContract.reviewerBindings
    : [];
  const aggregation = record.reviewContract?.aggregation || {};
  const correction = record.correction || {};
  const nestedPatterns = Array.isArray(record.selection?.nestedPatterns)
    ? record.selection.nestedPatterns
    : [];
  const wrapperPatterns = Array.isArray(record.selection?.executionWrapperPatterns)
    ? record.selection.executionWrapperPatterns
    : [];

  if (rule) {
    if (record.selection?.primaryPattern !== rule.pattern) {
      findings.push(
        issue(
          'mode_pattern_mismatch',
          `${reviewMode} requires primary pattern ${rule.pattern}`,
          '$.selection.primaryPattern',
        ),
      );
    }
    if (
      bindings.length < rule.minReviewers ||
      (rule.maxReviewers !== undefined && bindings.length > rule.maxReviewers)
    ) {
      findings.push(
        issue(
          'mode_reviewer_count_mismatch',
          `${reviewMode} reviewer count is outside its required bounds`,
          '$.reviewContract.reviewerBindings',
        ),
      );
    }
    if (aggregation.rule !== rule.aggregation) {
      findings.push(
        issue(
          'mode_aggregation_mismatch',
          `${reviewMode} requires aggregation rule ${rule.aggregation}`,
          '$.reviewContract.aggregation.rule',
        ),
      );
    }
    if (aggregation.requiredInputPolicy !== rule.requiredInputPolicy) {
      findings.push(
        issue(
          'mode_input_policy_mismatch',
          `${reviewMode} requires input policy ${rule.requiredInputPolicy}`,
          '$.reviewContract.aggregation.requiredInputPolicy',
        ),
      );
    }
    if (Boolean(correction.enabled) !== rule.correction) {
      findings.push(
        issue(
          'mode_correction_mismatch',
          `${reviewMode} correction enablement is inconsistent`,
          '$.correction.enabled',
        ),
      );
    }
    const disallowedNested = nestedPatterns.filter(
      pattern => !rule.allowedNested.includes(pattern),
    );
    if (disallowedNested.length) {
      findings.push(
        issue(
          'mode_nested_pattern_mismatch',
          `${reviewMode} does not allow nested patterns: ${disallowedNested.join(', ')}`,
          '$.selection.nestedPatterns',
        ),
      );
    }
    for (const requiredPattern of rule.requiredNested || []) {
      if (!nestedPatterns.includes(requiredPattern)) {
        findings.push(
          issue(
            'mode_required_nested_pattern_missing',
            `${reviewMode} requires nested pattern ${requiredPattern}`,
            '$.selection.nestedPatterns',
          ),
        );
      }
    }
  }

  const selectedPatterns = [
    record.selection?.primaryPattern,
    ...nestedPatterns,
    ...wrapperPatterns,
  ].filter(Boolean);
  for (const pattern of selectedPatterns) {
    const compatibleModes = PATTERN_MODE_COMPATIBILITY.get(pattern);
    if (!compatibleModes || !compatibleModes.has(executionMode)) {
      findings.push(
        issue(
          'execution_mode_pattern_incompatible',
          `${pattern} is not compatible with execution mode ${executionMode}`,
          '$.selection',
        ),
      );
    }
  }

  if (nestedPatterns.includes(record.selection?.primaryPattern)) {
    findings.push(
      issue(
        'primary_pattern_repeated_as_nested',
        'primary pattern must not be repeated as a nested pattern',
        '$.selection.nestedPatterns',
      ),
    );
  }
  if (nestedPatterns.includes('expert_pool') && !record.selection?.reviewerSelectionEvidenceRef) {
    findings.push(
      issue(
        'expert_pool_selection_evidence_missing',
        'nested expert_pool requires evidence that one specialist was selected from candidates',
        '$.selection.reviewerSelectionEvidenceRef',
      ),
    );
  }
  if (
    wrapperPatterns.includes('hierarchical_delegation') &&
    !wrapperPatterns.includes('supervisor')
  ) {
    findings.push(
      issue(
        'hierarchy_supervisor_wrapper_missing',
        'hierarchical delegation requires a supervisor wrapper and per-level synthesis',
        '$.selection.executionWrapperPatterns',
      ),
    );
  }

  for (const [field, values] of Object.entries({
    bindingId: bindings.map(item => item?.bindingId),
    reviewerOwnerRef: bindings.map(item => item?.reviewerOwnerRef),
    lens: bindings.map(item => item?.lens),
    outputArtifactRef: bindings.map(item => item?.outputArtifactRef),
  })) {
    const duplicates = duplicateValues(values);
    if (duplicates.length) {
      findings.push(
        issue(
          `duplicate_reviewer_${field}`,
          `${field} values must be unique: ${duplicates.join(', ')}`,
          '$.reviewContract.reviewerBindings',
        ),
      );
    }
  }

  const candidateOwner = record.subject?.candidateOwnerRef;
  const acceptanceOwner = record.decisionBoundary?.acceptanceOwnerRef;
  const acceptanceContract = record.decisionBoundary?.acceptanceContractRef;
  const integrationOwner = record.decisionBoundary?.integrationOwnerRef;
  const integrationContract = record.decisionBoundary?.integrationContractRef;
  const synthesisOwner = aggregation.synthesisOwnerRef;
  if (candidateOwner === acceptanceOwner) {
    findings.push(
      issue(
        'candidate_acceptance_owner_conflict',
        'candidate owner and acceptance owner must be distinct',
        '$.decisionBoundary.acceptanceOwnerRef',
      ),
    );
  }
  if (synthesisOwner === acceptanceOwner) {
    findings.push(
      issue(
        'synthesis_acceptance_owner_conflict',
        'synthesis owner and acceptance owner must be distinct',
        '$.reviewContract.aggregation.synthesisOwnerRef',
      ),
    );
  }
  if (integrationOwner === acceptanceOwner) {
    findings.push(
      issue(
        'acceptance_integration_owner_conflict',
        'acceptance owner and integration owner must be distinct',
        '$.decisionBoundary.integrationOwnerRef',
      ),
    );
  }
  if (integrationContract === acceptanceContract) {
    findings.push(
      issue(
        'acceptance_integration_contract_conflict',
        'acceptance and integration must use distinct contracts',
        '$.decisionBoundary.integrationContractRef',
      ),
    );
  }
  bindings.forEach((binding, index) => {
    const pointer = `$.reviewContract.reviewerBindings[${index}]`;
    const reviewerIdentityRefs = new Set([binding?.bindingId, binding?.reviewerOwnerRef]);
    const downstreamOwnerRefs = [candidateOwner, acceptanceOwner, integrationOwner];
    const hasProfile = typeof binding?.profileRef === 'string' && binding.profileRef.length > 0;
    const hasDynamic =
      typeof binding?.dynamicBlueprintRef === 'string' && binding.dynamicBlueprintRef.length > 0;
    if (hasProfile === hasDynamic) {
      findings.push(
        issue(
          'reviewer_source_ambiguous',
          'exactly one profileRef or dynamicBlueprintRef is required',
          pointer,
        ),
      );
    }
    if (
      binding?.modelBacked &&
      !(
        typeof binding.promptEngineeringContractRef === 'string' &&
        binding.promptEngineeringContractRef.length > 0
      )
    ) {
      findings.push(
        issue(
          'reviewer_prompt_contract_missing',
          'model-backed reviewer requires a prompt-engineering contract',
          `${pointer}.promptEngineeringContractRef`,
        ),
      );
    }
    if (!binding?.modelBacked && binding?.promptEngineeringContractRef !== null) {
      findings.push(
        issue(
          'deterministic_reviewer_prompt_contract',
          'non-model reviewer must not declare a prompt contract',
          `${pointer}.promptEngineeringContractRef`,
        ),
      );
    }
    if (
      !Array.isArray(binding?.independentFromRefs) ||
      downstreamOwnerRefs.some(ownerRef => !binding.independentFromRefs.includes(ownerRef))
    ) {
      findings.push(
        issue(
          'reviewer_owner_independence_missing',
          'reviewer must explicitly separate from candidate, acceptance, and integration owners',
          `${pointer}.independentFromRefs`,
        ),
      );
    }
    if (downstreamOwnerRefs.some(ownerRef => reviewerIdentityRefs.has(ownerRef))) {
      findings.push(
        issue(
          'reviewer_downstream_owner_conflict',
          'reviewer binding and owner identities must not alias candidate, acceptance, or integration owners',
          `${pointer}.reviewerOwnerRef`,
        ),
      );
    }
    if (
      Array.isArray(binding?.independentFromRefs) &&
      binding.independentFromRefs.some(ref => reviewerIdentityRefs.has(ref))
    ) {
      findings.push(
        issue(
          'reviewer_independence_self_reference',
          'reviewer independence refs must not include the reviewer binding or owner itself',
          `${pointer}.independentFromRefs`,
        ),
      );
    }
    if (binding?.mayMutateCandidate !== false) {
      findings.push(
        issue(
          'reviewer_candidate_mutation',
          'reviewer must remain read-only',
          `${pointer}.mayMutateCandidate`,
        ),
      );
    }
  });

  const correlationMatrixRef = record.reviewContract?.correlationMatrixRef;
  if (bindings.length >= 2 && !correlationMatrixRef) {
    findings.push(
      issue(
        'correlation_matrix_missing',
        'two or more reviewers require one material-correlation matrix',
        '$.reviewContract.correlationMatrixRef',
      ),
    );
  }
  if (bindings.length < 2 && correlationMatrixRef !== null) {
    findings.push(
      issue(
        'correlation_matrix_not_applicable',
        'fewer than two reviewers require a null correlation matrix ref',
        '$.reviewContract.correlationMatrixRef',
      ),
    );
  }

  const quorumPolicy = aggregation.quorumPolicy;
  if (rule?.quorum) {
    if (!quorumPolicy) {
      findings.push(
        issue(
          'quorum_policy_missing',
          'panel quorum requires explicit participation, threshold, veto, abstention, tie, and owner policy',
          '$.reviewContract.aggregation.quorumPolicy',
        ),
      );
    } else {
      if (quorumPolicy.eligibleReviewerCount !== bindings.length) {
        findings.push(
          issue(
            'quorum_eligible_count_mismatch',
            'eligible reviewer count must equal the bound reviewer count',
            '$.reviewContract.aggregation.quorumPolicy.eligibleReviewerCount',
          ),
        );
      }
      if (
        quorumPolicy.minimumParticipation > quorumPolicy.eligibleReviewerCount ||
        quorumPolicy.approvalThreshold > quorumPolicy.minimumParticipation
      ) {
        findings.push(
          issue(
            'quorum_threshold_invalid',
            'approval threshold must not exceed minimum participation or eligible reviewer count',
            '$.reviewContract.aggregation.quorumPolicy',
          ),
        );
      }
      const lenses = new Set(bindings.map(binding => binding?.lens));
      const unknownVetoLenses = (quorumPolicy.vetoLenses || []).filter(lens => !lenses.has(lens));
      if (unknownVetoLenses.length) {
        findings.push(
          issue(
            'quorum_veto_lens_unknown',
            `veto lenses must resolve to reviewer bindings: ${unknownVetoLenses.join(', ')}`,
            '$.reviewContract.aggregation.quorumPolicy.vetoLenses',
          ),
        );
      }
    }
  } else if (quorumPolicy !== null) {
    findings.push(
      issue(
        'quorum_policy_mode_mismatch',
        'quorum policy is only valid for panel_quorum',
        '$.reviewContract.aggregation.quorumPolicy',
      ),
    );
  }

  const rejectedReviewModes = (record.selection?.rejectedCandidates || []).map(
    item => item?.reviewMode,
  );
  if (rejectedReviewModes.includes(reviewMode)) {
    findings.push(
      issue(
        'selected_mode_also_rejected',
        'selected mode cannot also be a rejected candidate',
        '$.selection.rejectedCandidates',
      ),
    );
  }

  if (
    correction.candidateMutationOwnerRef !== candidateOwner ||
    correction.feedbackReturnRef !== candidateOwner
  ) {
    findings.push(
      issue(
        'correction_owner_mismatch',
        'feedback and candidate mutation must return to the candidate owner',
        '$.correction',
      ),
    );
  }
  if (correction.enabled && (correction.maxRounds < 1 || correction.maxRounds > 2)) {
    findings.push(
      issue(
        'correction_round_bound',
        'enabled correction requires one or two rounds',
        '$.correction.maxRounds',
      ),
    );
  }
  if (!correction.enabled && correction.maxRounds !== 0) {
    findings.push(
      issue(
        'disabled_correction_rounds',
        'disabled correction requires maxRounds 0',
        '$.correction.maxRounds',
      ),
    );
  }

  const assurance = record.assurance || {};
  if (rule?.assurance) {
    const lenses = new Set(bindings.map(item => item?.lens));
    for (const requiredLens of ['safety_assurance', 'architecture_assurance']) {
      if (!lenses.has(requiredLens)) {
        findings.push(
          issue(
            'assurance_lens_missing',
            `qualified assurance requires ${requiredLens}`,
            '$.reviewContract.reviewerBindings',
          ),
        );
      }
    }
    if (
      !assurance.required ||
      !assurance.competenceContractRefs?.length ||
      !assurance.authorityContractRefs?.length ||
      !assurance.transitionContractRefs?.length
    ) {
      findings.push(
        issue(
          'assurance_predecessor_missing',
          'qualified assurance requires competence, authority, and transition contracts',
          '$.assurance',
        ),
      );
    }
  } else if (assurance.required) {
    findings.push(
      issue(
        'assurance_mode_mismatch',
        'assurance.required is only valid for qualified_assurance_chain',
        '$.assurance.required',
      ),
    );
  }

  const runtimePolicy = record.runtimePolicy || {};
  if (runtimePolicy.maxConcurrentReviewers > runtimePolicy.queueCapacity) {
    findings.push(
      issue(
        'review_capacity_invalid',
        'maximum concurrent reviewers must not exceed queue capacity',
        '$.runtimePolicy',
      ),
    );
  }
  if (bindings.length > runtimePolicy.queueCapacity) {
    findings.push(
      issue(
        'review_queue_capacity_insufficient',
        'queue capacity must cover every bound reviewer',
        '$.runtimePolicy.queueCapacity',
      ),
    );
  }
  if (
    runtimePolicy.executionSurface !== 'local_coordinator_only' &&
    bindings.length > 0 &&
    runtimePolicy.maxConcurrentReviewers < 1
  ) {
    findings.push(
      issue(
        'worker_concurrency_capacity_missing',
        'worker-backed execution with bound reviewers requires concurrency capacity of at least one',
        '$.runtimePolicy.maxConcurrentReviewers',
      ),
    );
  }
  if (
    runtimePolicy.executionSurface !== 'local_coordinator_only' &&
    !runtimePolicy.executionSurfaceCapabilityRef
  ) {
    findings.push(
      issue(
        'execution_surface_capability_missing',
        'worker-backed execution requires an exact capability probe ref',
        '$.runtimePolicy.executionSurfaceCapabilityRef',
      ),
    );
  }
  if (
    runtimePolicy.executionSurface === 'local_coordinator_only' &&
    runtimePolicy.executionSurfaceCapabilityRef !== null
  ) {
    findings.push(
      issue(
        'local_execution_surface_capability_not_applicable',
        'local coordinator execution requires a null external capability ref',
        '$.runtimePolicy.executionSurfaceCapabilityRef',
      ),
    );
  }

  for (const metricId of record.observability?.requiredMetricIds || []) {
    if (!METRIC_IDS.has(metricId)) {
      findings.push(
        issue(
          'unknown_common_metric',
          `metric id is not in the operational catalog: ${metricId}`,
          '$.observability.requiredMetricIds',
        ),
      );
    }
  }

  const requiredMetricIds = new Set(record.observability?.requiredMetricIds || []);
  for (const metricId of REQUIRED_REVIEW_METRIC_IDS) {
    if (!requiredMetricIds.has(metricId)) {
      findings.push(
        issue(
          'required_review_metric_missing',
          `agent review requires common review metric: ${metricId}`,
          '$.observability.requiredMetricIds',
        ),
      );
    }
  }
  for (const metricId of REQUIRED_PATTERN_METRIC_IDS) {
    if (!requiredMetricIds.has(metricId)) {
      findings.push(
        issue(
          'required_pattern_metric_missing',
          `agent review requires common pattern metric: ${metricId}`,
          '$.observability.requiredMetricIds',
        ),
      );
    }
  }

  const requiredJoinRefs = new Set(record.observability?.requiredJoinRefs || []);
  for (const joinRef of requiredJoinRefs) {
    if (!CANONICAL_JOIN_REFS.has(joinRef)) {
      findings.push(
        issue(
          'noncanonical_observability_join',
          `join ref is not defined by the workflow-pattern contract: ${joinRef}`,
          '$.observability.requiredJoinRefs',
        ),
      );
    }
  }
  for (const joinRef of REQUIRED_ACCEPTANCE_JOIN_REFS) {
    if (!requiredJoinRefs.has(joinRef)) {
      findings.push(
        issue(
          'required_acceptance_join_missing',
          `agent review requires canonical acceptance join: ${joinRef}`,
          '$.observability.requiredJoinRefs',
        ),
      );
    }
  }

  for (const contract of Object.values(OBSERVABILITY_CONTRACTS)) {
    const actualRef = record.observability?.[contract.refField];
    const actualDigest = record.observability?.[contract.digestField];
    const expectedDigest = fileDigest(path.resolve(REPOSITORY_ROOT, contract.ref));
    if (actualRef !== contract.ref || actualDigest !== expectedDigest) {
      findings.push(
        issue(
          'observability_contract_binding_mismatch',
          `${contract.refField} must bind ${contract.ref} at ${expectedDigest}`,
          `$.observability.${contract.refField}`,
        ),
      );
    }
  }

  const observedDigest = record.integrity?.digest;
  const expectedDigest = computedDigest(record);
  if (observedDigest !== expectedDigest) {
    findings.push(
      issue(
        'integrity_digest_mismatch',
        `integrity.digest must equal ${expectedDigest}`,
        '$.integrity.digest',
      ),
    );
  }

  return findings;
}

function checkArchitecture(record) {
  return [...schemaFindings(record), ...semanticFindings(record)].sort((left, right) =>
    `${left.pointer}:${left.id}:${left.reason}`.localeCompare(
      `${right.pointer}:${right.id}:${right.reason}`,
    ),
  );
}

function reportFor(file, record) {
  const findings = checkArchitecture(record);
  return {
    schemaVersion: 'agent-review-architecture-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: findings.length === 0,
    file,
    findings,
  };
}

function main(argv) {
  const args = [...argv];
  const digestOnly = args.includes('--digest-only');
  const pretty = args.includes('--pretty');
  const positional = args.filter(arg => !arg.startsWith('--'));
  if (positional.length !== 1) {
    process.stderr.write(
      'usage: check_agent_review_architecture.cjs [--pretty] [--digest-only] <record.json>\n',
    );
    return 2;
  }
  const file = path.resolve(positional[0]);
  const record = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (digestOnly) {
    process.stdout.write(`${computedDigest(record)}\n`);
    return 0;
  }
  const report = reportFor(file, record);
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return report.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { checkArchitecture, computedDigest, reportFor };
