#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const REPORT_REF = path.resolve(
  __dirname,
  'request-execution-expression.plan-corpus-shadow.current.json',
);
const ADAPTER_REF = path.resolve(
  __dirname,
  '../scripts/request_execution_expression_shadow_adapter.cjs',
);
const ADAPTER_TEST_REF = path.resolve(
  __dirname,
  '../scripts/test_request_execution_expression_shadow_adapter.cjs',
);
const RUNTIME_CONSUMER_REF = path.resolve(
  __dirname,
  '../../../../../apps/components/core-domain/agent-runtime/domain/runtime-preparation/request-execution-expression-shadow.ts',
);

function sha256(bytes) {
  return `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`;
}

function isFile(ref) {
  try {
    return fs.statSync(ref).isFile();
  } catch {
    return false;
  }
}

function integrityDigest(value) {
  const copy = JSON.parse(JSON.stringify(value));
  delete copy.integrity;
  return sha256(Buffer.from(JSON.stringify(copy)));
}

function reviewAdoption(reportBytes = fs.readFileSync(REPORT_REF)) {
  const report = JSON.parse(reportBytes);
  if (report.kind !== 'request-execution-expression-plan-corpus-shadow-report/v1') {
    throw new Error('unsupported Phase 30 report kind');
  }
  const evaluation = report.expressionEvaluation;
  const privacySignals = Object.values(report.privacy.privacySignals).reduce(
    (total, count) => total + count,
    0,
  );
  const topologyComplete = Object.values(evaluation.topologyCoverage).every(count => count > 0);
  const modeComplete = Object.values(evaluation.modeCoverage).every(count => count > 0);
  const mutationComplete = Object.values(evaluation.mutationCoverage).every(count => count > 0);
  const candidate = {
    kind: 'request-execution-expression-guarded-adoption-review/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsExecutionEvidence: false,
    phase30Binding: {
      reportKind: report.kind,
      reportDigest: sha256(reportBytes),
      sourceSetDigest: report.corpus.sourceSetDigest,
      committedSourceSetDigest: report.corpus.committedSourceSetDigest,
      recommendation: report.recommendation,
    },
    compatibilityEvidence: {
      adapterSourcePresent: isFile(ADAPTER_REF),
      adapterContractTestPresent: isFile(ADAPTER_TEST_REF),
      optionalRuntimeConsumerPresent: isFile(RUNTIME_CONSUMER_REF),
      featureDisableRollbackDeclared: true,
      runtimeActivationReceiptPresent: false,
      effectReceiptPresent: false,
      acceptanceReceiptPresent: false,
      settlementReceiptPresent: false,
    },
    calibratedEvidence: {
      validExpressions: {
        numerator: evaluation.validExpressionCount,
        denominator: evaluation.derivedCaseCount,
      },
      detectedOmissions: {
        numerator: evaluation.omissionDetectedCount,
        denominator: evaluation.derivedCaseCount,
      },
      detectedStaleBindings: {
        numerator: evaluation.staleDigestDetectedCount,
        denominator: evaluation.derivedCaseCount,
      },
      modeCoverageComplete: modeComplete,
      topologyCoverageComplete: topologyComplete,
      mutationCoverageComplete: mutationComplete,
      privacySignalFileMemberships: privacySignals,
      possibleFalseHoldCasesAwaitingIndependentLabels:
        report.structuralCoverage.caseFamilyMemberships.semantic_synonym_false_hold,
    },
    nonCompensatoryGates: {
      exactPartitionAndDigestIntegrity: mutationComplete,
      nativeOwnerAndAuthoritySeparation: report.authorityEffect === 'none',
      privacyAndRuntimeStateSeparation: report.privacy.rawBodiesRetained === false,
      requestCorrectionAndSuccessorInvalidation: 'partially_evidenced',
      consumerCompatibilityAndRollback: 'source_and_contract_test_present',
      recoveryAndTerminalSettlement: 'not_evidenced',
      independentFalseCompleteLabels: 'not_evidenced',
      independentFalseHoldLabels: 'not_evidenced',
      independentArchitectureRuntimePrivacyAcceptance: 'not_accepted',
    },
    candidate: 'continue_report_only_shadow',
    reasons: [
      'the sanitized corpus contains privacy-risk signals even though their values are not retained',
      'possible synonym-driven false holds do not have independent labels',
      'runtime activation, effect, acceptance, and settlement receipts are absent',
      'source presence and passing contract tests do not authorize runtime enforcement',
    ],
    rollback: {
      method: 'disable or omit the optional request-execution-expression shadow input',
      expectedEffect: 'existing runtime preparation behavior remains unchanged',
    },
    invalidationConditions: [
      'phase30_report_or_source_set_digest_changes',
      'adapter_or_runtime_consumer_contract_changes',
      'independent_label_or_owner_acceptance_changes',
      'runtime_effect_or_settlement_evidence_changes',
    ],
  };
  candidate.integrity = { digest: integrityDigest(candidate) };
  return candidate;
}

if (require.main === module) {
  try {
    process.stdout.write(`${JSON.stringify(reviewAdoption(), null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`adoption_review_error:${error.message}\n`);
    process.exitCode = 1;
  }
}

module.exports = { integrityDigest, reviewAdoption };
