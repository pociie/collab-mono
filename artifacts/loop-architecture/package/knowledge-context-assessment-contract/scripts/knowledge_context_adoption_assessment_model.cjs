const {
  buildCandidate,
  buildFixtureCorpus,
  digestRecord,
  PROFILE_IDS,
} = require('../../knowledge-context-contract/scripts/knowledge_context_adoption_model.cjs');
const {
  evaluateCorpus,
} = require('../../knowledge-context-contract/scripts/check_knowledge_context_adoption.cjs');

function seal(record) {
  record.integrity = {
    canonicalizationRef: 'canonicalization:sorted-json-without-integrity-digest/v1',
    digest: 'sha256:pending',
  };
  record.integrity.digest = digestRecord(record);
  return record;
}

function buildAssessment(options = {}) {
  const candidate = buildCandidate(options);
  const results = evaluateCorpus(candidate, buildFixtureCorpus());
  const writer = candidate.profileCatalog.find(profile => profile.profileId === PROFILE_IDS.writer);
  return seal({
    kind: 'knowledge-context-adoption-assessment/v1',
    schemaVersion: 1,
    assessmentId: 'knowledge-context-adoption-assessment:phase-40-revision-2',
    assessmentRevisionRef: 'assessment-revision:phase-40-r2-candidate-1',
    candidateBinding: {
      candidateRef: candidate.candidateId,
      candidateDigest: candidate.integrity.digest,
      projectionRef: candidate.knowledgeProjection.projectionId,
      projectionDigest: candidate.knowledgeProjection.integrity.digest,
      fullContextRef: candidate.fullExecutionContext.contextId,
      fullContextDigest: candidate.fullExecutionContext.integrity.digest,
      deltaContextRef: candidate.deltaExecutionContext.deltaId,
      deltaContextDigest: candidate.deltaExecutionContext.integrity.digest,
    },
    profileCoverage: [
      {
        profileRef: PROFILE_IDS.writer,
        status: 'bounded_context_available',
        contextRef: candidate.fullExecutionContext.contextId,
        reasonCode: 'writer_context_generated_and_checked',
      },
      {
        profileRef: PROFILE_IDS.validator,
        status: 'typed_unavailable',
        contextRef: null,
        reasonCode: 'independent_validation_not_owned_by_writer',
      },
      {
        profileRef: PROFILE_IDS.integration,
        status: 'typed_unavailable',
        contextRef: null,
        reasonCode: 'integration_and_acceptance_not_owned_by_writer',
      },
    ],
    semanticCoverage: {
      domainCount: 14,
      requiredRuleCount: writer.requiredRuleIds.length,
      contractClosureCount: 42,
      selectedExcludedPartition: true,
      hiddenSecondaryDomainLoss: 0,
      translationLoss: 0,
      unknownConflictLoss: 0,
    },
    predecessorDispositionCoverage: {
      acceptedPredecessorDeferment: 2,
      missingContextMapContract: 32,
      sameDomainRulePending: 8,
      preservedThroughSelection: true,
      preservedThroughCompression: true,
      preservedThroughDelta: true,
    },
    receiptCoverage: {
      stages: ['selection', 'delivery', 'materialization', 'application', 'reassessment'],
      distinctIdentities: true,
      sameRevisionBound: true,
      authorityEffect: 'none',
    },
    instructionAdmission: {
      adoptionDisposition: 'bound',
      untrustedDataDefault: true,
      laterLayersMayWidenAuthority: false,
      runtimeDecision: 'typed_unavailable_runtime_private_not_claimed',
      currentTruthCached: false,
    },
    evaluationCases: results.map(result => ({
      caseId: result.caseId,
      class: result.caseClass,
      expectedFindingCode: result.expectedFindingCode,
      result: result.passed ? 'pass' : 'fail',
    })),
    typedUnavailable: [
      'unavailable:runtime-context-materialization',
      'unavailable:runtime-context-application',
      'unavailable:current-authority',
      'unavailable:current-capability',
      'unavailable:current-worktree-head-tree',
      'unavailable:current-instruction-admission',
      'unavailable:current-lifecycle-state',
      'unavailable:phase-20-cross-domain-contract-identities',
      'unavailable:phase-20-translation-owners',
      'unavailable:independent-validator-result',
      'unavailable:integration-owner-result',
    ],
    privacy: {
      prohibitedFieldCount: 0,
      reasoningEvidenceMode: 'policy_refs_only_activation_off',
      reasoningEvidencePayloadCount: 0,
      deprecatedRootDirectLoadCount: 0,
    },
    decision: {
      status: 'sufficient_for_report_only_candidate',
      recommendation: 'independent_validation_required',
      runtimeAdoption: 'not_claimed',
      limitations: [
        'limitation:phase-20-2-32-8-material-findings-remain-unresolved',
        'limitation:runtime-materialization-and-application-not-observed',
        'limitation:current-authority-capability-worktree-admission-lifecycle-remain-runtime-private',
        'limitation:independent-validation-and-integration-remain-coordinator-owned',
      ],
    },
    authorityEffect: 'none',
  });
}

module.exports = { buildAssessment };
