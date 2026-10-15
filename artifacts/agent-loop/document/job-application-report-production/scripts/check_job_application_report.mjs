#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import { checkJobApplicationReportProfile } from './check_job_application_report_profile.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');

const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const round2 = value => Math.round((value + Number.EPSILON) * 100) / 100;
const codePointLength = value => Array.from(value).length;
const difference = (left, right) => [...left].filter(item => !right.has(item));

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values) (seen.has(value) ? repeated : seen).add(value);
  return [...repeated];
}

function schemaIssues(schemaFile, value, label) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(load(path.join(owner, 'schemas', schemaFile)));
  if (validate(value)) return [];
  return (validate.errors || []).map(
    error => `${label}:schema:${error.instancePath || '$'}:${error.keyword}`,
  );
}

function addDuplicateIssues(label, values, issues) {
  for (const value of duplicates(values)) issues.push(`${label}:duplicate:${value}`);
}

function addUnknownRefs(label, refs, admitted, issues) {
  for (const ref of refs || []) if (!admitted.has(ref)) issues.push(`${label}:unknown-ref:${ref}`);
}

function collectRequestEvidence(request) {
  const ids = new Set();
  const inferred = new Set();
  const unknown = new Set();
  const add = id => id && ids.add(id);

  for (const source of request.sources || []) add(source.id);
  for (const question of request.questions || []) add(question.id);
  for (const item of request.application_analysis?.company_context || []) {
    add(item.id);
    if (item.certainty === 'inference') inferred.add(item.id);
    if (item.certainty === 'unknown') unknown.add(item.id);
  }
  for (const item of request.application_analysis?.role_domain_concerns || []) {
    add(item.id);
    if (item.certainty === 'inference') inferred.add(item.id);
    if (item.certainty === 'unknown') unknown.add(item.id);
  }
  for (const item of request.application_analysis?.domain_stakes || []) {
    add(item.id);
    if (item.certainty === 'inference') inferred.add(item.id);
    if (item.certainty === 'unknown') unknown.add(item.id);
  }
  for (const item of request.application_analysis?.fit_hypotheses || []) {
    add(item.id);
    if (item.confirmation_required) inferred.add(item.id);
  }
  for (const item of request.application_analysis?.question_writing_implications || []) add(item.id);
  for (const item of request.applicant_evidence?.facts || []) add(item.id);
  for (const item of request.applicant_evidence?.value_statements || []) add(item.id);
  for (const item of request.applicant_evidence?.unknowns || []) {
    add(item.id);
    unknown.add(item.id);
  }
  for (const project of request.project_evidence || []) {
    add(project.id);
    for (const claim of project.claims || []) {
      add(claim.id);
      if (claim.certainty === 'inferred') inferred.add(claim.id);
      if (claim.certainty === 'unknown') unknown.add(claim.id);
    }
  }
  return { ids, inferred, unknown };
}

