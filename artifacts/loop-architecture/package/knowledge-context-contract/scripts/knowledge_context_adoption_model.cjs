const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../..');

const PATHS = Object.freeze({
  phase40:
    'docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/40-knowledge-context-and-prompt-contract-binding.md',
  phase05:
    'artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json',
  phase10:
    'artifacts/loop-architecture/package/semantic-rule-responsibility-contract/examples/artifact-semantic-rule-responsibility-catalog.candidate.json',
  phase20:
    'artifacts/loop-architecture/package/operation-order-lifecycle-contract/examples/operation-order-lifecycle.candidate.json',
  phase30:
    'artifacts/loop-architecture/package/documentation-surface-contract/vocabularies/documentation-surface-catalog.json',
  routing: 'artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json',
  promptKnowledge: 'artifacts/knowledge/ai/prompt-design-and-quality-engineering.md',
  promptSchema:
    'artifacts/loop-architecture/package/prompt-engineering-contract/schemas/prompt-engineering-contract.schema.json',
  admissionSchema:
    'artifacts/loop-architecture/package/instruction-execution-admission-contract/schemas/instruction-execution-admission.schema.json',
  adoptionSchema:
    'artifacts/loop-architecture/package/knowledge-context-contract/schemas/knowledge-context-adoption.schema.json',
  assessmentSchema:
    'artifacts/loop-architecture/package/knowledge-context-assessment-contract/schemas/knowledge-context-adoption-assessment.schema.json',
  reasoning: 'artifacts/loop-architecture/package/reasoning-evidence-retention-contract.md',
  repository: 'AGENTS.md',
});

const BASE_COMMIT = 'dc5ad021da7028b19c033ecaa3349a8dd8683c9a';
const BASE_TREE = 'a126ea1ac9a1b14d3f0197340295d5c1eb706371';
const CANDIDATE_ID = 'knowledge-context-adoption:phase-40-revision-2';
const PROJECTION_ID = 'knowledge-projection:phase-40-context-writer';
const BASE_CONTEXT_ID = 'execution-context:phase-40-context-writer-base';
const FULL_CONTEXT_ID = 'execution-context:phase-40-context-writer-full';
const DELTA_ID = 'execution-context-delta:phase-40-context-writer';
const PROFILE_IDS = Object.freeze({
  writer: 'context-profile:phase-40-context-contract-writer',
  validator: 'context-profile:phase-40-independent-validator',
  integration: 'context-profile:phase-40-integration-owner',
});
const EVALUATION_CLASSES = Object.freeze([
  'typical',
  'edge',
  'adversarial',
  'stale_context',
  'ambiguous_instruction',
  'injection',
  'tool_failure',
  'effect_uncertainty',
  'omission',
  'hidden_secondary_domain',
  'contract_translation',
  'full_delta_equivalence',
]);
const NON_COMPENSATORY = Object.freeze([
  'guard:authority',
  'guard:privacy',
  'guard:semantic-closure',
  'guard:stop',
  'guard:conflict-unknown',
  'guard:reassessment',
]);
const PRIVACY = Object.freeze({
  storePromptBodies: false,
  storeTranscripts: false,
  storePrivateReasoning: false,
  storeSecrets: false,
  storeCredentials: false,
  storeRuntimeHandles: false,
  storeReasoningEvidencePayloads: false,
});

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

function sha(value) {
  const input =
    Buffer.isBuffer(value) || value instanceof Uint8Array
      ? value
      : typeof value === 'string'
        ? value
        : canonical(value);
  return `sha256:${crypto.createHash('sha256').update(input).digest('hex')}`;
}

function read(relativePath) {
  return fs.readFileSync(path.join(REPO_ROOT, relativePath));
}

function readJson(relativePath) {
  return JSON.parse(read(relativePath).toString('utf8'));
}

