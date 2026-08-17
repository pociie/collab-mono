#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE, 'schemas/review-investigation-resolution.schema.json'),
    'utf8',
  ),
);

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

function issue(id, reason, pointer = '$') {
  return { severity: 'issue', id, pointer, reason };
}

class ReviewInvestigationResolutionPolicy {
  constructor(schema = SCHEMA) {
    const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
    this.validateSchema = ajv.compile(schema);
  }

  schemaFindings(record) {
    if (this.validateSchema(record)) return [];
    return (this.validateSchema.errors || []).map(error => {
      const pointer = error.instancePath ? `$${error.instancePath.replaceAll('/', '.')}` : '$';
      let id = 'schema';
      if (error.keyword === 'minItems' && error.instancePath.endsWith('/solutionOptions')) {
        id = 'solution_alternatives_missing';
      } else if (
        ['const', 'enum'].includes(error.keyword) &&
        error.instancePath.endsWith('/correction/nextAction')
      ) {
        id = 'status_next_action_mismatch';
      }
      return issue(id, error.message || 'schema validation failed', pointer);
    });
  }

  roleFindings(record) {
    const findings = [];
    const roles = record.roles || {};
    const reviewerConflicts = [
      'candidateOwnerRef',
      'solutionDecisionOwnerRef',
      'correctionOwnerRef',
      'revalidatorOwnerRef',
      'acceptanceOwnerRef',
      'integrationOwnerRef',
    ];

    for (const field of reviewerConflicts) {
      if (roles.reviewerOwnerRef && roles.reviewerOwnerRef === roles[field]) {
        findings.push(
          issue(
            'reviewer_role_conflict',
            `reviewerOwnerRef must be distinct from ${field}`,
            `$.roles.${field}`,
          ),
        );
      }
    }

    if (
      roles.candidateOwnerRef &&
      roles.correctionOwnerRef &&
      roles.candidateOwnerRef !== roles.correctionOwnerRef
    ) {
      findings.push(
        issue(
          'candidate_correction_owner_mismatch',
          'the exact candidate owner must own any corrected immutable revision',
          '$.roles.correctionOwnerRef',
        ),
      );
    }

    const protectedGroups = [
      ['writer', 'candidateOwnerRef', roles.candidateOwnerRef],
      ['solution_decision', 'solutionDecisionOwnerRef', roles.solutionDecisionOwnerRef],
      ['revalidation', 'revalidatorOwnerRef', roles.revalidatorOwnerRef],
      ['acceptance', 'acceptanceOwnerRef', roles.acceptanceOwnerRef],
      ['integration', 'integrationOwnerRef', roles.integrationOwnerRef],
    ];
    for (let left = 0; left < protectedGroups.length; left += 1) {
      for (let right = left + 1; right < protectedGroups.length; right += 1) {
        const [leftGroup, , leftRef] = protectedGroups[left];
        const [rightGroup, rightField, rightRef] = protectedGroups[right];
        if (leftRef && rightRef && leftRef === rightRef) {
          findings.push(
            issue(
              'protected_role_conflict',
              `${leftGroup} and ${rightGroup} owners must be distinct`,
              `$.roles.${rightField}`,
            ),
          );
        }
      }
    }

    for (const field of ['candidateOwnerRef', 'correctionOwnerRef']) {
      if (roles.revalidatorOwnerRef && roles.revalidatorOwnerRef === roles[field]) {
        findings.push(
          issue(
            'revalidator_writer_conflict',
            `revalidatorOwnerRef must be distinct from ${field}`,
            '$.roles.revalidatorOwnerRef',
          ),
        );
      }
    }

    const independentFrom = new Set(record.revalidation?.independentFromRefs || []);
    for (const requiredRef of [
      roles.reviewerOwnerRef,
      roles.candidateOwnerRef,
      roles.acceptanceOwnerRef,
    ]) {
      if (requiredRef && !independentFrom.has(requiredRef)) {
        findings.push(
          issue(
            'revalidation_independence_missing',
            `revalidation must declare independence from ${requiredRef}`,
            '$.revalidation.independentFromRefs',
          ),
        );
      }
    }

    return findings;
  }