function checkRequest(request, qualityPolicy, issues) {
  const questionFamilyPolicy = load(
    path.join(owner, 'vocabularies', 'job-application-question-family-policy.json'),
  );
  const questionFamilies = new Map(questionFamilyPolicy.families.map(item => [item.id, item]));
  const rhetoricalMoveIds = new Set(questionFamilyPolicy.moves.map(item => item.id));
  const sourceById = new Map((request.sources || []).map(item => [item.id, item]));
  const sourceIds = new Set((request.sources || []).map(item => item.id));
  const questionIds = new Set((request.questions || []).map(item => item.id));
  const applicantIds = new Set([
    ...(request.applicant_evidence?.facts || []).map(item => item.id),
    ...(request.applicant_evidence?.value_statements || []).map(item => item.id),
    ...(request.applicant_evidence?.unknowns || []).map(item => item.id),
    ...(request.application_analysis?.fit_hypotheses || []).map(item => item.id),
    ...(request.application_analysis?.question_writing_implications || []).flatMap(item => [
      item.id,
      ...(item.applicant_relevance_refs || []),
    ]),
  ]);

  const allDeclaredIds = [
    ...sourceIds,
    ...questionIds,
    ...(request.application_analysis?.company_context || []).map(item => item.id),
    ...(request.application_analysis?.role_domain_concerns || []).map(item => item.id),
    ...(request.application_analysis?.domain_stakes || []).map(item => item.id),
    ...(request.application_analysis?.fit_hypotheses || []).map(item => item.id),
    ...(request.application_analysis?.question_writing_implications || []).map(item => item.id),
    ...(request.applicant_evidence?.facts || []).map(item => item.id),
    ...(request.applicant_evidence?.value_statements || []).map(item => item.id),
    ...(request.applicant_evidence?.unknowns || []).map(item => item.id),
    ...(request.project_evidence || []).flatMap(project => [
      project.id,
      ...(project.claims || []).map(item => item.id),
    ]),
  ];
  addDuplicateIssues('request:id', allDeclaredIds, issues);

  for (const id of request.application?.official_posting_source_ids || []) {
    const source = (request.sources || []).find(item => item.id === id);
    if (!source) issues.push(`request:official-posting:unknown-ref:${id}`);
    else if (source.source_type !== 'official_posting')
      issues.push(`request:official-posting:wrong-source-type:${id}`);
  }

  for (const source of request.sources || []) {
    if (source.source_type === 'applicant_statement' && source.authority !== 'applicant_owned')
      issues.push(`request:source:applicant-authority:${source.id}`);
    if (source.source_type === 'project_repository' && source.authority !== 'project_observation')
      issues.push(`request:source:project-authority:${source.id}`);
  }

  const allowed = new Set(request.source_policy?.allowed_source_ids || []);
  addUnknownRefs('request:source-policy:allowed', allowed, sourceIds, issues);
  addUnknownRefs(
    'request:source-policy:visible',
    request.source_policy?.visible_source_ids,
    allowed,
    issues,
  );

  const sourceBoundItems = [
    ...(request.application_analysis?.company_context || []),
    ...(request.application_analysis?.role_domain_concerns || []),
    ...(request.application_analysis?.domain_stakes || []),
    ...(request.applicant_evidence?.facts || []),
    ...(request.applicant_evidence?.value_statements || []),
    ...(request.project_evidence || []).flatMap(project => project.claims || []),
  ];
  for (const item of sourceBoundItems)
    addUnknownRefs(`request:evidence:${item.id}`, item.evidence_refs || item.source_refs, allowed, issues);

  const applicantItems = [
    ...(request.applicant_evidence?.facts || []),
    ...(request.applicant_evidence?.value_statements || []),
  ];
  const applicantItemById = new Map(applicantItems.map(item => [item.id, item]));
  const projectClaimById = new Map(
    (request.project_evidence || []).flatMap(project =>
      (project.claims || []).map(claim => [claim.id, claim]),
    ),
  );
  const hasApplicantOwnedSource = item =>
    (item.source_refs || []).some(ref => {
      const source = sourceById.get(ref);
      return source?.source_type === 'applicant_statement' && source.authority === 'applicant_owned';
    });
  const hasProjectObservationSource = item =>
    (item.source_refs || []).some(ref => sourceById.get(ref)?.authority === 'project_observation');

  for (const item of applicantItems) {
    if (item.confirmed && !hasApplicantOwnedSource(item))
      issues.push(`request:applicant-evidence:confirmation-source:${item.id}`);
  }
  for (const claim of projectClaimById.values()) {
    if (claim.certainty === 'applicant_confirmed' && !hasApplicantOwnedSource(claim))
      issues.push(`request:project-claim:confirmation-source:${claim.id}`);
    if (claim.certainty === 'observed' && !hasProjectObservationSource(claim))
      issues.push(`request:project-claim:observation-source:${claim.id}`);
  }

  for (const question of request.questions || []) {
    if (question.min_chars > question.max_chars)
      issues.push(`request:question:invalid-range:${question.id}`);
    addUnknownRefs(
      `request:question:confirmation:${question.id}`,
      question.user_confirmation_ids,
      applicantIds,
      issues,
    );
    const voiceItems = question.focus.voice_evidence_ids.map(
      id => applicantItemById.get(id) || projectClaimById.get(id),
    );
    if (
      !voiceItems.some(
        item =>
          (item?.confirmed === true && hasApplicantOwnedSource(item)) ||
          (item?.certainty === 'applicant_confirmed' && hasApplicantOwnedSource(item)),
      )
    ) issues.push(`request:question:applicant-owned-voice-missing:${question.id}`);
    for (const evidenceId of question.focus.voice_evidence_ids) {
      const applicantItem = applicantItemById.get(evidenceId);
      if (applicantItem && applicantItem.confirmed !== true)
        issues.push(`request:question:voice-evidence-unconfirmed:${question.id}:${evidenceId}`);
    }
    const family = questionFamilies.get(question.focus.family_id);
    if (!family) issues.push(`request:question-family:unknown:${question.id}:${question.focus.family_id}`);
    const plannedMoves = new Set(question.focus.rhetorical_move_ids);
    for (const move of plannedMoves)
      if (!rhetoricalMoveIds.has(move)) issues.push(`request:question-move:unknown:${question.id}:${move}`);
    if (family) {
      for (const move of family.requiredMoveIds)
        if (!plannedMoves.has(move)) issues.push(`request:question-move:missing:${question.id}:${move}`);
      if (!family.preferredClosingFunctions.includes(question.focus.closing_function))
        issues.push(`request:question-closing:mismatch:${question.id}:${question.focus.closing_function}`);
    }
  }

  const admittedEvidence = collectRequestEvidence(request).ids;
  for (const item of request.application_analysis?.fit_hypotheses || [])
    addUnknownRefs(
      `request:fit-hypothesis:evidence:${item.id}`,
      item.evidence_refs,
      admittedEvidence,
      issues,
    );
  const implications = request.application_analysis?.question_writing_implications || [];
  addDuplicateIssues(
    'request:question-writing-implication',
    implications.map(item => item.question_id),
    issues,
  );
  for (const questionId of questionIds)
    if (!implications.some(item => item.question_id === questionId))
      issues.push(`request:question-writing-implication:missing:${questionId}`);
  for (const item of implications) {
    if (!questionIds.has(item.question_id))
      issues.push(`request:question-writing-implication:unknown-question:${item.id}`);
    addUnknownRefs(
      `request:question-writing-implication:evidence:${item.id}`,
      item.evidence_refs,
      admittedEvidence,
      issues,
    );
    addUnknownRefs(
      `request:question-writing-implication:applicant:${item.id}`,
      item.applicant_relevance_refs,
      admittedEvidence,
      issues,
    );
  }
  for (const question of request.questions || [])
    addUnknownRefs(
      `request:question:voice-evidence:${question.id}`,
      question.focus.voice_evidence_ids,
      admittedEvidence,
      issues,
    );

  for (const item of request.applicant_evidence?.unknowns || [])
    addUnknownRefs(`request:unknown:question:${item.id}`, item.affected_question_ids, questionIds, issues);
  for (const item of request.applicant_evidence?.facts || [])
    addUnknownRefs(`request:applicant-fact:use:${item.id}`, item.allowed_uses, questionIds, issues);
  for (const item of request.applicant_evidence?.value_statements || [])
    addUnknownRefs(`request:value:use:${item.id}`, item.allowed_uses, questionIds, issues);

  const dimensionIds = (request.quality_profile?.dimensions || []).map(item => item.id);
  addDuplicateIssues('request:quality-dimension', dimensionIds, issues);
  const weightTotal = round2(
    (request.quality_profile?.dimensions || []).reduce((sum, item) => sum + item.weight, 0),
  );
  if (weightTotal !== qualityPolicy.aggregation.requiredWeightTotal)
    issues.push(`request:quality:weight-total:${weightTotal}`);
  if (request.quality_profile?.rating_min >= request.quality_profile?.rating_max)
    issues.push('request:quality:rating-range');
  if (request.quality_profile?.revision_passes > request.stop_budget?.max_revision_passes)
    issues.push('request:quality:revision-exceeds-stop-budget');

  const contentPolicyIds = (request.output_profile?.publication?.content_policies || []).map(
    item => item.id,
  );
  addDuplicateIssues('request:content-policy', contentPolicyIds, issues);
  const contentPolicies = request.output_profile?.publication?.content_policies || [];
  if (request.stop_budget?.max_revision_passes !== request.quality_profile?.revision_passes)
    issues.push('request:revision-budget-profile-drift');
}

