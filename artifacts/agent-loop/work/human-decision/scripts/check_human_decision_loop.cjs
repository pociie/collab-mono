#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/human-decision-loop.schema.json'), 'utf8'),
);
const UNDERSTANDING_PROFILE_REF =
  'artifacts/agent-loop/work/human-decision/profiles/human-decision-user-understanding.profile.json';
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const UNDERSTANDING_PROFILE_DIGEST = `sha256:${crypto
  .createHash('sha256')
  .update(fs.readFileSync(path.join(REPOSITORY_ROOT, UNDERSTANDING_PROFILE_REF)))
  .digest('hex')}`;

const RESULTS = {
  review: new Set(['reviewed', 'changes_requested', 'unable_to_review']),
  approval: new Set(['approved', 'denied', 'narrowed']),
  acceptance: new Set(['accepted', 'rejected', 'accepted_with_limitations']),
  acknowledgement: new Set(['acknowledged', 'not_understood', 'declined']),
  consent: new Set(['consented', 'declined', 'withdrawn', 'narrowed']),
  selection: new Set(['selected', 'deferred', 'insufficient_information']),
  exception: new Set(['granted', 'denied', 'narrowed', 'expired']),
};
const AFFIRMATIVE = new Set([
  'approved',
  'accepted',
  'accepted_with_limitations',
  'consented',
  'selected',
  'granted',
  'narrowed',
]);
const SENSITIVE_KEYS = new Set([
  'prompt',
  'promptbody',
  'messages',
  'transcript',
  'rawresponse',
  'privatereasoning',
  'chainofthought',
  'credential',
  'secret',
  'runtimehandle',
  'terminalhandle',
  'replayableauthority',
]);
const SENSITIVE_REFERENCE_MARKERS = [
  'credential',
  'password',
  'passwd',
  'apikey',
  'clientsecret',
  'accesstoken',
  'privatekey',
  'rawresponse',
  'transcript',
  'privatereasoning',
  'chainofthought',
  'runtimehandle',
  'terminalhandle',
  'replayableauthority',
];

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function inspectSensitive(value, at = '$', findings = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => inspectSensitive(item, `${at}[${index}]`, findings));
    return findings;
  }
  if (!value || typeof value !== 'object') {
    if (typeof value === 'string' && /^(?:\/Users\/|\/home\/|[A-Za-z]:\\)/.test(value)) {
      findings.push(issue('HITL-PRIVACY-002', 'absolute local locator is forbidden', at));
    }
    return findings;
  }
  for (const [key, child] of Object.entries(value)) {
    const normalized = key.toLowerCase().replace(/[^a-z]/g, '');
    if (SENSITIVE_KEYS.has(normalized)) {
      findings.push(
        issue('HITL-PRIVACY-001', `sensitive field is forbidden: ${key}`, `${at}.${key}`),
      );
    }
    inspectSensitive(child, `${at}.${key}`, findings);
  }
  return findings;
}

function decodedReferenceVariants(value) {
  const variants = new Set([value]);
  let percentDecoded = value;
  for (let index = 0; index < 2; index += 1) {
    try {
      const decoded = decodeURIComponent(percentDecoded);
      if (decoded === percentDecoded) break;
      variants.add(decoded);
      percentDecoded = decoded;
    } catch {
      break;
    }
  }

  for (const variant of [...variants]) {
    for (const token of variant.split(/[^A-Za-z0-9+/=_-]+/)) {
      const candidate = token.replace(/-/g, '+').replace(/_/g, '/');
      if (candidate.length < 8 || !/^[A-Za-z0-9+/]+={0,2}$/.test(candidate)) continue;
      try {
        const padded = candidate.padEnd(Math.ceil(candidate.length / 4) * 4, '=');
        const decoded = Buffer.from(padded, 'base64').toString('utf8');
        if (/^[\x20-\x7E]+$/.test(decoded)) variants.add(decoded);
      } catch {
        // Invalid encodings are left to the reference schema.
      }
    }
  }
  return [...variants];
}

function containsSensitiveReferenceMeaning(value) {
  return decodedReferenceVariants(value).some(variant => {
    const normalized = variant.toLowerCase().replace(/[^a-z0-9]/g, '');
    return SENSITIVE_REFERENCE_MARKERS.some(marker => normalized.includes(marker));
  });
}

