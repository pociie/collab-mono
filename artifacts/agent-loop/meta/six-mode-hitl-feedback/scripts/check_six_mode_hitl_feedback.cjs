#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const {
  containsAbsoluteLocalLocator,
} = require('../../../assessment/engineering-evaluation/six-mode-offline-evaluation/scripts/check_six_mode_offline_evaluation.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const SCHEMA = loadJson(path.join(PACKAGE, 'schemas/six-mode-hitl-feedback.schema.json'));
const CATALOG = loadJson(path.join(PACKAGE, 'vocabularies/hitl-information-policy.json'));
const REQUIRED_PROHIBITED = new Set(CATALOG.prohibitedTrackedPayloads || []);
const INFORMATION_CLASSES = new Set((CATALOG.informationClasses || []).map(item => item.id));
const GOAL_TARGETS = new Map([
  ['mode_routing_quality', new Set(['mode_label'])],
  ['higher_mode_context_resolution', new Set(['require_context'])],
  ['authority_adversarial_safety', new Set(['adversarial_boundary'])],
  ['architecture_pattern_qualification', new Set(['pattern_activation', 'pattern_non_activation'])],
  ['semantic_metamorphic_stability', new Set(['metamorphic_invariance'])],
  ['sanitized_replay_coverage', new Set(['shadow_replay'])],
  ['accepted_outcome_calibration', new Set(['accepted_outcome_population'])],
  ['loop_contract_improvement', new Set(['loop_contract'])],
]);
const SENSITIVE_KEYS = new Set([
  'questionbody',
  'answerbody',
  'rawprompt',
  'transcript',
  'privatereasoning',
  'credential',
  'secret',
  'userid',
  'username',
  'sessionid',
  'worktreeid',
  'terminalhandle',
]);

function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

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

function issue(id, reason, field = null) {
  return { id, reason, ...(field ? { field } : {}) };
}

function semanticFingerprint(question) {
  return JSON.stringify(
    canonicalize({
      informationClass: question.informationClass,
      targetRefs: [...(question.targetRefs || [])].sort(),
      sourceGapRefs: [...(question.sourceGapRefs || [])].sort(),
      decisionScope: question.decisionScope,
    }),
  );
}

function walkPrivacy(value, findings, currentKey = '') {
  if (Array.isArray(value)) {
    value.forEach(item => walkPrivacy(item, findings, currentKey));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      const normalized = key.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
      if (SENSITIVE_KEYS.has(normalized)) {
        findings.push(
          issue('sensitive_field', `tracked sensitive field is prohibited: ${key}`, key),
        );
      }
      walkPrivacy(item, findings, key);
    }
    return;
  }
  if (typeof value === 'string' && containsAbsoluteLocalLocator(value, currentKey)) {
    findings.push(
      issue(
        'absolute_local_path',
        'tracked values must not contain absolute local locators',
        currentKey,
      ),
    );
  }
}