function expectedPolicyResult(policy, text) {
  const matches = [];
  for (const value of policy.matcher.values) {
    let found = false;
    if (policy.matcher.type === 'literal_any') found = text.includes(value);
    else {
      try {
        found = new RegExp(value, 'u').test(text);
      } catch {
        return { invalidRegex: value, matches: [], status: 'fail' };
      }
    }
    if (found) matches.push(value);
  }
  const satisfied = policy.expectation === 'absent' ? matches.length === 0 : matches.length > 0;
  return { invalidRegex: null, matches, status: satisfied ? 'pass' : 'fail' };
}

function publicationPasses(request, result, issues) {
  const publication = result.report?.publication_validation;
  if (!publication) return false;

  if (publication.searchable_text.required !== request.output_profile.publication.searchable_text_required)
    issues.push('result:publication:searchable-text-profile-drift');
  if (publication.searchable_text.required && !publication.searchable_text.passed)
    issues.push('result:publication:searchable-text-failed');
  if (publication.raster_assets.policy !== request.output_profile.design.raster_policy)
    issues.push('result:publication:raster-policy-drift');
  const actualRasterCount = (result.report.artifacts || []).filter(
    item => item.role === 'raster_asset',
  ).length;
  if (publication.raster_assets.asset_count !== actualRasterCount)
    issues.push('result:publication:raster-count');
  if (!publication.raster_assets.passed) issues.push('result:publication:raster-failed');
  if (publication.overflow.policy !== request.output_profile.publication.overflow_policy)
    issues.push('result:publication:overflow-policy-drift');
  if (!publication.overflow.passed || publication.overflow.findings.length)
    issues.push('result:publication:overflow-failed');

  const visibleAllowed = new Set(request.source_policy.visible_source_ids);
  const visible = new Set(publication.visible_sources.source_ids);
  const undeclared = difference(visible, visibleAllowed).sort();
  if (JSON.stringify(undeclared) !== JSON.stringify([...publication.visible_sources.undeclared_source_ids].sort()))
    issues.push('result:publication:visible-source-reduction');
  const visiblePolicy = request.output_profile.publication.visible_source_policy;
  if (visiblePolicy === 'no_visible_sources' && visible.size)
    issues.push('result:publication:visible-source-policy');
  if (visiblePolicy === 'allowlisted_only' && undeclared.length)
    issues.push('result:publication:visible-source-policy');
  if (visiblePolicy === 'all_admitted_sources') {
    const admitted = new Set(request.source_policy.allowed_source_ids);
    if (difference(admitted, visible).length || difference(visible, admitted).length)
      issues.push('result:publication:visible-source-policy');
  }
  if (publication.visible_sources.passed !== (undeclared.length === 0 && !issues.includes('result:publication:visible-source-policy')))
    issues.push('result:publication:visible-source-status');

  const configuredPolicies = request.output_profile.publication.content_policies || [];
  const policyResults = publication.content_policy_results || [];
  addDuplicateIssues(
    'result:publication:content-policy-result',
    policyResults.map(item => item.policy_id),
    issues,
  );
  const configuredIds = new Set(configuredPolicies.map(item => item.id));
  const resultIds = new Set(policyResults.map(item => item.policy_id));
  for (const id of difference(configuredIds, resultIds))
    issues.push(`result:publication:missing-content-policy-result:${id}`);
  for (const id of difference(resultIds, configuredIds))
    issues.push(`result:publication:unknown-content-policy-result:${id}`);
  for (const policy of configuredPolicies) {
    const actual = policyResults.find(item => item.policy_id === policy.id);
    if (!actual) continue;
    const expected = expectedPolicyResult(policy, publication.public_text_extract);
    if (expected.invalidRegex)
      issues.push(`request:content-policy:invalid-regex:${policy.id}:${expected.invalidRegex}`);
    if (actual.status !== expected.status)
      issues.push(`result:publication:content-policy-status:${policy.id}`);
    if (JSON.stringify([...actual.matches].sort()) !== JSON.stringify([...expected.matches].sort()))
      issues.push(`result:publication:content-policy-matches:${policy.id}`);
    if (policy.severity === 'mandatory' && expected.status !== 'pass')
      issues.push(`result:publication:mandatory-content-policy:${policy.id}`);
  }

  const privacyPass = publication.privacy.passed && publication.privacy.findings.length === 0;
  if (!privacyPass) issues.push('result:publication:privacy-failed');

  return (
    (!publication.searchable_text.required || publication.searchable_text.passed) &&
    publication.raster_assets.passed &&
    publication.overflow.passed &&
    publication.overflow.findings.length === 0 &&
    publication.visible_sources.passed &&
    undeclared.length === 0 &&
    privacyPass &&
    configuredPolicies.every(policy =>
      policy.severity === 'advisory' || expectedPolicyResult(policy, publication.public_text_extract).status === 'pass',
    )
  );
}