  lifecycleFindings(record) {
    const findings = [];
    const lifecycle = record.reviewLifecycle || {};

    if (
      lifecycle.runtimeCompletionState === 'worker_done_received' &&
      !lifecycle.completionReceiptRef
    ) {
      findings.push(
        issue(
          'worker_done_receipt_missing',
          'worker_done_received requires an exact completion receipt reference',
          '$.reviewLifecycle.completionReceiptRef',
        ),
      );
    }

    if (
      lifecycle.runtimeCompletionState === 'stopped_without_worker_done' &&
      lifecycle.completionReceiptRef
    ) {
      findings.push(
        issue(
          'stopped_review_claims_completion_receipt',
          'a stopped review without worker_done cannot claim a completion receipt',
          '$.reviewLifecycle.completionReceiptRef',
        ),
      );
    }

    if (
      lifecycle.runtimeCompletionState === 'stopped_without_worker_done' &&
      (!Array.isArray(lifecycle.lifecycleLimitationRefs) ||
        lifecycle.lifecycleLimitationRefs.length === 0)
    ) {
      findings.push(
        issue(
          'stopped_review_limitation_missing',
          'a stopped review must preserve its lifecycle limitation',
          '$.reviewLifecycle.lifecycleLimitationRefs',
        ),
      );
    }

    if (
      lifecycle.resourceSettlementState === 'settled' &&
      (!Array.isArray(lifecycle.settlementEvidenceRefs) ||
        lifecycle.settlementEvidenceRefs.length === 0)
    ) {
      findings.push(
        issue(
          'settlement_evidence_missing',
          'settled resources require separate settlement evidence',
          '$.reviewLifecycle.settlementEvidenceRefs',
        ),
      );
    }

    if (lifecycle.resourceSettlementState === 'justified_retention') {
      const missingControls = [
        'retentionOwnerRef',
        'retentionReasonRef',
        'retentionWakeConditionRef',
      ].filter(field => !lifecycle[field]);
      if (missingControls.length > 0) {
        findings.push(
          issue(
            'justified_retention_control_missing',
            `justified retention requires ${missingControls.join(', ')}`,
            '$.reviewLifecycle',
          ),
        );
      }
      if (
        !Array.isArray(lifecycle.settlementEvidenceRefs) ||
        lifecycle.settlementEvidenceRefs.length === 0
      ) {
        findings.push(
          issue(
            'justified_retention_evidence_missing',
            'justified retention requires separate disposition evidence',
            '$.reviewLifecycle.settlementEvidenceRefs',
          ),
        );
      }
    }

    return findings;
  }

  findingFindings(record) {
    const findings = [];
    const correctionOwnerRef = record.roles?.correctionOwnerRef;

    for (const [index, finding] of (record.findings || []).entries()) {
      const pointer = `$.findings.${index}`;
      const options = Array.isArray(finding.solutionOptions) ? finding.solutionOptions : [];
      const optionIds = options.map(option => option.id);
      if (finding.dispositionRequest !== 'no_action' && options.length < 2) {
        findings.push(
          issue(
            'solution_alternatives_missing',
            'an actionable finding requires at least two feasible solution options',
            `${pointer}.solutionOptions`,
          ),
        );
      }
      if (!optionIds.includes(finding.recommendedOptionId)) {
        findings.push(
          issue(
            'recommended_solution_unknown',
            'recommendedOptionId must identify one declared solution option',
            `${pointer}.recommendedOptionId`,
          ),
        );
      }
      if (new Set(optionIds).size !== optionIds.length) {
        findings.push(
          issue(
            'duplicate_solution_option_id',
            'solution option ids must be unique within one finding',
            `${pointer}.solutionOptions`,
          ),
        );
      }

      const recommended = options.find(option => option.id === finding.recommendedOptionId);
      if (recommended && recommended.ownerRef !== correctionOwnerRef) {
        findings.push(
          issue(
            'recommended_solution_owner_mismatch',
            'the recommended correction must return to the exact candidate correction owner',
            `${pointer}.recommendedOptionId`,
          ),
        );
      }

      if (
        finding.rootCause?.confidence === 'unknown' &&
        (!Array.isArray(finding.rootCause.unknownRefs) ||
          finding.rootCause.unknownRefs.length === 0)
      ) {
        findings.push(
          issue(
            'unknown_root_cause_without_unknowns',
            'unknown root-cause confidence must identify the unresolved evidence',
            `${pointer}.rootCause.unknownRefs`,
          ),
        );
      }
    }

    return findings;
  }