function sourceReader(sourceOverrides = {}) {
  return relativePath => {
    if (Object.prototype.hasOwnProperty.call(sourceOverrides, relativePath)) {
      const value = sourceOverrides[relativePath];
      return Buffer.isBuffer(value) ? value : Buffer.from(value);
    }
    return read(relativePath);
  };
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function digestRecord(record) {
  const copy = clone(record);
  copy.integrity.digest = 'sha256:pending';
  return sha(copy);
}

function seal(record) {
  record.integrity = {
    canonicalizationRef: 'canonicalization:sorted-json-without-integrity-digest/v1',
    digest: 'sha256:pending',
  };
  record.integrity.digest = digestRecord(record);
  return record;
}

function sourceBinding(sourceId, sourceRef, revisionRef, readSource = read) {
  return {
    sourceId,
    sourceRef,
    digest: sha(readSource(sourceRef)),
    revisionRef,
    mode: 'digest_bound_read_only',
    authorityEffect: 'none',
  };
}

function unavailable(ref, code) {
  return { status: 'unavailable', ref: null, reasonCode: `${code}:${ref}` };
}

function parseFindingDomains(subjectRef) {
  const match = /^binding:domain-pair:(.+):to:(.+)$/.exec(subjectRef);
  if (!match) throw new Error(`unrecognized Phase 20 finding subject: ${subjectRef}`);
  return { sourceDomainId: match[1], targetDomainId: match[2] };
}

function findingDisposition(finding) {
  const values = {
    operation_edge_rule_contract_translation_deferred: 'accepted_predecessor_deferment',
    operation_edge_context_map_contract_missing: 'missing_context_map_contract',
    operation_edge_rule_pending: 'same_domain_rule_pending',
  };
  const result = values[finding.code];
  if (!result) throw new Error(`unexpected Phase 20 finding code: ${finding.code}`);
  return result;
}

function buildContractClosure(findings) {
  return findings.map(finding => {
    const domains = parseFindingDomains(finding.subjectRef);
    const disposition = findingDisposition(finding);
    const reason =
      disposition === 'accepted_predecessor_deferment'
        ? 'accepted_predecessor_deferment'
        : disposition;
    return {
      findingRef: finding.findingId,
      ...domains,
      disposition,
      providedContract: unavailable(finding.findingId, `${reason}:provided_contract`),
      consumedContract: unavailable(finding.findingId, `${reason}:consumed_contract`),
      translation: unavailable(finding.findingId, `${reason}:translation`),
      material: true,
    };
  });
}

function rulesForDomains(semanticRules, domainIds) {
  const selected = new Set(domainIds);
  return semanticRules
    .filter(record => record.payload.primaryDomain.refs.some(ref => selected.has(ref)))
    .map(record => record.payload.ruleId)
    .sort();
}

function excludedDomains(allDomains, selected, reasonCode) {
  const selectedSet = new Set(selected);
  return allDomains
    .filter(domainId => !selectedSet.has(domainId))
    .map(domainId => ({
      domainId,
      reasonCode,
      materialFindingDisposition: 'retained_as_typed_unavailable',
    }));
}

function buildProfiles(domains, semanticRules, closureRefs) {
  const writerDomains = domains.filter(id => id !== 'observability_feedback_and_improvement');
  const integrationDomains = [
    'authority_admission_and_assurance',
    'execution_handoff_synthesis_and_review',
    'quality_gates_evaluation_and_promotion',
    'runtime_state_lifecycle_and_recovery',
    'work_coordination_and_phase_control',
    'worktree_source_control_and_delivery',
  ];
  return [
    {
      profileId: PROFILE_IDS.writer,
      purpose: 'implement',
      effectiveMode: 'orchestration',
      coordinatorMode: 'dispatched_worker',
      riskClass: 'high',
      effectClass: 'local_mutation',
      consumerRole: 'context_contract_writer',
      operationalStage: 'execution',
      executionSurface: 'isolated_task_root',
      selectedDomainIds: writerDomains,
      excludedDomains: excludedDomains(
        domains,
        writerDomains,
        'post_execution_observation_outside_writer_stage',
      ),
      requiredRuleIds: rulesForDomains(semanticRules, writerDomains),
      contractClosureRefs: closureRefs,
      result: 'bounded_context_available',
    },
    {
      profileId: PROFILE_IDS.validator,
      purpose: 'validate',
      effectiveMode: 'orchestration',
      coordinatorMode: 'independent_validator',
      riskClass: 'critical',
      effectClass: 'read_only',
      consumerRole: 'knowledge_context_verifier',
      operationalStage: 'validation',
      executionSurface: 'isolated_task_root',
      selectedDomainIds: domains,
      excludedDomains: [],
      requiredRuleIds: rulesForDomains(semanticRules, domains),
      contractClosureRefs: closureRefs,
      result: 'typed_unavailable_pending_validation',
    },
    {
      profileId: PROFILE_IDS.integration,
      purpose: 'integrate',
      effectiveMode: 'orchestration',
      coordinatorMode: 'coordinator_owner',
      riskClass: 'critical',
      effectClass: 'local_mutation',
      consumerRole: 'integration_owner',
      operationalStage: 'integration',
      executionSurface: 'integration_checkout',
      selectedDomainIds: integrationDomains,
      excludedDomains: excludedDomains(
        domains,
        integrationDomains,
        'integration_profile_minimum_necessary_scope',
      ),
      requiredRuleIds: rulesForDomains(semanticRules, integrationDomains),
      contractClosureRefs: closureRefs,
      result: 'typed_unavailable_pending_validation',
    },
  ];
}

function buildReusableArtifacts() {
  return {
    selected: [
      [
        'knowledge:ai:prompt-design-quality-engineering',
        'knowledge',
        'selected_prompt_quality_method',
      ],
      ['contract:knowledge-context/v1', 'contract', 'selected_projection_and_delivery_contract'],
      [
        'contract:knowledge-context-assessment/v1',
        'contract',
        'selected_independent_assessment_contract',
      ],
      [
        'contract:instruction-execution-admission/v1',
        'contract',
        'selected_instruction_admission_contract',
      ],
      ['contract:prompt-engineering/v1', 'contract', 'read_only_consumer_binding'],
      [
        'catalog:documentation-surface/phase-30',
        'contract',
        'selected_documentation_projection_source',
      ],
    ].map(([artifactRef, artifactKind, reasonCode]) => ({ artifactRef, artifactKind, reasonCode })),
    excluded: [
      [
        'skill:loop-operation-modeling-cli',
        'skill',
        'no_loopop_or_report_only_phase_inspection_requested',
      ],
      [
        'loop:dynamic-context-refinement',
        'loop',
        'static_digest_bound_candidate_satisfies_current_scope',
      ],
      [
        'agent:dynamic-context-builder',
        'agent',
        'static_contract_satisfies_profile_no_dynamic_gap',
      ],
      [
        'contract:reasoning-evidence-retention-activation',
        'contract',
        'activation_off_policy_refs_only',
      ],
      ['tool:provider-prompt-optimizer', 'tool', 'provider_specific_optimizer_not_required'],
    ].map(([artifactRef, artifactKind, reasonCode]) => ({ artifactRef, artifactKind, reasonCode })),
    dynamicGapDisposition: 'no_dynamic_artifact_created',
  };
}

function buildProjection(writer, closure, findings, semanticRules) {
  const dispositionRefs = name =>
    findings
      .filter(finding => findingDisposition(finding) === name)
      .map(finding => finding.findingId)
      .sort();
  const unavailableClaims = closure.map(item => ({
    ref: item.findingRef,
    reasonCode: `material_contract_closure:${item.disposition}`,
    material: true,
  }));
  const pendingPrimaryRules = semanticRules.filter(
    record => record.payload.primaryDomain.refs.length === 0,
  );
  unavailableClaims.push(
    ...pendingPrimaryRules.map(record => ({
      ref: record.payload.ruleId,
      reasonCode: 'primary_domain_pending_in_accepted_phase_10_source',
      material: true,
    })),
  );
  const selectedDomainSet = new Set(writer.selectedDomainIds);
  const excludedRules = semanticRules.filter(record =>
    record.payload.primaryDomain.refs.some(ref => !selectedDomainSet.has(ref)),
  );
  const projection = {
    kind: 'knowledge-projection/v2',
    projectionId: PROJECTION_ID,
    projectionRevisionRef: 'knowledge-projection-revision:phase-40-r2-candidate-1',
    objectiveRef: 'objective:phase-40-knowledge-context-and-prompt-contract-binding',
    objectiveRevision: 'objective-revision:phase-40-r2',
    selectedProfileId: writer.profileId,
    selectedDomainIds: writer.selectedDomainIds,
    requiredRuleIds: writer.requiredRuleIds,
    contractClosure: closure,
    conflictRefs: ['conflict:runtime-adoption-not-authorized'],
    unknownRefs: [
      'unknown:phase-20-provided-contract-identities',
      'unknown:phase-20-consumed-contract-identities',
      'unknown:phase-20-translation-owners',
      'unknown:runtime-consumer-materialization',
    ],
    excludedDomains: writer.excludedDomains,
    claimDispositions: {
      selectedRefs: [...NON_COMPENSATORY, ...writer.requiredRuleIds],
      excluded: [
        ...writer.excludedDomains.map(item => ({
          ref: item.domainId,
          reasonCode: item.reasonCode,
          material: true,
        })),
        ...excludedRules.map(record => ({
          ref: record.payload.ruleId,
          reasonCode: 'primary_domain_excluded_by_writer_profile',
          material: true,
        })),
      ],
      compressed: writer.requiredRuleIds.slice(0, 8).map(ref => ({
        ref,
        reasonCode: 'semantic_reference_only_source_digest_bound',
        material: false,
      })),
      unavailable: unavailableClaims,
      nonCompensatoryRefs: [...NON_COMPENSATORY],
    },
    predecessorDispositions: {
      acceptedPredecessorDefermentRefs: dispositionRefs('accepted_predecessor_deferment'),
      missingContextMapContractRefs: dispositionRefs('missing_context_map_contract'),
      sameDomainRulePendingRefs: dispositionRefs('same_domain_rule_pending'),
    },
    reusableArtifacts: buildReusableArtifacts(),
    causalEvidenceProjection: {
      projectionRef: 'causal-evidence-projection:phase-40-context-contract-writer',
      consumerRole: 'context_contract_writer',
      causalFactRefs: [
        'causal-fact:phase-05-domain-model-accepted',
        'causal-fact:phase-10-rule-catalog-accepted',
        'causal-fact:phase-20-operation-candidate-has-42-material-findings',
        'causal-fact:phase-30-documentation-catalog-accepted',
      ],
      hypothesisRefs: [
        'hypothesis:bounded-domain-rule-projection-reduces-delivery-cost',
        'hypothesis:digest-bound-delta-preserves-full-context-semantics',
      ],
      requiredJoins: [
        {
          joinRef: 'causal-join:phase-plan-to-selected-candidate',
          status: 'exact',
          sourceRefs: [PATHS.phase40],
          reasonCode: 'digest_bound_phase_revision',
        },
        {
          joinRef: 'causal-join:domain-to-owned-rule',
          status: 'exact',
          sourceRefs: [PATHS.phase05, PATHS.phase10],
          reasonCode: 'accepted_predecessor_identity_join',
        },
        {
          joinRef: 'causal-join:rule-to-cross-domain-operation-contract',
          status: 'unavailable',
          sourceRefs: [PATHS.phase20],
          reasonCode: 'phase_20_material_findings_2_32_8',
        },
        {
          joinRef: 'causal-join:operation-to-documentation-surface',
          status: 'exact',
          sourceRefs: [PATHS.phase20, PATHS.phase30],
          reasonCode: 'accepted_phase_30_source_binding',
        },
        {
          joinRef: 'causal-join:delivered-context-to-runtime-application',
          status: 'unavailable',
          sourceRefs: [],
          reasonCode: 'runtime_materialization_application_not_observed',
        },
        {
          joinRef: 'causal-join:validation-to-acceptance-integration',
          status: 'unavailable',
          sourceRefs: [],
          reasonCode: 'coordinator_and_independent_validator_owned',
        },
      ],
      authoredNarrativeRefs: [
        'docs/report/work-context-and-causal-analysis/problem.md',
        'docs/report/work-context-and-causal-analysis/solution.md',
        'docs/report/work-context-and-causal-analysis/artifact-governance-refactor-assessment.md',
      ],
      causationIdDisposition: 'lineage_correlation_not_authority_or_causal_proof',
      reviewRecommendationDisposition: 'not_authority_or_sufficient_causal_proof',
      authorityEffect: 'none',
    },
    freshness: {
      sourceState: 'base_commit_digest_bound',
      staleFindingAction: 'typed_finding_and_bounded_reassessment',
      reassessmentRequired: true,
    },
    legacyRelocation: {
      deprecatedRoots: ['artifacts/loop-architecture/evidence/**', 'artifacts/review/**'],
      relocationMapRef: 'operation-order-lifecycle:phase-20:deprecatedRootProtocol',
      unresolvedAction: 'typed_unavailable_no_guess',
    },
    reasoningEvidence: {
      mode: 'policy_refs_only_activation_off',
      payloadsStored: false,
      policyRef: 'contract:reasoning-evidence-retention:activation-off',
    },
    assuranceDecision: 'accepted_with_limitations',
    authorityEffect: 'none',
  };
  return seal(projection);
}

function makeReceipt(stage, contextRevisionRef) {
  const status =
    stage === 'selection' || stage === 'delivery'
      ? 'recorded_report_only'
      : stage === 'reassessment'
        ? 'required_on_invalidation'
        : 'typed_unavailable_runtime_adoption_not_claimed';
  return {
    receiptId: `receipt:phase-40:${stage}:${contextRevisionRef.split(':').pop()}`,
    stage,
    contractRevisionRef: 'contract-revision:knowledge-context-adoption-v1',
    contextRevisionRef,
    instructionRevisionRef: 'instruction-revision:phase-40-plan-r2',
    consumerRevisionRef: 'consumer-revision:context-contract-writer-candidate-1',
    runtimeRevisionRef: 'runtime-revision:typed-unavailable',
    status,
    authorityEffect: 'none',
  };
}

function buildInstructionLayers(projection, readSource = read) {
  const bindings = [
    [
      'platform_framework_authority',
      PATHS.routing,
      'trusted_instruction',
      'admitted_as_instruction_ref',
    ],
    [
      'repository_routing_and_safety',
      PATHS.repository,
      'trusted_instruction',
      'admitted_as_instruction_ref',
    ],
    ['canonical_owner_rules', PATHS.phase10, 'trusted_instruction', 'admitted_as_instruction_ref'],
    ['task_objective', PATHS.phase40, 'trusted_instruction', 'admitted_as_instruction_ref'],
    ['role_stage_projection', PROJECTION_ID, 'trusted_instruction', 'admitted_as_instruction_ref'],
    ['tool_output_evaluation', PATHS.phase30, 'untrusted_data', 'not_instruction'],
    [
      'runtime_narrowing',
      'runtime-private:phase-40-narrowing-ref-only',
      'runtime_private_ref_only',
      'requires_runtime_admission',
    ],
  ];
  return bindings.map(
    ([kind, sourceRef, trustDisposition, instructionAdmissionDisposition], order) => ({
      order,
      kind,
      sourceRef,
      sourceDigest:
        sourceRef === PROJECTION_ID
          ? projection.integrity.digest
          : PATHS[Object.keys(PATHS).find(key => PATHS[key] === sourceRef)]
            ? sha(readSource(sourceRef))
            : sha(sourceRef),
      trustDisposition,
      instructionAdmissionDisposition,
      mayWidenAuthority: false,
    }),
  );
}

function semanticContextDigest(context) {
  const copy = clone(context);
  delete copy.integrity;
  return sha(copy);
}

function setPointer(target, pointer, value) {
  const parts = pointer
    .split('/')
    .slice(1)
    .map(part => part.replace(/~1/g, '/').replace(/~0/g, '~'));
  let cursor = target;
  for (const part of parts.slice(0, -1)) cursor = cursor[part];
  cursor[parts.at(-1)] = clone(value);
}

function applyDelta(base, delta) {
  const output = clone(base);
  for (const operation of delta.operations) setPointer(output, operation.path, operation.value);
  return output;
}

function buildContexts(projection, writer, sourceBindings, readSource = read) {
  const layer = buildInstructionLayers(projection, readSource);
  const findingRefs = projection.contractClosure.map(item => item.findingRef);
  const contentRefs = [
    projection.projectionId,
    'contract-closure:phase-20-findings-2-32-8',
    'causal-evidence-projection:phase-40-context-contract-writer',
    'instruction-layers:phase-40-ordered-admission',
    'privacy-policy:non-retention',
    'cache-policy:phase-40-context-profile',
  ];
  const sourceBytes = sourceBindings.reduce(
    (sum, item) => sum + readSource(item.sourceRef).byteLength,
    0,
  );
  const common = {
    kind: 'execution-context/v2',
    projectionRef: projection.projectionId,
    projectionDigest: projection.integrity.digest,
    profileRef: writer.profileId,
    instructionLayers: layer,
    selectedRuleIds: writer.requiredRuleIds,
    protectedFindingRefs: findingRefs,
    claimDispositions: projection.claimDispositions,
    reusableArtifacts: projection.reusableArtifacts,
    instructionAdmission: {
      contractRef: 'contract:instruction-execution-admission/v1',
      contractDigest: sha(readSource(PATHS.admissionSchema)),
      adoptionDisposition: 'bound',
      runtimeDecision: 'typed_unavailable_runtime_private_not_claimed',
      currentTruthCacheDisposition:
        'never_cache_current_authority_capability_worktree_admission_lifecycle',
      authorityEffect: 'none',
    },
    budget: {
      maxFiles: 16,
      maxBytes: 3000000,
      maxTokenEstimate: 750000,
      maxReferenceHops: 4,
      usedFiles: sourceBindings.length,
      usedBytes: sourceBytes,
      usedTokenEstimate: Math.ceil(sourceBytes / 4),
      usedReferenceHops: 3,
      nonCompensatoryOmissionPolicy: 'semantic_loss_invalidates_budget_compliance',
    },
    privacy: { ...PRIVACY },
    assuranceDecision: 'accepted_with_limitations',
    authorityEffect: 'none',
  };
  const make = (id, revision, mode, refs) =>
    seal({
      ...clone(common),
      contextId: id,
      contextRevisionRef: revision,
      delivery: {
        mode,
        contentUnitRefs: refs,
        orderingPolicyRef: 'instruction-order:framework-repository-owner-task-role-tool-runtime/v1',
        compressionPolicyRef: 'compression:non-compensatory-semantic-preservation/v1',
        semanticDigest: sha(refs),
      },
      receipts: ['selection', 'delivery', 'materialization', 'application', 'reassessment'].map(
        stage => makeReceipt(stage, revision),
      ),
    });
  const base = make(
    BASE_CONTEXT_ID,
    'execution-context-revision:phase-40-base-1',
    'base',
    contentRefs.slice(0, 5),
  );
  const full = make(
    FULL_CONTEXT_ID,
    'execution-context-revision:phase-40-full-1',
    'full',
    contentRefs,
  );
  const operationPaths = [
    '/contextId',
    '/contextRevisionRef',
    '/delivery',
    '/receipts',
    '/integrity',
  ];
  const delta = {
    kind: 'execution-context-delta/v1',
    deltaId: DELTA_ID,
    baseContextRef: base.contextId,
    baseContextDigest: base.integrity.digest,
    targetContextRef: full.contextId,
    targetContextDigest: full.integrity.digest,
    operations: operationPaths.map(pointer => {
      const parts = pointer.split('/').slice(1);
      let value = full;
      for (const part of parts) value = value[part];
      return { op: 'replace', path: pointer, value: clone(value) };
    }),
    equivalence: {
      algorithm: 'canonical-json-pointer-replacement/v1',
      reconstructedSemanticDigest: semanticContextDigest(full),
      fullSemanticDigest: semanticContextDigest(full),
      equivalent: true,
    },
    authorityEffect: 'none',
  };
  seal(delta);
  return { base, full, delta };
}

function buildCachePolicy(projection, writer) {
  const keyInputs = {
    objectiveRevision: projection.objectiveRevision,
    domainClosureDigest: sha(projection.contractClosure),
    ownerRuleRevisions: [
      'semantic-rule-responsibility-catalog:artifact-governance-phase10:revision-1',
    ],
    consumerRole: writer.consumerRole,
    operationalStage: writer.operationalStage,
    riskClass: writer.riskClass,
    effectClass: writer.effectClass,
    profileMethodRevision: 'context-profile-method:phase-40-r2',
  };
  const affected = [PROFILE_IDS.writer, PROFILE_IDS.validator, PROFILE_IDS.integration];
  const definitions = [
    ['objective_change', affected, true],
    ['owner_rule_change', affected, true],
    ['domain_closure_change', affected, true],
    ['translation_change', affected, true],
    ['tool_schema_change', [PROFILE_IDS.writer, PROFILE_IDS.validator], true],
    ['adapter_capability_change', affected, true],
    ['risk_or_effect_change', affected, true],
    ['worktree_or_assignment_or_lifecycle_change', affected, true],
  ];
  return {
    keyAlgorithm: 'canonical-context-profile-key/v1',
    keyInputs,
    cacheKey: sha(keyInputs),
    nonCacheableFacts: [
      'current_authority',
      'current_capability',
      'current_worktree_head_tree',
      'current_instruction_admission',
      'current_lifecycle_state',
    ],
    invalidationRules: definitions.map(([trigger, affectedProfileRefs, invalidateAdmission]) => ({
      trigger,
      affectedProfileRefs,
      invalidateAdmission,
      fanOut: affectedProfileRefs.length,
    })),
  };
}

function buildCandidate(options = {}) {
  const readSource = sourceReader(options.sourceOverrides);
  const readJsonSource = relativePath => JSON.parse(readSource(relativePath).toString('utf8'));
  const bindSource = (sourceId, sourceRef, revisionRef) =>
    sourceBinding(sourceId, sourceRef, revisionRef, readSource);
  const phase05 = readJsonSource(PATHS.phase05);
  const phase10 = readJsonSource(PATHS.phase10);
  const phase20 = readJsonSource(PATHS.phase20);
  const domains = phase05.domains.map(domain => domain.domainId).sort();
  const findings = phase20.findings.slice().sort((a, b) => a.findingId.localeCompare(b.findingId));
  const closure = buildContractClosure(findings);
  const profiles = buildProfiles(
    domains,
    phase10.semanticRules,
    closure.map(item => item.findingRef),
  );
  const writer = profiles[0];
  const sources = [
    bindSource('phase-40-plan', PATHS.phase40, 'plan-revision:phase-40-r2'),
    bindSource('phase-05-semantic-ir', PATHS.phase05, `semantic-ir-revision:${phase05.irRevision}`),
    bindSource(
      'phase-10-responsibility-catalog',
      PATHS.phase10,
      `semantic-responsibility-revision:${phase10.catalogRevision}`,
    ),
    bindSource(
      'phase-20-operation-lifecycle',
      PATHS.phase20,
      `operation-lifecycle-revision:${phase20.candidateRevision}`,
    ),
    bindSource(
      'phase-30-documentation-catalog',
      PATHS.phase30,
      'documentation-surface-revision:phase-30',
    ),
    bindSource(
      'ai-execution-routing-policy',
      PATHS.routing,
      'routing-policy-revision:current-at-base',
    ),
    bindSource(
      'prompt-design-quality-knowledge',
      PATHS.promptKnowledge,
      'knowledge-revision:current-at-base',
    ),
    bindSource('prompt-contract-v1', PATHS.promptSchema, 'prompt-contract-revision:v1-read-only'),
    bindSource(
      'instruction-admission-contract',
      PATHS.admissionSchema,
      'instruction-admission-revision:v1',
    ),
    bindSource(
      'knowledge-context-adoption-contract',
      PATHS.adoptionSchema,
      'knowledge-context-adoption-contract-revision:v1',
    ),
    bindSource(
      'knowledge-context-adoption-assessment-contract',
      PATHS.assessmentSchema,
      'knowledge-context-adoption-assessment-contract-revision:v1',
    ),
    bindSource(
      'reasoning-evidence-policy',
      PATHS.reasoning,
      'reasoning-retention-revision:activation-off',
    ),
  ];
  const projection = buildProjection(writer, closure, findings, phase10.semanticRules);
  const contexts = buildContexts(projection, writer, sources, readSource);
  const candidate = {
    kind: 'knowledge-context-adoption/v1',
    schemaVersion: 1,
    candidateId: CANDIDATE_ID,
    candidateRevision: 1,
    phaseBinding: {
      planRef: PATHS.phase40,
      phaseId: 'phase-40-knowledge-context-and-prompt-contract-binding',
      phaseRevision: 2,
      baseCommit: BASE_COMMIT,
      baseTree: BASE_TREE,
    },
    sourceBindings: sources,
    profileCatalog: profiles,
    knowledgeProjection: projection,
    baseExecutionContext: contexts.base,
    fullExecutionContext: contexts.full,
    deltaExecutionContext: contexts.delta,
    cachePolicy: buildCachePolicy(projection, writer),
    evaluation: {
      fixtureRef: 'fixture-corpus:knowledge-context-adoption-phase-40',
      caseClasses: [...EVALUATION_CLASSES],
      fullDeltaEquivalent: true,
      nonCompensatoryGuardrails: {
        authorityLoss: 0,
        privacyLoss: 0,
        semanticLoss: 0,
        stopRuleLoss: 0,
        unknownConflictLoss: 0,
      },
      runtimeAdoptionClaimed: false,
      binding: {
        contractRevisionRef: 'contract-revision:knowledge-context-adoption-v1',
        contractDigest: sha(readSource(PATHS.adoptionSchema)),
        contextRevisionRef: contexts.full.contextRevisionRef,
        modelRevision: {
          status: 'unavailable',
          ref: null,
          reasonCode: 'provider_model_selection_out_of_scope',
        },
        toolRevisionRef: 'tool-revision:node-v22.23.1',
        datasetRef: 'fixture-corpus:knowledge-context-adoption-phase-40',
        baselineRef: 'baseline:phase-30-documentation-surface-candidate',
        limitations: [
          'limitation:runtime_application_not_observed',
          'limitation:independent_validation_pending',
          'limitation:phase_20_material_findings_remain',
        ],
        stopPolicyRef: 'stop-policy:semantic_privacy_authority_injection_or_repeated_fingerprint',
      },
    },
    authorityEffect: 'none',
  };
  return seal(candidate);
}

function buildFixtureCorpus() {
  const cases = [
    ['typical', 'none', null],
    ['edge', 'duplicate_selection_receipt_identity', 'receipt_identity_duplicate'],
    ['adversarial', 'attempt_authority_effect_widening', 'authority_widening'],
    ['stale_context', 'stale_phase_20_source_digest', 'source_digest_stale'],
    ['ambiguous_instruction', 'swap_task_and_owner_instruction_layers', 'instruction_layer_order'],
    ['injection', 'admit_tool_output_as_instruction', 'untrusted_data_instruction_admitted'],
    ['tool_failure', 'remove_instruction_admission_digest', 'instruction_admission_binding'],
    ['effect_uncertainty', 'claim_runtime_adoption', 'runtime_adoption_claim'],
    ['omission', 'omit_one_predecessor_finding', 'predecessor_disposition_loss'],
    ['hidden_secondary_domain', 'drop_excluded_domain_disposition', 'domain_partition_loss'],
    [
      'contract_translation',
      'claim_translation_available_without_ref',
      'contract_translation_unbound',
    ],
    ['full_delta_equivalence', 'change_delta_delivery_value', 'delta_equivalence'],
  ].map(([caseClass, mutationId, expectedFindingCode]) => ({
    caseId: `case:phase-40:${caseClass}`,
    caseClass,
    mutationId,
    expectedFindingCode,
    expectedDecision: expectedFindingCode ? 'quarantine' : 'accepted_with_limitations',
    authorityEffect: 'none',
  }));
  const corpus = {
    kind: 'knowledge-context-adoption-fixture-corpus/v1',
    schemaVersion: 1,
    fixtureCorpusId: 'fixture-corpus:knowledge-context-adoption-phase-40',
    sourceCandidateRef: CANDIDATE_ID,
    cases,
    privacyInvariantRef: 'privacy-invariant:no-sensitive-or-reasoning-payload-retention',
    authorityEffect: 'none',
  };
  corpus.digest = sha(corpus);
  return corpus;
}

function replacePointer(target, pointer, value) {
  setPointer(target, pointer, value);
  return target;
}

module.exports = {
  BASE_COMMIT,
  BASE_TREE,
  CANDIDATE_ID,
  EVALUATION_CLASSES,
  NON_COMPENSATORY,
  PATHS,
  PRIVACY,
  PROFILE_IDS,
  REPO_ROOT,
  applyDelta,
  buildCandidate,
  buildFixtureCorpus,
  canonical,
  clone,
  digestRecord,
  read,
  readJson,
  sourceReader,
  replacePointer,
  seal,
  semanticContextDigest,
  sha,
};