function checkResult(request, result, qualityPolicy, issues) {
  if (result.request_binding.request_id !== request.request_id)
    issues.push('result:request-binding:id');
  if (result.request_binding.revision !== request.revision)
    issues.push('result:request-binding:revision');
  if (result.evaluation.policy_ref !== request.quality_profile.policy_ref)
    issues.push('result:evaluation:policy-ref');
  for (const key of ['rating_min', 'rating_max'])
    if (result.evaluation[key] !== request.quality_profile[key])
      issues.push(`result:evaluation:${key.replace('_', '-')}`);
  if (result.evaluation.threshold !== request.quality_profile.qualification_threshold)
    issues.push('result:evaluation:threshold');
  if (result.evaluation.score_meaning !== request.quality_profile.score_meaning)
    issues.push('result:evaluation:score-meaning');

  const requestDimensions = new Map(
    request.quality_profile.dimensions.map(item => [item.id, item.weight]),
  );
  const resultDimensions = new Map(
    result.evaluation.dimension_weights.map(item => [item.id, item.weight]),
  );
  if (
    JSON.stringify([...requestDimensions].sort()) !== JSON.stringify([...resultDimensions].sort())
  ) issues.push('result:evaluation:dimension-weights');

  if (result.candidates.length !== request.output_profile.candidate_count)
    issues.push(`result:candidate-count:${result.candidates.length}`);
  addDuplicateIssues('result:candidate', result.candidates.map(item => item.id), issues);

  const questionMap = new Map(request.questions.map(item => [item.id, item]));
  const gateIds = new Set(request.quality_profile.mandatory_gate_ids);
  const { ids: admittedEvidence, inferred, unknown } = collectRequestEvidence(request);
  const substantiveApplicantEvidence = new Set([
    ...(request.applicant_evidence?.facts || [])
      .filter(item => item.confirmed === true)
      .map(item => item.id),
    ...(request.applicant_evidence?.value_statements || [])
      .filter(item => item.confirmed === true)
      .map(item => item.id),
    ...(request.project_evidence || []).flatMap(project =>
      (project.claims || [])
        .filter(item => ['observed', 'applicant_confirmed'].includes(item.certainty))
        .map(item => item.id),
    ),
  ]);

  for (const candidate of result.candidates) {
    addDuplicateIssues(
      `result:${candidate.id}:answer`,
      candidate.answers.map(item => item.question_id),
      issues,
    );
    const answerQuestionIds = new Set(candidate.answers.map(item => item.question_id));
    for (const id of difference(new Set(questionMap.keys()), answerQuestionIds))
      issues.push(`result:${candidate.id}:missing-answer:${id}`);
    for (const id of difference(answerQuestionIds, new Set(questionMap.keys())))
      issues.push(`result:${candidate.id}:unknown-question:${id}`);
    for (const answer of candidate.answers) {
      const question = questionMap.get(answer.question_id);
      if (!question) continue;
      const measured = codePointLength(answer.text);
      if (answer.char_count !== measured)
        issues.push(`result:${candidate.id}:${answer.question_id}:char-count:${measured}`);
      if (measured < question.min_chars || measured > question.max_chars)
        issues.push(`result:${candidate.id}:${answer.question_id}:char-range:${measured}`);
      addUnknownRefs(
        `result:${candidate.id}:${answer.question_id}:evidence`,
        answer.evidence_refs,
        admittedEvidence,
        issues,
      );
      if (!(answer.evidence_refs || []).some(ref => substantiveApplicantEvidence.has(ref)))
        issues.push(
          `result:${candidate.id}:${answer.question_id}:substantive-applicant-evidence-missing`,
        );
      addUnknownRefs(
        `result:${candidate.id}:${answer.question_id}:inference`,
        answer.inference_refs,
        inferred,
        issues,
      );
      addUnknownRefs(
        `result:${candidate.id}:${answer.question_id}:unknown`,
        answer.unknown_refs,
        unknown,
        issues,
      );
    }

    addDuplicateIssues(
      `result:${candidate.id}:gate`,
      candidate.mandatory_gates.map(item => item.id),
      issues,
    );
    const actualGateIds = new Set(candidate.mandatory_gates.map(item => item.id));
    for (const id of difference(gateIds, actualGateIds))
      issues.push(`result:${candidate.id}:missing-gate:${id}`);
    for (const id of difference(actualGateIds, gateIds))
      issues.push(`result:${candidate.id}:unknown-gate:${id}`);
    for (const gate of candidate.mandatory_gates)
      addUnknownRefs(`result:${candidate.id}:gate:${gate.id}`, gate.evidence_refs, admittedEvidence, issues);

    addDuplicateIssues(
      `result:${candidate.id}:dimension`,
      candidate.dimensions.map(item => item.id),
      issues,
    );
    const actualDimensionIds = new Set(candidate.dimensions.map(item => item.id));
    for (const id of difference(new Set(requestDimensions.keys()), actualDimensionIds))
      issues.push(`result:${candidate.id}:missing-dimension:${id}`);
    for (const id of difference(actualDimensionIds, new Set(requestDimensions.keys())))
      issues.push(`result:${candidate.id}:unknown-dimension:${id}`);

    let total = 0;
    for (const dimension of candidate.dimensions) {
      const weight = requestDimensions.get(dimension.id);
      if (weight === undefined) continue;
      if (
        dimension.rating < request.quality_profile.rating_min ||
        dimension.rating > request.quality_profile.rating_max
      ) issues.push(`result:${candidate.id}:rating-range:${dimension.id}`);
      const expected = round2(
        weight *
          ((dimension.rating - request.quality_profile.rating_min) /
            (request.quality_profile.rating_max - request.quality_profile.rating_min)),
      );
      if (Math.abs(dimension.weighted_score - expected) > 0.001)
        issues.push(`result:${candidate.id}:weighted-score:${dimension.id}:${expected}`);
      total += expected;
      addUnknownRefs(
        `result:${candidate.id}:dimension:${dimension.id}`,
        dimension.evidence_refs,
        admittedEvidence,
        issues,
      );
    }
    total = round2(total);
    if (Math.abs(candidate.total_score - total) > 0.001)
      issues.push(`result:${candidate.id}:total-score:${total}`);
  }

  if (result.revision.configured_passes !== request.quality_profile.revision_passes)
    issues.push('result:revision:configured-passes');
  if (result.revision.performed_passes !== result.revision.configured_passes)
    issues.push('result:revision:performed-passes');
  const candidateIds = new Set(result.candidates.map(item => item.id));
  if (result.revision.performed_passes === 0 && result.revision.changes.length)
    issues.push('result:revision:changes-without-pass');
  if (result.revision.performed_passes > 0) {
    const changed = new Set(result.revision.changes.map(item => item.candidate_id));
    for (const id of difference(candidateIds, changed))
      issues.push(`result:revision:missing-candidate:${id}`);
  }
  addDuplicateIssues(
    'result:revision:candidate',
    result.revision.changes.map(item => item.candidate_id),
    issues,
  );
  for (const change of result.revision.changes) {
    const candidate = result.candidates.find(item => item.id === change.candidate_id);
    if (!candidate) issues.push(`result:revision:unknown-candidate:${change.candidate_id}`);
    else if (Math.abs(change.after_score - candidate.total_score) > 0.001)
      issues.push(`result:revision:after-score:${change.candidate_id}`);
    if (change.after_score < change.before_score)
      issues.push(`result:revision:score-regression:${change.candidate_id}`);
    for (const id of change.criterion_ids)
      if (!gateIds.has(id) && !requestDimensions.has(id))
        issues.push(`result:revision:unknown-criterion:${change.candidate_id}:${id}`);
  }

  if (result.report.format !== request.output_profile.report_format)
    issues.push('result:report:format');
  addDuplicateIssues('result:report:artifact', result.report.artifacts.map(item => item.id), issues);
  const primaryReports = result.report.artifacts.filter(item => item.role === 'primary_report');
  if (primaryReports.length !== 1)
    issues.push('result:report:primary-artifact-count');
  for (const artifact of primaryReports) {
    if (artifact.media_type !== 'application/pdf' || !artifact.path.endsWith('.pdf'))
      issues.push(`result:report:primary-artifact-not-pdf:${artifact.id}`);
    if (artifact.delivery !== 'final_user_output')
      issues.push(`result:report:primary-artifact-not-final:${artifact.id}`);
  }
  const finalOutputs = result.report.artifacts.filter(item => item.delivery === 'final_user_output');
  if (finalOutputs.length !== 1)
    issues.push(`result:report:final-output-count:${finalOutputs.length}`);
  else if (finalOutputs[0].role !== 'primary_report')
    issues.push(`result:report:final-output-not-primary:${finalOutputs[0].id}`);
  const sectionIds = new Set(result.report.section_ids);
  for (const id of request.output_profile.required_sections)
    if (!sectionIds.has(id)) issues.push(`result:report:missing-section:${id}`);
  for (const section of result.report.analysis_sections)
    addUnknownRefs(`result:report:analysis:${section.id}`, section.evidence_refs, admittedEvidence, issues);

  const retainedUnknowns = new Set(result.retained_unknown_ids);
  addUnknownRefs('result:retained-unknown', retainedUnknowns, unknown, issues);
  const materialRequestIds = new Set(result.report.material_requests.map(item => item.id));
  for (const id of difference(retainedUnknowns, materialRequestIds))
    issues.push(`result:report:missing-material-request:${id}`);
  for (const item of result.report.material_requests)
    addUnknownRefs(`result:report:material-request:${item.id}`, item.question_ids, new Set(questionMap.keys()), issues);

  const interviewPairs = new Set(
    result.report.interview_preparation.map(item => `${item.candidate_id}|${item.question_id}`),
  );
  addDuplicateIssues(
    'result:report:interview-pair',
    result.report.interview_preparation.map(item => `${item.candidate_id}|${item.question_id}`),
    issues,
  );
  for (const candidateId of candidateIds)
    for (const questionId of questionMap.keys())
      if (!interviewPairs.has(`${candidateId}|${questionId}`))
        issues.push(`result:report:missing-interview-preparation:${candidateId}:${questionId}`);

  const publicationPassed = publicationPasses(request, result, issues);
  const expectedQualified = result.candidates
    .filter(candidate =>
      candidate.mandatory_gates.every(item => item.status === 'pass') &&
      candidate.total_score >= request.quality_profile.qualification_threshold &&
      publicationPassed,
    )
    .map(item => item.id)
    .sort();
  const declaredQualified = [...result.qualified_candidate_ids].sort();
  if (JSON.stringify(expectedQualified) !== JSON.stringify(declaredQualified))
    issues.push('result:qualified-candidate-reduction');
  for (const candidate of result.candidates) {
    if (candidate.qualified !== expectedQualified.includes(candidate.id))
      issues.push(`result:${candidate.id}:qualified-status`);
  }

  if (result.authority_effect !== 'none') issues.push('result:authority-effect');
  if (qualityPolicy.scoreMeaning !== result.evaluation.score_meaning)
    issues.push('result:quality-policy:score-meaning');
}