  correctionFindings(record) {
    const findings = [];
    const correction = record.correction || {};
    const candidateFingerprint = record.subject?.candidateIdentity?.fingerprint;
    if (
      correction.currentFingerprint &&
      candidateFingerprint &&
      correction.currentFingerprint !== candidateFingerprint
    ) {
      findings.push(
        issue(
          'correction_subject_fingerprint_mismatch',
          'correction.currentFingerprint must equal the exact subject candidate fingerprint',
          '$.correction.currentFingerprint',
        ),
      );
    }

    const priorOccurrences = (correction.priorRejectedFingerprints || []).filter(
      fingerprint => fingerprint === correction.currentFingerprint,
    ).length;
    const currentOccurrenceCount = priorOccurrences + 1;

    if (currentOccurrenceCount >= correction.sameFingerprintLimit) {
      if (correction.nextAction !== 'stop_replan_or_hitl') {
        findings.push(
          issue(
            'repeated_fingerprint_must_stop',
            'the repeated rejected fingerprint limit requires stop, replan, or HITL',
            '$.correction.nextAction',
          ),
        );
      }
    }

    const allowedActionsByStatus = {
      review_observation: ['owner_decision_required', 'stop_replan_or_hitl'],
      owner_decision_required: ['owner_decision_required'],
      correction_planned: ['candidate_owner_correction'],
      revalidation_required: ['independent_revalidation'],
      closed: ['close_without_change'],
    };
    const allowedActions = allowedActionsByStatus[record.status] || [];
    if (!allowedActions.includes(correction.nextAction)) {
      findings.push(
        issue(
          'status_next_action_mismatch',
          `${record.status} requires nextAction in ${allowedActions.join(', ')}`,
          '$.correction.nextAction',
        ),
      );
    }

    if (record.status === 'correction_planned' && !correction.ownerDecisionRef) {
      findings.push(
        issue(
          'correction_owner_decision_missing',
          'correction_planned requires an explicit owner decision reference',
          '$.correction.ownerDecisionRef',
        ),
      );
    }

    return findings;
  }

  integrityFindings(record) {
    if (record.integrity?.digest === computedDigest(record)) return [];
    return [
      issue(
        'integrity_digest_mismatch',
        'integrity digest does not match canonical record content',
        '$.integrity.digest',
      ),
    ];
  }

  check(record) {
    const schemaFindings = this.schemaFindings(record);
    if (schemaFindings.length > 0) return schemaFindings;
    return [
      ...this.roleFindings(record),
      ...this.lifecycleFindings(record),
      ...this.findingFindings(record),
      ...this.correctionFindings(record),
      ...this.integrityFindings(record),
    ];
  }
}

function checkResolution(record) {
  return new ReviewInvestigationResolutionPolicy().check(record);
}

function main(argv = process.argv.slice(2)) {
  const pretty = argv.includes('--pretty');
  const files = argv.filter(argument => argument !== '--pretty');
  if (files.length !== 1) {
    process.stderr.write(
      'usage: check_review_investigation_resolution.cjs [--pretty] <record.json>\n',
    );
    return 2;
  }

  let record;
  try {
    record = JSON.parse(fs.readFileSync(path.resolve(files[0]), 'utf8'));
  } catch (error) {
    process.stderr.write(`unable to read review resolution record: ${error.message}\n`);
    return 2;
  }

  const findings = checkResolution(record);
  const result = {
    kind: 'review-investigation-resolution-check/v1',
    valid: findings.length === 0,
    authorityEffect: 'none',
    findings,
  };
  process.stdout.write(`${JSON.stringify(result, null, pretty ? 2 : 0)}\n`);
  return findings.length === 0 ? 0 : 1;
}

if (require.main === module) process.exitCode = main();

module.exports = {
  ReviewInvestigationResolutionPolicy,
  canonicalize,
  checkResolution,
  computedDigest,
  main,
};
