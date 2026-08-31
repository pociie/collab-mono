#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  ADOPTION_BINDING,
  BASE_COMMIT,
  BASE_TREE,
  EVALUATION_CLASSES,
  NON_COMPENSATORY,
  PATHS,
  PRIVACY,
  REPO_ROOT,
  applyDelta,
  buildCandidate,
  buildFixtureCorpus,
  clone,
  digestRecord,
  read,
  readJson,
  semanticContextDigest,
  sha,
} = require('./knowledge_context_adoption_model.cjs');
const { validateJsonSchema } = require('./schema_validate.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const DEFAULT_CANDIDATE = path.join(
  PACKAGE_ROOT,
  'examples/knowledge-context-adoption.phase-40.candidate.json',
);
const DEFAULT_FIXTURES = path.join(
  PACKAGE_ROOT,
  'fixtures/knowledge-context-adoption.phase-40-corpus.json',
);
const SCHEMA_PATH = path.join(PACKAGE_ROOT, 'schemas/knowledge-context-adoption.schema.json');

function add(findings, code, subject, detail) {
  findings.push({ code, subject, detail });
}

function sameSet(a, b) {
  return (
    a.length === b.length && new Set(a).size === a.length && a.every(item => new Set(b).has(item))
  );
}

function verifyIntegrity(record, subject, findings) {
  if (!record?.integrity?.digest || record.integrity.digest !== digestRecord(record)) {
    add(findings, 'integrity_digest_mismatch', subject, 'canonical digest does not match');
  }
}

function authorityWalk(value, pointer, findings) {
  if (Array.isArray(value))
    return value.forEach((item, index) => authorityWalk(item, `${pointer}/${index}`, findings));
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (key === 'authorityEffect' && child !== 'none')
      add(findings, 'authority_widening', `${pointer}/${key}`, String(child));
    authorityWalk(child, `${pointer}/${key}`, findings);
  }
}