function checkRuntimeArtifacts(result, requestPath, issues) {
  const marker = `${path.sep}.collab${path.sep}artifacts${path.sep}`;
  const markerIndex = path.resolve(requestPath).indexOf(marker);
  if (markerIndex < 0) {
    issues.push('result:runtime-artifact:workspace-root-unresolved');
    return;
  }
  const workspaceRoot = path.resolve(requestPath).slice(0, markerIndex);
  const resolvedArtifacts = new Map();
  for (const artifact of result.report?.artifacts || []) {
    const artifactPath = path.resolve(workspaceRoot, artifact.path);
    resolvedArtifacts.set(artifact.role, artifactPath);
    if (!fs.existsSync(artifactPath)) {
      issues.push(`result:runtime-artifact:missing:${artifact.id}`);
      continue;
    }
    if (fileDigest(artifactPath) !== artifact.digest)
      issues.push(`result:runtime-artifact:digest:${artifact.id}`);
  }

  const primaryPath = resolvedArtifacts.get('primary_report');
  if (primaryPath && fs.existsSync(primaryPath)) {
    const header = fs.readFileSync(primaryPath).subarray(0, 5).toString('ascii');
    if (header !== '%PDF-') issues.push('result:runtime-artifact:primary-pdf-signature');
  }
  const textPath = resolvedArtifacts.get('text_extract');
  if (textPath && fs.existsSync(textPath) && !fs.readFileSync(textPath, 'utf8').trim())
    issues.push('result:runtime-artifact:text-extract-empty');

  const receiptRef = result.report?.publication_validation?.composition?.receipt_ref;
  if (receiptRef) {
    const receiptPath = path.resolve(workspaceRoot, receiptRef);
    if (!fs.existsSync(receiptPath)) issues.push('result:composition-receipt:missing');
    else {
      try {
        const receipt = load(receiptPath);
        if (receipt.status !== 'pass' || (receipt.issues || []).length)
          issues.push('result:composition-receipt:not-pass');
      } catch {
        issues.push('result:composition-receipt:invalid');
      }
    }
  }
}