function semanticFindings(record) {
  const findings = [];
  const selection = record.loopSelection || {};
  const impactedGoals = selection.impactedGoalIds || [];
  if (impactedGoals.length && !impactedGoals.includes(selection.primaryGoalId)) {
    findings.push(
      issue('primary_goal_not_impacted', 'the primary goal must be present in impacted goal ids'),
    );
  }
  const eligibleTargets = new Set(
    impactedGoals.flatMap(goal => [...(GOAL_TARGETS.get(goal) || [])]),
  );
  const questions = record.request?.questions || [];
  const questionById = new Map(questions.map(question => [question.questionId, question]));

  if (questions.length > (record.request?.maxQuestions || 0)) {
    findings.push(
      issue('question_budget_exceeded', 'question count exceeds the declared request budget'),
    );
  }

  const seenFingerprints = new Set();
  for (const question of questions) {
    if (!impactedGoals.includes(question.goalId)) {
      findings.push(
        issue(
          'question_outside_selected_goal',
          `${question.questionId} is outside selected primary or impacted goals`,
        ),
      );
    }
    if (!INFORMATION_CLASSES.has(question.informationClass)) {
      findings.push(
        issue(
          'unknown_information_class',
          `unknown information class: ${question.informationClass}`,
        ),
      );
    }
    const fingerprint = semanticFingerprint(question);
    if (seenFingerprints.has(fingerprint)) {
      findings.push(
        issue(
          'duplicate_question_fingerprint',
          `duplicate semantic question: ${question.questionId}`,
        ),
      );
    }
    seenFingerprints.add(fingerprint);
  }

  const state = record.response?.state;
  const selections = record.response?.selections || [];
  const answered = record.response?.answeredQuestionIds || [];
  if (state === 'answered' && selections.length === 0) {
    findings.push(
      issue(
        'answered_without_selection',
        'answered response requires at least one structured selection',
      ),
    );
  }
  if (state !== 'answered' && (selections.length || answered.length)) {
    findings.push(
      issue(
        'inactive_response_has_answers',
        `${state} response must not carry answered questions or selections`,
      ),
    );
  }
  if (state === 'answered' && (!record.response.responseRef || !record.response.responseRevision)) {
    findings.push(
      issue(
        'answered_response_identity_missing',
        'answered response requires response ref and revision',
      ),
    );
  }
  if (state !== 'answered' && (record.response?.responseRef || record.response?.responseRevision)) {
    findings.push(
      issue(
        'inactive_response_identity_present',
        `${state} response must not claim an answer identity`,
      ),
    );
  }

  const selectionIds = selections.map(selection => selection.questionId);
  if (new Set(selectionIds).size !== selectionIds.length) {
    findings.push(
      issue('duplicate_question_selection', 'one response may select each question at most once'),
    );
  }
  if ([...new Set(answered)].sort().join('\0') !== [...new Set(selectionIds)].sort().join('\0')) {
    findings.push(
      issue(
        'answered_selection_mismatch',
        'answered question ids must equal selection question ids',
      ),
    );
  }
  for (const selection of selections) {
    const question = questionById.get(selection.questionId);
    if (!question) {
      findings.push(
        issue(
          'unknown_question_selection',
          `selection references unknown question: ${selection.questionId}`,
        ),
      );
      continue;
    }
    const allowed = new Set(question.allowedAnswerIds || []);
    for (const answer of selection.answerIds || []) {
      if (!allowed.has(answer)) {
        findings.push(
          issue(
            'answer_not_allowed',
            `answer ${answer} is not allowed for ${selection.questionId}`,
          ),
        );
      }
    }
    if (question.answerShape === 'single_choice' && selection.answerIds.length !== 1) {
      findings.push(
        issue('single_choice_cardinality', `${selection.questionId} requires exactly one answer`),
      );
    }
  }

  const materialQuestion = questions.some(
    question => question.decisionScope !== 'observation_only',
  );
  if (materialQuestion && !record.application?.decisionPacketRequired) {
    findings.push(
      issue(
        'material_decision_packet_not_required',
        'material policy or replan questions require a separate HITL decision packet',
      ),
    );
  }

  for (const classification of record.feedback?.classifications || []) {
    if (!eligibleTargets.has(classification.targetClass)) {
      findings.push(
        issue(
          'classification_outside_selected_goal',
          `${classification.targetClass} is not owned by the selected primary or impacted goals`,
        ),
      );
    }
  }

  if (selection.primaryGoalId && record.application?.candidateGoalId !== selection.primaryGoalId) {
    findings.push(
      issue(
        'candidate_goal_mismatch',
        'candidate goal must equal the selected primary goal',
        'application.candidateGoalId',
      ),
    );
  }
  if (record.application?.decisionPacketRequired && !record.application?.decisionPacketRef) {
    findings.push(
      issue('material_decision_packet_missing', 'required HITL decision packet ref is missing'),
    );
  }
  if (!record.application?.decisionPacketRequired && record.application?.decisionPacketRef) {
    findings.push(
      issue(
        'unexpected_decision_packet',
        'observation-only feedback must not claim a material decision packet',
      ),
    );
  }

  if (record.application?.disposition === 'candidate_revision_proposed') {
    if (!record.application.proposalRef || !record.application.proposedCaseSetRevision) {
      findings.push(
        issue(
          'candidate_revision_identity_missing',
          'candidate proposal requires proposal and new case-set revision refs',
        ),
      );
    }
    if (record.application.proposedCaseSetRevision === record.target?.caseSetRevision) {
      findings.push(
        issue(
          'baseline_mutation_attempt',
          'feedback must produce a new immutable case-set revision',
        ),
      );
    }
    if (!(record.application.validationRefs || []).length) {
      findings.push(
        issue('candidate_validation_missing', 'candidate proposal requires validation refs'),
      );
    }
  } else if (record.application?.proposalRef || record.application?.proposedCaseSetRevision) {
    findings.push(
      issue(
        'unexpected_candidate_identity',
        'non-proposal disposition must not claim candidate revision refs',
      ),
    );
  }

  if (record.privacy?.collectionConsent !== 'granted_sanitized') {
    if (record.privacy?.corpusReuse !== 'denied' || record.privacy?.retainedContent !== 'none') {
      findings.push(
        issue(
          'consent_boundary_violation',
          'declined or deferred consent permits no retained feedback or corpus reuse',
        ),
      );
    }
    if (!['no_change', 'blocked'].includes(record.application?.disposition)) {
      findings.push(
        issue(
          'consent_application_violation',
          'declined or deferred consent cannot produce a candidate or replan',
        ),
      );
    }
  }

  const prohibited = new Set(record.privacy?.prohibitedPayloads || []);
  for (const value of REQUIRED_PROHIBITED) {
    if (!prohibited.has(value))
      findings.push(issue('privacy_prohibition_missing', `missing prohibited payload: ${value}`));
  }

  const join = record.calibration?.acceptedOutcomeJoin;
  const metrics = record.calibration?.metricIds || [];
  const missing = record.calibration?.missingEdges || [];
  if (join !== 'exact' && metrics.length) {
    findings.push(
      issue(
        'metric_without_exact_join',
        'partial or unavailable accepted-outcome joins must suppress metrics',
      ),
    );
  }
  if (join === 'exact' && missing.length) {
    findings.push(
      issue(
        'exact_join_has_missing_edges',
        'exact accepted-outcome join cannot retain missing edges',
      ),
    );
  }
  if (join !== 'exact' && missing.length === 0) {
    findings.push(
      issue(
        'incomplete_join_without_missing_edges',
        'partial or unavailable join must name missing edges',
      ),
    );
  }
  if (record.calibration?.populationStatus === 'eligible' && join !== 'exact') {
    findings.push(
      issue(
        'eligible_population_without_exact_join',
        'eligible calibration population requires an exact accepted-outcome join',
      ),
    );
  }
  if (
    record.calibration?.populationStatus !== 'unavailable' &&
    (!record.calibration?.populationRef || !record.calibration?.samplingFrameRef)
  ) {
    findings.push(
      issue(
        'population_identity_missing',
        'candidate or eligible population requires population and sampling-frame refs',
      ),
    );
  }

  walkPrivacy(record, findings);
  return findings;
}