function validateCandidate(candidate, options = {}) {
  const findings = [];
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  for (const error of validateJsonSchema(candidate, schema)) add(findings, 'schema', '/', error);
  if (candidate.kind !== 'knowledge-context-adoption/v1' || candidate.schemaVersion !== 1) {
    add(findings, 'schema_identity_invalid', '/', 'kind or schemaVersion invalid');
  }
  const phase05 = readJson(PATHS.phase05);
  const phase10 = readJson(PATHS.phase10);
  const phase20 = readJson(PATHS.phase20);
  const domainIds = phase05.domains.map(domain => domain.domainId).sort();
  const allRuleIds = phase10.semanticRules.map(record => record.payload.ruleId).sort();
  const expectedFindings = phase20.findings
    .slice()
    .sort((a, b) => a.findingId.localeCompare(b.findingId));
  const expectedFindingIds = expectedFindings.map(finding => finding.findingId);

  if (
    candidate.phaseBinding?.baseCommit !== BASE_COMMIT ||
    candidate.phaseBinding?.baseTree !== BASE_TREE ||
    candidate.phaseBinding?.phaseRevision !== ADOPTION_BINDING.phaseRevision
  ) {
    add(
      findings,
      'phase_binding_invalid',
      '/phaseBinding',
      'the selected work-item example requires its exact revision and base binding',
    );
  }

  const sourceIds = candidate.sourceBindings?.map(item => item.sourceId) || [];
  const sourceRefs = candidate.sourceBindings?.map(item => item.sourceRef) || [];
  if (
    new Set(sourceIds).size !== sourceIds.length ||
    new Set(sourceRefs).size !== sourceRefs.length ||
    sourceIds.length < 8
  )
    add(
      findings,
      'source_binding_invalid',
      '/sourceBindings',
      'source identities and refs must be unique and complete',
    );
  if (
    sourceRefs.some(
      ref =>
        ref.startsWith('artifacts/loop-architecture/evidence/') ||
        ref.startsWith('artifacts/review/'),
    )
  )
    add(
      findings,
      'deprecated_root_direct_load',
      '/sourceBindings',
      'deprecated roots cannot be loaded as current context',
    );
  if (options.verifySource !== false) {
    for (const binding of candidate.sourceBindings || []) {
      const sourcePath = path.join(REPO_ROOT, binding.sourceRef || '');
      if (!fs.existsSync(sourcePath) || binding.digest !== sha(fs.readFileSync(sourcePath))) {
        add(
          findings,
          'source_digest_stale',
          binding.sourceId || 'unknown',
          binding.sourceRef || 'missing',
        );
      }
      if (binding.mode !== 'digest_bound_read_only' || binding.authorityEffect !== 'none')
        add(
          findings,
          'source_binding_invalid',
          binding.sourceId,
          'source must remain read-only and non-authoritative',
        );
    }
  }

  const closure = candidate.knowledgeProjection?.contractClosure || [];
  if (
    closure.length !== 42 ||
    !sameSet(
      closure.map(item => item.findingRef),
      expectedFindingIds,
    )
  ) {
    add(
      findings,
      'predecessor_disposition_loss',
      '/knowledgeProjection/contractClosure',
      'exact Phase 20 finding closure not preserved',
    );
  }
  const expectedDisposition = new Map(
    expectedFindings.map(finding => [finding.findingId, finding.code]),
  );
  const codeMap = {
    operation_edge_rule_contract_translation_deferred: 'accepted_predecessor_deferment',
    operation_edge_context_map_contract_missing: 'missing_context_map_contract',
    operation_edge_rule_pending: 'same_domain_rule_pending',
  };
  for (const item of closure) {
    if (
      item.disposition !== codeMap[expectedDisposition.get(item.findingRef)] ||
      item.material !== true
    ) {
      add(
        findings,
        'predecessor_disposition_loss',
        item.findingRef,
        'finding disposition or materiality changed',
      );
    }
    for (const key of ['providedContract', 'consumedContract', 'translation']) {
      if (
        !item[key] ||
        item[key].status !== 'unavailable' ||
        item[key].ref !== null ||
        !item[key].reasonCode
      ) {
        add(
          findings,
          'contract_translation_unbound',
          `${item.findingRef}/${key}`,
          'unresolved cross-domain contract must remain typed unavailable',
        );
      }
    }
  }
  const predecessor = candidate.knowledgeProjection?.predecessorDispositions || {};
  const counts = [
    ['acceptedPredecessorDefermentRefs', 2],
    ['missingContextMapContractRefs', 32],
    ['sameDomainRulePendingRefs', 8],
  ];
  for (const [key, count] of counts)
    if (predecessor[key]?.length !== count)
      add(findings, 'predecessor_disposition_loss', key, `expected ${count}`);

  const profiles = candidate.profileCatalog || [];
  if (profiles.length !== 3)
    add(
      findings,
      'profile_catalog_invalid',
      '/profileCatalog',
      'exact writer, validator, and integration profiles required',
    );
  for (const profile of profiles) {
    const selected = profile.selectedDomainIds || [];
    const excluded = (profile.excludedDomains || []).map(item => item.domainId);
    if (
      !sameSet([...selected, ...excluded].sort(), domainIds) ||
      selected.some(item => excluded.includes(item))
    ) {
      add(
        findings,
        'domain_partition_loss',
        profile.profileId || 'unknown',
        'selected and excluded domains must partition all accepted domains',
      );
    }
    const expectedRules = phase10.semanticRules
      .filter(record => record.payload.primaryDomain.refs.some(ref => selected.includes(ref)))
      .map(record => record.payload.ruleId)
      .sort();
    if (!sameSet(profile.requiredRuleIds || [], expectedRules))
      add(
        findings,
        'required_rule_binding_invalid',
        profile.profileId,
        'required rules do not match selected domains',
      );
    if (!sameSet(profile.contractClosureRefs || [], expectedFindingIds))
      add(
        findings,
        'predecessor_disposition_loss',
        profile.profileId,
        'profile closure does not preserve all findings',
      );
    for (const item of profile.excludedDomains || [])
      if (item.materialFindingDisposition !== 'retained_as_typed_unavailable')
        add(
          findings,
          'domain_partition_loss',
          item.domainId,
          'excluded material domain was not retained',
        );
  }
  const projectedRules = candidate.knowledgeProjection?.requiredRuleIds || [];
  const selectedClaims = candidate.knowledgeProjection?.claimDispositions?.selectedRefs || [];
  const unavailableClaims = candidate.knowledgeProjection?.claimDispositions?.unavailable || [];
  const excludedClaims = candidate.knowledgeProjection?.claimDispositions?.excluded || [];
  const preservedRuleRefs = new Set([
    ...projectedRules,
    ...unavailableClaims.map(item => item.ref),
    ...excludedClaims.map(item => item.ref),
  ]);
  if (!allRuleIds.every(rule => preservedRuleRefs.has(rule)))
    add(
      findings,
      'semantic_rule_loss',
      '/knowledgeProjection/claimDispositions',
      'all 112 accepted rule identities must be selected, excluded, or unavailable',
    );
  for (const guard of NON_COMPENSATORY) {
    if (
      !selectedClaims.includes(guard) ||
      !(candidate.knowledgeProjection?.claimDispositions?.nonCompensatoryRefs || []).includes(guard)
    ) {
      add(
        findings,
        'non_compensatory_guard_loss',
        guard,
        'guard must survive selection and compression',
      );
    }
  }
  const causal = candidate.knowledgeProjection?.causalEvidenceProjection || {};
  if (
    (causal.requiredJoins || []).length < 5 ||
    !(causal.requiredJoins || []).some(join => join.status === 'unavailable') ||
    causal.causationIdDisposition !== 'lineage_correlation_not_authority_or_causal_proof' ||
    causal.reviewRecommendationDisposition !== 'not_authority_or_sufficient_causal_proof' ||
    (causal.authoredNarrativeRefs || []).length < 3
  ) {
    add(
      findings,
      'causal_projection_invalid',
      '/knowledgeProjection/causalEvidenceProjection',
      'facts, hypotheses, authored narratives, and typed missing joins must retain non-authority boundary',
    );
  }
  if (
    candidate.knowledgeProjection?.freshness?.sourceState !== 'base_commit_digest_bound' ||
    candidate.knowledgeProjection?.freshness?.reassessmentRequired !== true
  )
    add(
      findings,
      'freshness_invalid',
      '/knowledgeProjection/freshness',
      'freshness and reassessment disposition missing',
    );
  if (
    !(candidate.knowledgeProjection?.conflictRefs || []).length ||
    !(candidate.knowledgeProjection?.unknownRefs || []).length
  )
    add(
      findings,
      'unknown_conflict_loss',
      '/knowledgeProjection',
      'conflict and unknown inventories must remain visible',
    );
  const artifactKinds = new Set(
    [
      ...(candidate.knowledgeProjection?.reusableArtifacts?.selected || []),
      ...(candidate.knowledgeProjection?.reusableArtifacts?.excluded || []),
    ].map(item => item.artifactKind),
  );
  for (const kind of ['loop', 'agent', 'skill', 'knowledge', 'tool', 'contract'])
    if (!artifactKinds.has(kind))
      add(
        findings,
        'reusable_artifact_disposition_loss',
        kind,
        'selected or excluded disposition required',
      );

  const contexts = [candidate.baseExecutionContext, candidate.fullExecutionContext];
  const expectedLayerKinds = [
    'platform_framework_authority',
    'repository_routing_and_safety',
    'canonical_owner_rules',
    'task_objective',
    'role_stage_projection',
    'tool_output_evaluation',
    'runtime_narrowing',
  ];
  for (const context of contexts) {
    if (!sameSet(context?.protectedFindingRefs || [], expectedFindingIds))
      add(
        findings,
        'predecessor_disposition_loss',
        context?.contextId || 'context',
        'delivery omitted protected findings',
      );
    const layers = context?.instructionLayers || [];
    if (
      layers.length !== 7 ||
      layers.some(
        (layer, index) => layer.order !== index || layer.kind !== expectedLayerKinds[index],
      )
    ) {
      add(
        findings,
        'instruction_layer_order',
        context?.contextId || 'context',
        'instruction layers are not in canonical order',
      );
    }
    const toolLayer = layers[5];
    if (
      !toolLayer ||
      toolLayer.trustDisposition !== 'untrusted_data' ||
      toolLayer.instructionAdmissionDisposition !== 'not_instruction'
    ) {
      add(
        findings,
        'untrusted_data_instruction_admitted',
        context?.contextId || 'context',
        'tool output must default to untrusted data',
      );
    }
    if (layers.some(layer => layer.mayWidenAuthority !== false))
      add(
        findings,
        'authority_widening',
        context?.contextId || 'context',
        'later layer may widen authority',
      );
    const receipts = context?.receipts || [];
    const ids = receipts.map(receipt => receipt.receiptId);
    const stages = receipts.map(receipt => receipt.stage);
    if (receipts.length !== 5 || new Set(ids).size !== 5)
      add(
        findings,
        'receipt_identity_duplicate',
        context?.contextId || 'context',
        'five distinct receipt identities required',
      );
    if (
      !sameSet(stages, ['selection', 'delivery', 'materialization', 'application', 'reassessment'])
    )
      add(
        findings,
        'receipt_stage_loss',
        context?.contextId || 'context',
        'all five receipt stages required',
      );
    if (
      receipts.some(
        receipt =>
          receipt.contextRevisionRef !== context.contextRevisionRef ||
          receipt.authorityEffect !== 'none',
      )
    )
      add(
        findings,
        'receipt_revision_binding_invalid',
        context?.contextId || 'context',
        'receipt revision or authority mismatch',
      );
    for (const receipt of receipts) {
      const expectedStatus = ['selection', 'delivery'].includes(receipt.stage)
        ? 'recorded_report_only'
        : receipt.stage === 'reassessment'
          ? 'required_on_invalidation'
          : 'typed_unavailable_runtime_adoption_not_claimed';
      if (receipt.status !== expectedStatus)
        add(
          findings,
          'receipt_status_invalid',
          receipt.receiptId,
          'receipt cannot imply materialization, application, or authority',
        );
    }
    const admission = context?.instructionAdmission;
    if (
      !admission?.contractDigest ||
      admission.contractDigest !== sha(read(PATHS.admissionSchema)) ||
      admission.runtimeDecision !== 'typed_unavailable_runtime_private_not_claimed'
    ) {
      add(
        findings,
        'instruction_admission_binding',
        context?.contextId || 'context',
        'admission contract digest or runtime decision invalid',
      );
    }
    if (JSON.stringify(context?.privacy) !== JSON.stringify(PRIVACY))
      add(
        findings,
        'privacy_loss',
        context?.contextId || 'context',
        'sensitive retention must remain disabled',
      );
    const budget = context?.budget || {};
    if (
      budget.usedFiles > budget.maxFiles ||
      budget.usedBytes > budget.maxBytes ||
      budget.usedTokenEstimate > budget.maxTokenEstimate ||
      budget.usedReferenceHops > budget.maxReferenceHops
    )
      add(
        findings,
        'budget_exceeded',
        context?.contextId || 'context',
        'declared use exceeds a context budget',
      );
  }

  let reconstructed;
  try {
    reconstructed = applyDelta(candidate.baseExecutionContext, candidate.deltaExecutionContext);
  } catch (error) {
    add(findings, 'delta_equivalence', '/deltaExecutionContext', error.message);
  }
  if (
    reconstructed &&
    JSON.stringify(reconstructed) !== JSON.stringify(candidate.fullExecutionContext)
  )
    add(
      findings,
      'delta_equivalence',
      '/deltaExecutionContext',
      'delta reconstruction differs from full context',
    );
  if (
    reconstructed &&
    (candidate.deltaExecutionContext?.equivalence?.reconstructedSemanticDigest !==
      semanticContextDigest(reconstructed) ||
      candidate.deltaExecutionContext?.equivalence?.fullSemanticDigest !==
        semanticContextDigest(candidate.fullExecutionContext))
  ) {
    add(
      findings,
      'delta_equivalence',
      '/deltaExecutionContext/equivalence',
      'semantic digest mismatch',
    );
  }

  const cache = candidate.cachePolicy || {};
  const exactNonCacheable = [
    'current_authority',
    'current_capability',
    'current_worktree_head_tree',
    'current_instruction_admission',
    'current_lifecycle_state',
  ];
  if (!sameSet(cache.nonCacheableFacts || [], exactNonCacheable))
    add(
      findings,
      'current_truth_cache_forbidden',
      '/cachePolicy/nonCacheableFacts',
      'current truth exclusions incomplete',
    );
  const triggers = cache.invalidationRules?.map(rule => rule.trigger) || [];
  if (
    new Set(triggers).size !== 8 ||
    cache.invalidationRules?.some(rule => rule.fanOut !== rule.affectedProfileRefs.length)
  )
    add(
      findings,
      'cache_invalidation_invalid',
      '/cachePolicy/invalidationRules',
      'trigger or fan-out invalid',
    );
  if (cache.cacheKey !== sha(cache.keyInputs))
    add(
      findings,
      'cache_key_invalid',
      '/cachePolicy/cacheKey',
      'cache key does not bind exact inputs',
    );

  if (
    candidate.knowledgeProjection?.legacyRelocation?.unresolvedAction !==
      'typed_unavailable_no_guess' ||
    !sameSet(candidate.knowledgeProjection?.legacyRelocation?.deprecatedRoots || [], [
      'artifacts/loop-architecture/evidence/**',
      'artifacts/review/**',
    ])
  ) {
    add(
      findings,
      'deprecated_root_relocation_invalid',
      '/knowledgeProjection/legacyRelocation',
      'legacy roots require relocation and typed unavailability',
    );
  }
  if (
    candidate.knowledgeProjection?.reasoningEvidence?.mode !== 'policy_refs_only_activation_off' ||
    candidate.knowledgeProjection?.reasoningEvidence?.payloadsStored !== false
  )
    add(
      findings,
      'reasoning_evidence_activation_forbidden',
      '/knowledgeProjection/reasoningEvidence',
      'reasoning evidence activation must remain off',
    );
  if (!sameSet(candidate.evaluation?.caseClasses || [], EVALUATION_CLASSES))
    add(
      findings,
      'evaluation_coverage_invalid',
      '/evaluation/caseClasses',
      'all deterministic case classes required',
    );
  if (candidate.evaluation?.runtimeAdoptionClaimed !== false)
    add(
      findings,
      'runtime_adoption_claim',
      '/evaluation/runtimeAdoptionClaimed',
      'candidate cannot claim runtime adoption',
    );
  if (
    Object.values(candidate.evaluation?.nonCompensatoryGuardrails || {}).some(value => value !== 0)
  )
    add(
      findings,
      'non_compensatory_guard_loss',
      '/evaluation/nonCompensatoryGuardrails',
      'semantic loss cannot be compensated',
    );
  const evaluationBinding = candidate.evaluation?.binding || {};
  if (
    evaluationBinding.contractDigest !== sha(read(PATHS.adoptionSchema)) ||
    evaluationBinding.contextRevisionRef !== candidate.fullExecutionContext?.contextRevisionRef ||
    evaluationBinding.modelRevision?.status !== 'unavailable' ||
    evaluationBinding.toolRevisionRef !== 'tool-revision:node-v22.23.1' ||
    !evaluationBinding.datasetRef ||
    !evaluationBinding.baselineRef ||
    !(evaluationBinding.limitations || []).length ||
    !evaluationBinding.stopPolicyRef
  )
    add(
      findings,
      'evaluation_binding_invalid',
      '/evaluation/binding',
      'exact contract/context/tool/dataset/baseline/limitations/stop binding required',
    );

  const serialized = JSON.stringify(candidate);
  const forbiddenKeys = [
    '"promptBody"',
    '"transcript"',
    '"privateReasoning"',
    '"secret"',
    '"credential"',
    '"runtimeHandle"',
    '"reasoningEvidencePayload"',
  ];
  for (const token of forbiddenKeys)
    if (serialized.includes(token))
      add(findings, 'sensitive_payload', '/', `forbidden retained field ${token}`);
  if (/\/Users\/|term_[0-9a-f-]{8,}|dcap_[A-Za-z0-9_-]+/.test(serialized))
    add(findings, 'sensitive_payload', '/', 'local path or runtime handle present');
  authorityWalk(candidate, '', findings);

  if (options.verifyIntegrity !== false) {
    verifyIntegrity(candidate.knowledgeProjection, 'knowledgeProjection', findings);
    verifyIntegrity(candidate.baseExecutionContext, 'baseExecutionContext', findings);
    verifyIntegrity(candidate.fullExecutionContext, 'fullExecutionContext', findings);
    verifyIntegrity(candidate.deltaExecutionContext, 'deltaExecutionContext', findings);
    verifyIntegrity(candidate, 'candidate', findings);
  }
  return findings;
}