function validateSemanticHandoff(handoff, label, findings) {
  const acknowledged = handoff.receiverAlignment.status === 'acknowledged';
  if (acknowledged && handoff.acknowledgedContextDigest !== handoff.resolution.digest) {
    findings.push(
      issue(
        'HITL-SEMANTIC-001',
        `${label} acknowledgement does not bind the exact resolved context digest`,
      ),
    );
  }
  if (!acknowledged && handoff.acknowledgedContextDigest !== null) {
    findings.push(
      issue(
        'HITL-SEMANTIC-002',
        `${label} may not retain an acknowledged digest before acknowledgement`,
      ),
    );
  }
}

function assessmentMap(assessments, label, findings) {
  const byCheckpoint = new Map();
  for (const assessment of assessments) {
    if (byCheckpoint.has(assessment.checkpointId)) {
      findings.push(
        issue('HITL-UNDERSTANDING-001', `${label} repeats checkpoint ${assessment.checkpointId}`),
      );
    }
    byCheckpoint.set(assessment.checkpointId, assessment);
    const hasBlockingEvidence =
      assessment.mandatoryFailureRefs.length > 0 ||
      assessment.requiredUnknownRefs.length > 0 ||
      assessment.materialConflictRefs.length > 0;
    if (assessment.disposition === 'ready' && hasBlockingEvidence) {
      findings.push(
        issue(
          'HITL-UNDERSTANDING-002',
          `${label} ready checkpoint cannot hide failure, unknown, or conflict`,
        ),
      );
    }
    if (assessment.disposition === 'require_context' && !hasBlockingEvidence) {
      findings.push(
        issue(
          'HITL-UNDERSTANDING-003',
          `${label} require_context checkpoint must preserve its unresolved evidence`,
        ),
      );
    }
  }
  return byCheckpoint;
}