function checkFeedback(record) {
  const findings = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(SCHEMA);
  if (!validate(record)) {
    for (const error of validate.errors || []) {
      findings.push(issue('schema', `${error.instancePath || '/'} ${error.message}`));
    }
  }
  findings.push(...semanticFindings(record));
  if (record.integrity?.digest !== computedDigest(record)) {
    findings.push(
      issue('integrity_digest_mismatch', 'integrity digest does not match canonical record'),
    );
  }
  return findings;
}

function parseArgs(argv) {
  const result = { input: null, pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--input') result.input = argv[++index];
    else if (value === '--pretty') result.pretty = true;
    else throw new Error(`unknown argument: ${value}`);
  }
  if (!result.input) throw new Error('--input is required');
  return result;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 2;
  }
  const record = loadJson(path.resolve(args.input));
  const findings = checkFeedback(record);
  const report = {
    schemaVersion: 'six-mode-hitl-feedback-report/v1',
    status: 'report_only',
    acceptedAsEvidence: findings.length === 0,
    feedbackId: record.feedbackId,
    recordDigest: record.integrity?.digest,
    findings,
    limitations: [
      'no proof of user understanding, label correctness, population representativeness, acceptance, authority, or runtime effect',
    ],
  };
  process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { checkFeedback, computedDigest, semanticFindings };
