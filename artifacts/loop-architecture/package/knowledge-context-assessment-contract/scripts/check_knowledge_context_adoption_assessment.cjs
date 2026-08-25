#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  buildCandidate,
  digestRecord,
  EVALUATION_CLASSES,
  PROFILE_IDS,
} = require('../../knowledge-context-contract/scripts/knowledge_context_adoption_model.cjs');
const { buildAssessment } = require('./knowledge_context_adoption_assessment_model.cjs');
const {
  validateJsonSchema,
} = require('../../knowledge-context-contract/scripts/schema_validate.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const DEFAULT_PATH = path.join(
  PACKAGE_ROOT,
  'examples/knowledge-context-adoption-assessment.phase-40.candidate.json',
);
const SCHEMA_PATH = path.join(
  PACKAGE_ROOT,
  'schemas/knowledge-context-adoption-assessment.schema.json',
);

function check(assessment) {
  const findings = [];
  const candidate = buildCandidate();
  const add = (code, detail) => findings.push({ code, detail });
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  for (const error of validateJsonSchema(assessment, schema)) add('schema', error);
  if (
    assessment.kind !== 'knowledge-context-adoption-assessment/v1' ||
    assessment.schemaVersion !== 1
  )
    add('schema_identity_invalid', 'kind or schema version');
  const binding = assessment.candidateBinding || {};
  const exactBindings = {
    candidateRef: candidate.candidateId,
    candidateDigest: candidate.integrity.digest,
    projectionRef: candidate.knowledgeProjection.projectionId,
    projectionDigest: candidate.knowledgeProjection.integrity.digest,
    fullContextRef: candidate.fullExecutionContext.contextId,
    fullContextDigest: candidate.fullExecutionContext.integrity.digest,
    deltaContextRef: candidate.deltaExecutionContext.deltaId,
    deltaContextDigest: candidate.deltaExecutionContext.integrity.digest,
  };
  for (const [key, value] of Object.entries(exactBindings))
    if (binding[key] !== value) add('candidate_binding_stale', key);
  const profiles = assessment.profileCoverage || [];
  if (
    profiles.length !== 3 ||
    ![PROFILE_IDS.writer, PROFILE_IDS.validator, PROFILE_IDS.integration].every(id =>
      profiles.some(item => item.profileRef === id),
    )
  )
    add('profile_coverage_invalid', 'three exact profiles required');
  if (
    profiles.find(item => item.profileRef === PROFILE_IDS.writer)?.status !==
    'bounded_context_available'
  )
    add('profile_coverage_invalid', 'writer context missing');
  for (const id of [PROFILE_IDS.validator, PROFILE_IDS.integration])
    if (profiles.find(item => item.profileRef === id)?.status !== 'typed_unavailable')
      add('profile_coverage_invalid', `${id} must remain typed unavailable`);
  const semantic = assessment.semanticCoverage || {};
  if (
    semantic.domainCount !== 14 ||
    semantic.requiredRuleCount !== candidate.profileCatalog[0].requiredRuleIds.length ||
    semantic.contractClosureCount !== 42 ||
    semantic.selectedExcludedPartition !== true ||
    semantic.hiddenSecondaryDomainLoss !== 0 ||
    semantic.translationLoss !== 0 ||
    semantic.unknownConflictLoss !== 0
  )
    add('semantic_coverage_invalid', 'domain/rule/closure/loss metrics');
  const dispositions = assessment.predecessorDispositionCoverage || {};
  if (
    dispositions.acceptedPredecessorDeferment !== 2 ||
    dispositions.missingContextMapContract !== 32 ||
    dispositions.sameDomainRulePending !== 8 ||
    !dispositions.preservedThroughSelection ||
    !dispositions.preservedThroughCompression ||
    !dispositions.preservedThroughDelta
  )
    add('predecessor_coverage_invalid', '2/32/8 preservation');
  const receipts = assessment.receiptCoverage || {};
  if (
    new Set(receipts.stages || []).size !== 5 ||
    receipts.distinctIdentities !== true ||
    receipts.sameRevisionBound !== true ||
    receipts.authorityEffect !== 'none'
  )
    add('receipt_coverage_invalid', 'five distinct revision-bound receipts');
  const admission = assessment.instructionAdmission || {};
  if (
    admission.adoptionDisposition !== 'bound' ||
    admission.untrustedDataDefault !== true ||
    admission.laterLayersMayWidenAuthority !== false ||
    admission.runtimeDecision !== 'typed_unavailable_runtime_private_not_claimed' ||
    admission.currentTruthCached !== false
  )
    add('instruction_admission_invalid', 'admission or trust defaults');
  const cases = assessment.evaluationCases || [];
  if (
    cases.length !== 12 ||
    !EVALUATION_CLASSES.every(className =>
      cases.some(item => item.class === className && item.result === 'pass'),
    )
  )
    add('evaluation_coverage_invalid', '12 classes must pass');
  if ((assessment.typedUnavailable || []).length < 7)
    add('typed_unavailable_loss', 'runtime-private and owner-unavailable results required');
  if (
    assessment.privacy?.prohibitedFieldCount !== 0 ||
    assessment.privacy?.reasoningEvidencePayloadCount !== 0 ||
    assessment.privacy?.deprecatedRootDirectLoadCount !== 0 ||
    assessment.privacy?.reasoningEvidenceMode !== 'policy_refs_only_activation_off'
  )
    add('privacy_invalid', 'privacy or reasoning retention');
  if (
    assessment.decision?.status !== 'sufficient_for_report_only_candidate' ||
    assessment.decision?.recommendation !== 'independent_validation_required' ||
    assessment.decision?.runtimeAdoption !== 'not_claimed'
  )
    add('decision_invalid', 'report-only boundary');
  if (assessment.authorityEffect !== 'none') add('authority_widening', 'top-level');
  if (assessment.integrity?.digest !== digestRecord(assessment))
    add('integrity_digest_mismatch', 'assessment');
  if (JSON.stringify(assessment) !== JSON.stringify(buildAssessment()))
    add('generated_source_stale', 'assessment differs from model');
  if (
    schema.$id !== 'knowledge-context-adoption-assessment.schema.json' ||
    !schema.required.includes('typedUnavailable')
  )
    add('schema_surface_invalid', 'schema identity or required surface');
  return findings;
}

function main() {
  const file = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_PATH;
  const findings = check(JSON.parse(fs.readFileSync(file, 'utf8')));
  if (findings.length) {
    for (const finding of findings) console.error(`${finding.code}: ${finding.detail}`);
    process.exitCode = 1;
  } else
    console.log(
      'knowledge context adoption assessment: passed (report-only; runtime adoption not claimed)',
    );
}

if (require.main === module) main();
module.exports = { check };