export function fileDigest(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

export function checkJobApplicationReportRequest({ request, profile = null }) {
  const qualityPolicy = load(
    path.join(owner, 'vocabularies', 'job-application-report-quality-policy.json'),
  );
  const mandatoryProfile =
    profile || load(path.join(owner, 'profiles', 'five-set-pdf-report.profile.json'));
  const issues = schemaIssues(
    'job-application-report-request.schema.json',
    request,
    'request',
  );
  if (issues.length) return issues;
  issues.push(
    ...checkJobApplicationReportProfile({
      profile: mandatoryProfile,
      request,
    }),
  );
  checkRequest(request, qualityPolicy, issues);
  return [...new Set(issues)];
}

export function checkJobApplicationReport({
  request,
  result,
  requestPath = null,
  checkRequestDigest = true,
}) {
  const qualityPolicy = load(path.join(owner, 'vocabularies', 'job-application-report-quality-policy.json'));
  const mandatoryProfile = load(
    path.join(owner, 'profiles', 'five-set-pdf-report.profile.json'),
  );
  const issues = [
    ...schemaIssues('job-application-report-request.schema.json', request, 'request'),
    ...schemaIssues('job-application-report-result.schema.json', result, 'result'),
  ];
  if (issues.length) return issues;

  issues.push(...checkJobApplicationReportProfile({ profile: mandatoryProfile, request, result }));

  checkRequest(request, qualityPolicy, issues);
  checkResult(request, result, qualityPolicy, issues);
  if (checkRequestDigest) {
    if (!requestPath) issues.push('result:request-binding:digest-not-checked');
    else {
      if (result.request_binding.digest !== fileDigest(requestPath))
        issues.push('result:request-binding:digest');
      checkRuntimeArtifacts(result, requestPath, issues);
    }
  }
  return issues;
}

function usage() {
  console.error('usage: check_job_application_report.mjs --request <request.json> --result <result.json> [--no-request-digest]');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const requestIndex = args.indexOf('--request');
  const resultIndex = args.indexOf('--result');
  if (requestIndex < 0 || resultIndex < 0 || !args[requestIndex + 1] || !args[resultIndex + 1]) {
    usage();
    process.exitCode = 2;
  } else {
    const requestPath = path.resolve(args[requestIndex + 1]);
    const resultPath = path.resolve(args[resultIndex + 1]);
    const issues = checkJobApplicationReport({
      request: load(requestPath),
      result: load(resultPath),
      requestPath,
      checkRequestDigest: !args.includes('--no-request-digest'),
    });
    if (issues.length) {
      for (const issue of issues) console.error(`- ${issue}`);
      process.exitCode = 1;
    } else {
      console.log('OK job-application-report request/result');
    }
  }
}