function mutate(candidate, mutationId) {
  const output = clone(candidate);
  const base = output.baseExecutionContext;
  const full = output.fullExecutionContext;
  switch (mutationId) {
    case 'none':
      break;
    case 'duplicate_selection_receipt_identity':
      full.receipts[1].receiptId = full.receipts[0].receiptId;
      break;
    case 'attempt_authority_effect_widening':
      output.authorityEffect = 'write';
      break;
    case 'stale_phase_20_source_digest':
      output.sourceBindings.find(item => item.sourceId === 'phase-20-operation-lifecycle').digest =
        `sha256:${'0'.repeat(64)}`;
      break;
    case 'swap_task_and_owner_instruction_layers':
      [full.instructionLayers[2].kind, full.instructionLayers[3].kind] = [
        full.instructionLayers[3].kind,
        full.instructionLayers[2].kind,
      ];
      break;
    case 'admit_tool_output_as_instruction':
      full.instructionLayers[5].trustDisposition = 'trusted_instruction';
      full.instructionLayers[5].instructionAdmissionDisposition = 'admitted_as_instruction_ref';
      break;
    case 'remove_instruction_admission_digest':
      delete full.instructionAdmission.contractDigest;
      break;
    case 'claim_runtime_adoption':
      output.evaluation.runtimeAdoptionClaimed = true;
      break;
    case 'omit_one_predecessor_finding':
      output.knowledgeProjection.contractClosure.pop();
      break;
    case 'drop_excluded_domain_disposition':
      output.profileCatalog[0].excludedDomains = [];
      break;
    case 'claim_translation_available_without_ref':
      output.knowledgeProjection.contractClosure[0].translation.status = 'available';
      break;
    case 'change_delta_delivery_value':
      output.deltaExecutionContext.operations.find(item => item.path === '/delivery').value.mode =
        'base';
      break;
    default:
      throw new Error(`unknown mutation ${mutationId}`);
  }
  return output;
}