function validate(record, options = {}) {
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addFormat('date-time', value => Number.isFinite(Date.parse(value)));
  const schemaValidator = ajv.compile(SCHEMA);
  const schemaValid = schemaValidator(record);
  const findings = [];
  if (!schemaValid) {
    findings.push(
      ...schemaValidator.errors.map(error =>
        issue('HITL-SCHEMA-001', error.message, error.instancePath || '$'),
      ),
    );
    return { valid: false, findings };
  }

  const request = record.request;
  const decision = record.decision;
  const resume = record.resume;
  const start = Date.parse(request.validFrom);
  const end = Date.parse(request.expiresAt);
  const observedAt = options.observedAt ? Date.parse(options.observedAt) : NaN;
  if (!Number.isFinite(observedAt)) {
    findings.push(
      issue('HITL-TIME-003', 'an explicit valid observedAt is required for freshness evaluation'),
    );
  }
  const latest = Date.parse(request.activation.latestSafeDecisionAt);
  if (!(start < end) || latest < start || latest > end) {
    findings.push(
      issue('HITL-TIME-001', 'validity and latest safe decision time are inconsistent'),
    );
  }
  const supportExpiry = Date.parse(request.userSupportDelivery.expiresAt);
  if (
    request.humanAgent.subjectRef !== request.userSupportDelivery.consumerRef ||
    request.humanAgent.consumerBindingId !== request.userSupportDelivery.consumerBindingId
  ) {
    findings.push(
      issue(
        'HITL-USER-SUPPORT-001',
        'human_agent must bind the exact minimized user-support consumer projection',
      ),
    );
  }
  if (
    !Number.isFinite(supportExpiry) ||
    end > supportExpiry ||
    (Number.isFinite(observedAt) && observedAt > supportExpiry)
  ) {
    findings.push(
      issue(
        'HITL-USER-SUPPORT-002',
        'human decision request or observation outlives the user-support delivery binding',
      ),
    );
  }
  const understandingProfile = request.understandingRubric.profile;
  if (
    understandingProfile.ref !== UNDERSTANDING_PROFILE_REF ||
    understandingProfile.digest !== UNDERSTANDING_PROFILE_DIGEST
  ) {
    findings.push(
      issue(
        'HITL-UNDERSTANDING-004',
        'human decision request must bind the current user-understanding rubric profile',
      ),
    );
  }
  validateSemanticHandoff(request.requestSemanticHandoff, 'request', findings);
  const requestAssessments = assessmentMap(
    request.understandingRubric.assessments,
    'request understanding rubric',
    findings,
  );
  const requiredRequestCheckpoints = new Set(['projection_admission', 'pre_consumer_delivery']);
  if (['presented', 'decision_recorded'].includes(request.state)) {
    requiredRequestCheckpoints.add('semantic_acknowledgement');
  }
  for (const checkpoint of requiredRequestCheckpoints) {
    if (!requestAssessments.has(checkpoint)) {
      findings.push(
        issue('HITL-UNDERSTANDING-005', `request state ${request.state} requires ${checkpoint}`),
      );
    }
  }
  const consumers = new Set(record.compatibilityConsumers.map(item => item.consumer));
  if (
    consumers.size !== record.compatibilityConsumers.length ||
    !consumers.has('six_mode_hitl_feedback') ||
    !consumers.has('engineering_gate') ||
    !consumers.has('loop_architecture_hold_resolution')
  ) {
    findings.push(
      issue(
        'HITL-COMPATIBILITY-001',
        'six-mode, engineering-gate, and Loop Architecture hold consumers must preserve their original owners',
      ),
    );
  }
  if (decision) {
    validateSemanticHandoff(decision.responseSemanticHandoff, 'response', findings);
    const responseAssessment = decision.understandingAssessment;
    assessmentMap([responseAssessment], 'response understanding rubric', findings);
    if (responseAssessment.checkpointId !== 'response_and_correction') {
      findings.push(
        issue(
          'HITL-UNDERSTANDING-006',
          'decision receipt requires response_and_correction assessment',
        ),
      );
    }
    if (
      decision.understandingFeedback.supportBindingDigest !==
      request.userSupportDelivery.bindingDigest
    ) {
      findings.push(
        issue(
          'HITL-USER-SUPPORT-003',
          'decision feedback does not bind the exact user-support delivery digest',
        ),
      );
    }
    if (!RESULTS[decision.purpose].has(decision.result) || decision.purpose !== request.purpose) {
      findings.push(
        issue('HITL-PURPOSE-001', 'decision result is incompatible with request purpose'),
      );
    }
    const bindings = [
      ['requestId', request.id],
      ['requestDigest', request.digest],
      ['subjectDigest', request.subject.digest],
      ['rubricDigest', request.rubric.digest],
      ['evidenceBundleDigest', request.evidenceBundle.digest],
      ['authorityEnvelopeDigest', request.authorityEnvelope.digest],
      ['effectDigest', request.effect.digest],
    ];
    for (const [field, expected] of bindings) {
      if (decision[field] !== expected) {
        findings.push(
          issue('HITL-BINDING-001', `${field} does not match the request`, `$.decision.${field}`),
        );
      }
    }
    const decidedAt = Date.parse(decision.decidedAt);
    if (decidedAt < start || decidedAt > end) {
      findings.push(issue('HITL-TIME-002', 'decision is outside the request validity window'));
    }
    if (request.state !== 'decision_recorded') {
      findings.push(
        issue(
          'HITL-STATE-001',
          'a decision cannot be attached to timeout, silence, expiry, or another non-decision state',
        ),
      );
    }
    if (
      ['narrowed', 'accepted_with_limitations'].includes(decision.result) &&
      decision.limitations.length === 0
    ) {
      findings.push(
        issue(
          'HITL-LIMITATION-001',
          'narrowed or limitation-bearing results require explicit limitations',
        ),
      );
    }
    decision.limitations.forEach((limitation, index) => {
      if (containsSensitiveReferenceMeaning(limitation)) {
        findings.push(
          issue(
            'HITL-PRIVACY-003',
            'limitation references must not contain plain or encoded sensitive meaning',
            `$.decision.limitations[${index}]`,
          ),
        );
      }
    });
    if (AFFIRMATIVE.has(decision.result)) {
      if (
        request.requestSemanticHandoff.receiverAlignment.status !== 'acknowledged' ||
        request.requestSemanticHandoff.gateDecision.disposition !== 'pass' ||
        requestAssessments.get('semantic_acknowledgement')?.disposition !== 'ready' ||
        decision.responseSemanticHandoff.receiverAlignment.status !== 'acknowledged' ||
        decision.responseSemanticHandoff.gateDecision.disposition !== 'pass' ||
        decision.understandingFeedback.comprehension !== 'understood' ||
        decision.understandingFeedback.teamContextConflictRefs.length > 0 ||
        responseAssessment.disposition !== 'ready'
      ) {
        findings.push(
          issue(
            'HITL-UNDERSTANDING-007',
            'affirmative result requires exact acknowledged request and response meaning with no user/team context conflict',
          ),
        );
      }
      const receipt = decision.authorityReceipt;
      if (!receipt) {
        findings.push(
          issue(
            'HITL-AUTHORITY-001',
            'affirmative material result requires a separate authority receipt',
          ),
        );
      } else {
        const exactReceiptBindings = [
          ['requestDigest', request.digest],
          ['subjectDigest', request.subject.digest],
          ['authorityEnvelopeDigest', request.authorityEnvelope.digest],
          ['effectDigest', request.effect.digest],
          ['ownerRef', request.humanOwnerRef],
          ['actorRef', decision.actorRef],
        ];
        for (const [field, expected] of exactReceiptBindings) {
          if (receipt[field] !== expected) {
            findings.push(
              issue(
                'HITL-AUTHORITY-002',
                `authority receipt ${field} does not match the decision request`,
                `$.decision.authorityReceipt.${field}`,
              ),
            );
          }
        }
        if (receipt.issuerRef === receipt.actorRef) {
          findings.push(
            issue(
              'HITL-AUTHORITY-003',
              'authority issuer must be distinct from the decision actor',
            ),
          );
        }
        const receiptStart = Date.parse(receipt.validFrom);
        const receiptEnd = Date.parse(receipt.expiresAt);
        if (
          receipt.status !== 'valid' ||
          !(receiptStart < receiptEnd) ||
          decidedAt < receiptStart ||
          decidedAt > receiptEnd ||
          !Number.isFinite(observedAt) ||
          observedAt < receiptStart ||
          observedAt > receiptEnd ||
          observedAt > end
        ) {
          findings.push(
            issue(
              'HITL-AUTHORITY-004',
              'affirmative authority receipt must be valid at decision and observation time',
            ),
          );
        }
      }
      if (request.profile === 'automation_prohibited') {
        findings.push(
          issue(
            'HITL-PROFILE-001',
            'automation_prohibited cannot be opened by a human or automated response',
          ),
        );
      }
      const disposition = request.rubricDisposition;
      if (
        !disposition.eligible ||
        disposition.mandatoryFailureRefs.length ||
        disposition.requiredUnknownRefs.length ||
        disposition.materialConflictRefs.length
      ) {
        findings.push(
          issue(
            'HITL-RUBRIC-001',
            'affirmative result cannot compensate for ineligibility, mandatory failure, unknown, or conflict',
          ),
        );
      }
      const usability = request.decisionUsability;
      const requiredUsability = [
        usability.comprehension,
        usability.verification,
        usability.counterevidenceVisibility,
        usability.relianceCalibration,
        usability.workload,
        usability.accessibility,
      ];
      if (
        requiredUsability.some(state => state !== 'pass') ||
        !['pass', 'not_applicable'].includes(usability.independence) ||
        usability.reviewerConflict !== 'none'
      ) {
        findings.push(
          issue(
            'HITL-USABILITY-001',
            'affirmative result requires usable, accessible, calibrated, non-conflicting review evidence',
          ),
        );
      }
    }
    if (resume.decisionRef !== decision.id) {
      findings.push(issue('HITL-RESUME-001', 'resume does not bind the exact decision'));
    }
  } else if (resume.decisionRef !== null || resume.state.includes('re_evaluation')) {
    findings.push(issue('HITL-RESUME-002', 're-evaluation cannot be requested without a decision'));
  }
  if (!decision) {
    const noAnswerResume = {
      hold: 'held',
      cancel: 'cancelled',
      expire: 'invalidated',
      return_unresolved: 'held',
    }[request.noAnswerDisposition];
    if (
      ['declined', 'timed_out', 'cancelled', 'expired'].includes(request.state) &&
      resume.state !== noAnswerResume
    ) {
      findings.push(
        issue(
          'HITL-NO-ANSWER-001',
          'terminal no-answer state must follow the declared no-answer disposition',
        ),
      );
    }
    if (
      ['eligible', 'pending', 'presented', 'deferred'].includes(request.state) &&
      resume.state !== 'held'
    ) {
      findings.push(
        issue('HITL-NO-ANSWER-002', 'nonterminal request without a decision must remain held'),
      );
    }
  }
  if (resume.waitingOperationDigest !== request.waitingOperation.digest) {
    findings.push(
      issue('HITL-RESUME-003', 'resume waiting operation binding differs from request'),
    );
  }
  if (resume.directResumeTarget !== request.directResumeTarget) {
    findings.push(issue('HITL-RESUME-004', 'resume target differs from request'));
  }
  const outcomeJoin = resume.outcomeJoin;
  assessmentMap(
    [outcomeJoin.understandingAssessment],
    'post-outcome understanding rubric',
    findings,
  );
  if (outcomeJoin.understandingAssessment.checkpointId !== 'post_outcome_join') {
    findings.push(issue('HITL-OUTCOME-001', 'outcome join requires post_outcome_join assessment'));
  }
  if (outcomeJoin.supportBindingDigest !== request.userSupportDelivery.bindingDigest) {
    findings.push(
      issue('HITL-OUTCOME-002', 'outcome join does not bind the user-support delivery digest'),
    );
  }
  if (decision && outcomeJoin.decisionRef !== decision.id) {
    findings.push(issue('HITL-OUTCOME-003', 'outcome join does not bind the exact decision'));
  }
  if (!decision && outcomeJoin.decisionRef !== null) {
    findings.push(issue('HITL-OUTCOME-004', 'no-decision outcome join must not retain a decision'));
  }
  if (outcomeJoin.status === 'joined') {
    if (!outcomeJoin.receipt || outcomeJoin.understandingAssessment.disposition !== 'ready') {
      findings.push(
        issue('HITL-OUTCOME-005', 'joined outcome requires a receipt and ready assessment'),
      );
    }
  } else if (outcomeJoin.receipt !== null) {
    findings.push(issue('HITL-OUTCOME-006', 'non-joined outcome may not carry a joined receipt'));
  }
  if (record.status === 'corrected' && (!decision || !decision.correctionOf)) {
    findings.push(
      issue('HITL-CORRECTION-001', 'corrected record requires exact correction lineage'),
    );
  }
  if (
    record.status === 'appealed' &&
    (!decision || !decision.appealRef || resume.state !== 'held')
  ) {
    findings.push(
      issue('HITL-APPEAL-001', 'appealed record requires exact appeal lineage and a held resume'),
    );
  }
  if (record.status === 'revoked' && (!decision || resume.state !== 'invalidated')) {
    findings.push(
      issue('HITL-REVOCATION-001', 'revoked decision history must invalidate successor reuse'),
    );
  }
  if (
    record.status === 'expired' &&
    (decision !== null || request.state !== 'expired' || resume.state !== 'invalidated')
  ) {
    findings.push(
      issue('HITL-EXPIRY-001', 'expired record must be non-decisional and invalidated'),
    );
  }
  if (
    record.status === 'candidate' &&
    decision &&
    (decision.correctionOf !== null || decision.appealRef !== null)
  ) {
    findings.push(
      issue('HITL-LINEAGE-001', 'candidate status cannot carry correction or appeal lineage'),
    );
  }
  findings.push(...inspectSensitive(record));
  return { valid: findings.length === 0, findings };
}

function parseArgs(argv) {
  const args = { pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = argv[++index];
    else if (argv[index] === '--observed-at') args.observedAt = argv[++index];
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument: ${argv[index]}`);
  }
  if (!args.input) throw new Error('--input is required');
  if (!args.observedAt) throw new Error('--observed-at is required');
  return args;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
    const record = JSON.parse(fs.readFileSync(args.input, 'utf8'));
    const result = validate(record, { observedAt: args.observedAt });
    process.stdout.write(`${JSON.stringify(result, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = result.valid ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();

module.exports = { validate };