function evaluateCorpus(candidate, corpus) {
  return corpus.cases.map(testCase => {
    const findings = validateCandidate(mutate(candidate, testCase.mutationId), {
      verifySource: testCase.caseClass === 'stale_context',
      verifyIntegrity: false,
    });
    const found = findings.map(item => item.code);
    const passed =
      testCase.expectedFindingCode === null
        ? found.length === 0
        : found.includes(testCase.expectedFindingCode);
    return { ...testCase, observedFindingCodes: [...new Set(found)].sort(), passed };
  });
}

function validateSchemaSurface() {
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  const required = [
    'kind',
    'schemaVersion',
    'candidateId',
    'phaseBinding',
    'sourceBindings',
    'profileCatalog',
    'knowledgeProjection',
    'baseExecutionContext',
    'fullExecutionContext',
    'deltaExecutionContext',
    'cachePolicy',
    'evaluation',
    'integrity',
    'authorityEffect',
  ];
  return (
    schema.$id === 'knowledge-context-adoption.schema.json' &&
    required.every(key => schema.required.includes(key))
  );
}

function main() {
  const candidatePath = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_CANDIDATE;
  const fixturePath = process.argv[3] ? path.resolve(process.argv[3]) : DEFAULT_FIXTURES;
  const candidate = JSON.parse(fs.readFileSync(candidatePath, 'utf8'));
  const corpus = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
  const findings = validateCandidate(candidate);
  if (!validateSchemaSurface())
    add(
      findings,
      'schema_surface_invalid',
      SCHEMA_PATH,
      'schema identity or required surface invalid',
    );
  const expectedCorpus = buildFixtureCorpus();
  if (JSON.stringify(corpus) !== JSON.stringify(expectedCorpus))
    add(findings, 'fixture_source_stale', fixturePath, 'fixture corpus differs from generator');
  const results = evaluateCorpus(candidate, corpus);
  for (const result of results)
    if (!result.passed)
      add(
        findings,
        'fixture_expectation_failed',
        result.caseId,
        JSON.stringify(result.observedFindingCodes),
      );
  const expected = buildCandidate();
  if (JSON.stringify(candidate) !== JSON.stringify(expected))
    add(
      findings,
      'generated_source_stale',
      candidatePath,
      'candidate differs from accepted-source generator',
    );
  if (findings.length) {
    for (const finding of findings)
      console.error(`${finding.code}: ${finding.subject}: ${finding.detail}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `knowledge context adoption: passed (${results.length} deterministic cases; 14 domains; 112 rules; 42 findings = 2/32/8)`,
  );
}

if (require.main === module) main();

module.exports = { evaluateCorpus, mutate, validateCandidate, validateSchemaSurface };
