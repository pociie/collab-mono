#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const digestText = text => crypto.createHash('sha256').update(text).digest('hex');
const digestFile = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const normalize = text => text.normalize('NFKC').replace(/\s+/gu, ' ').trim();
const round3 = value => Math.round((value + Number.EPSILON) * 1000) / 1000;

function schemaIssues(review) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const schema = load(
    path.join(owner, 'schemas', 'job-application-writing-quality-review.schema.json'),
  );
  const validate = ajv.compile(schema);
  if (validate(review)) return [];
  return (validate.errors || []).map(
    error => `writing-review:schema:${error.instancePath || '$'}:${error.keyword}`,
  );
}

function sentences(text, minimumLength) {
  return normalize(text)
    .split(/(?<=[.!?。！？])\s+|\n+/u)
    .map(normalize)
    .filter(sentence => Array.from(sentence).length >= minimumLength);
}

export function enumerationChains(text) {
  return sentences(text, 1).filter(sentence => {
    const middleDots = (sentence.match(/·/gu) || []).length;
    const commas = (sentence.match(/[,，]/gu) || []).length;
    const slashes = (sentence.match(/\//gu) || []).length;
    return middleDots >= 3 || commas >= 4 || slashes >= 4;
  });
}

function ngrams(text, size) {
  const tokens = normalize(text)
    .replace(/[.,!?;:()[\]{}"'“”‘’]/gu, ' ')
    .split(/\s+/u)
    .filter(Boolean);
  const values = new Set();
  for (let index = 0; index <= tokens.length - size; index += 1)
    values.add(tokens.slice(index, index + size).join(' '));
  return values;
}

function jaccard(left, right) {
  if (!left.size && !right.size) return 0;
  let intersection = 0;
  for (const item of left) if (right.has(item)) intersection += 1;
  return intersection / (left.size + right.size - intersection);
}

export function expressionMetrics({
  answers,
  ngramSize,
  minimumSentenceLength,
  minimumCandidateShare,
}) {
  let maxPairwise = 0;
  for (let left = 0; left < answers.length; left += 1) {
    for (let right = left + 1; right < answers.length; right += 1) {
      maxPairwise = Math.max(
        maxPairwise,
        jaccard(ngrams(answers[left], ngramSize), ngrams(answers[right], ngramSize)),
      );
    }
  }

  const occurrence = new Map();
  for (const answer of answers) {
    for (const sentence of new Set(sentences(answer, minimumSentenceLength))) {
      const key = normalize(sentence);
      occurrence.set(key, (occurrence.get(key) || 0) + 1);
    }
  }
  const minimumCount = Math.max(2, Math.ceil(answers.length * minimumCandidateShare));
  const repeatedLongSentenceHashes = [...occurrence.entries()]
    .filter(([, count]) => count >= minimumCount)
    .map(([sentence]) => digestText(sentence))
    .sort();

  return {
    maxPairwiseNgramJaccard: round3(maxPairwise),
    repeatedLongSentenceHashes,
  };
}

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values) (seen.has(value) ? repeated : seen).add(value);
  return [...repeated];
}

export function checkJobApplicationWritingQuality({
  profile,
  request,
  result,
  review,
  requestPath = null,
  resultPath = null,
  checkDigests = true,
}) {
  const issues = schemaIssues(review);
  if (issues.length) return issues;

  const expression = profile.expression_quality;
  const familyPolicy = load(path.join(owner, expression.question_family_policy_ref));
  const families = new Map(familyPolicy.families.map(family => [family.id, family]));
  const moveIds = new Set(familyPolicy.moves.map(move => move.id));
  const questions = new Map(request.questions.map(question => [question.id, question]));
  const candidates = new Map(result.candidates.map(candidate => [candidate.id, candidate]));
  const unknowns = new Map(
    (request.applicant_evidence?.unknowns || []).map(item => [item.id, item]),
  );

  if (checkDigests) {
    if (!requestPath || !resultPath) issues.push('writing-review:digest-path-required');
    else {
      if (review.request_ref.digest !== digestFile(requestPath))
        issues.push('writing-review:request-digest');
      if (review.result_ref.digest !== digestFile(resultPath))
        issues.push('writing-review:result-digest');
    }
  }

  const researchStatusKeys = [
    'status',
    'company_identity_status',
    'role_responsibility_status',
    'domain_stakes_status',
    'applicant_relevance_status',
    'question_implication_status',
  ];
  for (const key of researchStatusKeys)
    if (review.research_review[key] !== 'pass')
      issues.push(`writing-review:research:${key}:${review.research_review[key]}`);
  const allowedSourceIds = new Set(request.source_policy?.allowed_source_ids || []);
  const sourceById = new Map((request.sources || []).map(item => [item.id, item]));
  const companyContextIds = new Set(
    (request.application_analysis?.company_context || []).map(item => item.id),
  );
  const roleResponsibilityIds = new Set(
    (request.application_analysis?.role_domain_concerns || []).map(item => item.id),
  );
  const domainStakeIds = new Set(
    (request.application_analysis?.domain_stakes || []).map(item => item.id),
  );
  const questionImplicationIds = new Set(
    (request.application_analysis?.question_writing_implications || []).map(item => item.id),
  );
  const questionImplicationById = new Map(
    (request.application_analysis?.question_writing_implications || []).map(item => [item.id, item]),
  );
  const applicantProjectEvidenceIds = new Set([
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
  const admittedReviewEvidenceIds = new Set([
    ...allowedSourceIds,
    ...questions.keys(),
    ...companyContextIds,
    ...roleResponsibilityIds,
    ...domainStakeIds,
    ...(request.application_analysis?.fit_hypotheses || []).map(item => item.id),
    ...questionImplicationIds,
    ...applicantProjectEvidenceIds,
    ...(request.applicant_evidence?.unknowns || []).map(item => item.id),
  ]);
  const evidenceMatches = (refs, predicate) => refs.some(ref => predicate(ref, sourceById.get(ref)));
  for (const sourceId of review.research_review.source_ids)
    if (!allowedSourceIds.has(sourceId))
      issues.push(`writing-review:research:unknown-source:${sourceId}`);
  const researchDimensions = [
    'company_identity',
    'role_responsibility',
    'domain_stakes',
    'applicant_relevance',
    'question_implication',
  ];
  const researchObservationDimensions = review.research_review.observations.map(
    item => item.dimension,
  );
  for (const dimension of duplicates(researchObservationDimensions))
    issues.push(`writing-review:research:observation-duplicate:${dimension}`);
  for (const dimension of researchDimensions) {
    const observation = review.research_review.observations.find(
      item => item.dimension === dimension,
    );
    if (!observation) issues.push(`writing-review:research:observation-missing:${dimension}`);
    else {
      if (observation.status !== 'pass')
        issues.push(`writing-review:research:observation-status:${dimension}:${observation.status}`);
      for (const ref of observation.evidence_refs)
        if (!admittedReviewEvidenceIds.has(ref))
          issues.push(`writing-review:research:observation-unknown-ref:${dimension}:${ref}`);
      const validType = {
        company_identity: evidenceMatches(observation.evidence_refs, (ref, source) =>
          companyContextIds.has(ref) || ['official_posting', 'official_company'].includes(source?.source_type)),
        role_responsibility: evidenceMatches(observation.evidence_refs, (ref, source) =>
          roleResponsibilityIds.has(ref) || source?.source_type === 'official_posting'),
        domain_stakes: evidenceMatches(observation.evidence_refs, (ref, source) =>
          domainStakeIds.has(ref) || ['official_documentation', 'official_posting', 'official_company'].includes(source?.source_type)),
        applicant_relevance: evidenceMatches(observation.evidence_refs, ref =>
          applicantProjectEvidenceIds.has(ref)),
        question_implication: evidenceMatches(observation.evidence_refs, ref =>
          questionImplicationIds.has(ref)),
      }[dimension];
      if (!validType) issues.push(`writing-review:research:observation-evidence-type:${dimension}`);
    }
  }
  const expectedReviewerIds = [
    'company-context-reviewer',
    'domain-responsibility-reviewer',
    'applicant-evidence-reviewer',
    'question-expression-reviewer',
    'interview-defensibility-reviewer',
  ];
  const observedReviewerIds = review.expert_panel.map(item => item.reviewer_id);
  for (const reviewerId of duplicates(observedReviewerIds))
    issues.push(`writing-review:expert-panel:duplicate:${reviewerId}`);
  for (const reviewerId of expectedReviewerIds)
    if (!observedReviewerIds.includes(reviewerId))
      issues.push(`writing-review:expert-panel:missing:${reviewerId}`);
  for (const reviewer of review.expert_panel) {
    if (reviewer.status !== 'pass')
      issues.push(`writing-review:expert-panel:status:${reviewer.reviewer_id}:${reviewer.status}`);
    for (const sourceId of reviewer.source_ids)
      if (!allowedSourceIds.has(sourceId))
        issues.push(
          `writing-review:expert-panel:unknown-source:${reviewer.reviewer_id}:${sourceId}`,
        );
    const hasSourceType = (...types) => reviewer.source_ids.some(
      sourceId => types.includes(sourceById.get(sourceId)?.source_type),
    );
    if (reviewer.reviewer_id === 'company-context-reviewer' && !hasSourceType('official_posting', 'official_company'))
      issues.push('writing-review:expert-panel:company-source-type');
    if (reviewer.reviewer_id === 'domain-responsibility-reviewer' && !hasSourceType('official_documentation', 'official_posting', 'official_company'))
      issues.push('writing-review:expert-panel:domain-source-type');
    if (reviewer.reviewer_id === 'applicant-evidence-reviewer' && !hasSourceType('applicant_statement', 'project_repository'))
      issues.push('writing-review:expert-panel:applicant-source-type');
  }
  const swarm = review.swarm_review;
  const swarmPolicyRef = 'vocabularies/job-application-expert-review-swarm-policy.json';
  if (swarm.protocol_ref !== swarmPolicyRef)
    issues.push(`writing-review:swarm:protocol-ref:${swarm.protocol_ref}`);
  if (!fs.existsSync(path.join(owner, swarm.protocol_ref)))
    issues.push(`writing-review:swarm:protocol-missing:${swarm.protocol_ref}`);
  if (
    JSON.stringify([...swarm.logical_reviewer_ids].sort()) !==
    JSON.stringify([...expectedReviewerIds].sort())
  )
    issues.push('writing-review:swarm:reviewer-coverage');
  const proposalReviewerIds = swarm.proposals.map(item => item.reviewer_id);
  for (const reviewerId of expectedReviewerIds)
    if (!proposalReviewerIds.includes(reviewerId))
      issues.push(`writing-review:swarm:proposal-missing:${reviewerId}`);
  for (const proposal of swarm.proposals) {
    if (!expectedReviewerIds.includes(proposal.reviewer_id))
      issues.push(`writing-review:swarm:proposal-unknown-reviewer:${proposal.reviewer_id}`);
    for (const ref of proposal.evidence_refs)
      if (!admittedReviewEvidenceIds.has(ref))
        issues.push(`writing-review:swarm:proposal-unknown-ref:${proposal.reviewer_id}:${ref}`);
  }
  const challengeCoverage = new Set();
  for (const challenge of swarm.challenges) {
    challengeCoverage.add(challenge.challenger_id);
    challengeCoverage.add(challenge.target_reviewer_id);
    if (challenge.challenger_id === challenge.target_reviewer_id)
      issues.push(`writing-review:swarm:self-challenge:${challenge.challenger_id}`);
    for (const reviewerId of [challenge.challenger_id, challenge.target_reviewer_id])
      if (!expectedReviewerIds.includes(reviewerId))
        issues.push(`writing-review:swarm:challenge-unknown-reviewer:${reviewerId}`);
    for (const ref of challenge.evidence_refs)
      if (!admittedReviewEvidenceIds.has(ref))
        issues.push(`writing-review:swarm:challenge-unknown-ref:${challenge.challenger_id}:${ref}`);
  }
  for (const reviewerId of expectedReviewerIds)
    if (!challengeCoverage.has(reviewerId))
      issues.push(`writing-review:swarm:challenge-coverage:${reviewerId}`);
  const questionIdsForSwarm = new Set(request.questions.map(item => item.id));
  for (const reconciliation of swarm.reconciliations)
    for (const questionId of reconciliation.affected_question_ids)
      if (!questionIdsForSwarm.has(questionId))
        issues.push(`writing-review:swarm:reconciliation-unknown-question:${questionId}`);
  if (swarm.unresolved_material_dissent.length)
    issues.push(
      `writing-review:swarm:unresolved-material-dissent:${swarm.unresolved_material_dissent.length}`,
    );
  if (swarm.final_validator_status !== 'pass')
    issues.push(`writing-review:swarm:final-validator:${swarm.final_validator_status}`);
  if (swarm.status !== 'pass') issues.push(`writing-review:swarm:status:${swarm.status}`);

  for (const question of questions.values()) {
    const family = families.get(question.focus?.family_id);
    if (!family) {
      issues.push(
        `request:question-family:unknown:${question.id}:${question.focus?.family_id || 'missing'}`,
      );
      continue;
    }
    const plannedMoves = new Set(question.focus.rhetorical_move_ids || []);
    for (const move of plannedMoves)
      if (!moveIds.has(move)) issues.push(`request:question-move:unknown:${question.id}:${move}`);
    for (const move of family.requiredMoveIds)
      if (!plannedMoves.has(move))
        issues.push(`request:question-move:missing:${question.id}:${move}`);
    if (!family.preferredClosingFunctions.includes(question.focus.closing_function))
      issues.push(
        `request:question-closing:mismatch:${question.id}:${question.focus.closing_function}`,
      );
  }

  for (const strategy of duplicates(
    result.candidates.map(candidate => normalize(candidate.strategy)),
  ))
    issues.push(`result:candidate-strategy:duplicate:${digestText(strategy)}`);

  for (const [questionId] of questions) {
    const claims = result.candidates
      .map(
        candidate =>
          candidate.answers.find(answer => answer.question_id === questionId)?.primary_claim,
      )
      .filter(Boolean)
      .map(normalize);
    for (const claim of duplicates(claims))
      issues.push(`result:answer-primary-claim:duplicate:${questionId}:${digestText(claim)}`);
  }

  for (const candidate of candidates.values()) {
    if (!candidate.qualified) continue;
    for (const answer of candidate.answers) {
      const question = questions.get(answer.question_id);
      const blockingIds = new Set(
        [...(answer.unknown_refs || []), ...(question?.user_confirmation_ids || [])].filter(
          id => unknowns.get(id)?.resolution === 'block_answer_until_confirmed',
        ),
      );
      for (const unknownId of blockingIds)
        issues.push(
          `result:qualified-candidate:blocking-unknown:${candidate.id}:${answer.question_id}:${unknownId}`,
        );
    }
  }

  const expectedPairs = new Set();
  for (const candidateId of candidates.keys())
    for (const questionId of questions.keys()) expectedPairs.add(`${candidateId}|${questionId}`);
  const reviewPairs = review.question_reviews.map(
    item => `${item.candidate_id}|${item.question_id}`,
  );
  for (const pair of duplicates(reviewPairs))
    issues.push(`writing-review:question:duplicate:${pair}`);
  for (const pair of expectedPairs)
    if (!reviewPairs.includes(pair)) issues.push(`writing-review:question:missing:${pair}`);

  for (const item of review.question_reviews) {
    const question = questions.get(item.question_id);
    const candidate = candidates.get(item.candidate_id);
    if (!question || !candidate) {
      issues.push(
        `writing-review:question:unknown-subject:${item.candidate_id}:${item.question_id}`,
      );
      continue;
    }
    if (item.family_id !== question.focus.family_id)
      issues.push(`writing-review:question:family-drift:${item.candidate_id}:${item.question_id}`);
    const family = families.get(item.family_id);
    const answer = candidate.answers.find(entry => entry.question_id === item.question_id);
    if (!answer) {
      issues.push(
        `writing-review:question:answer-missing:${item.candidate_id}:${item.question_id}`,
      );
      continue;
    }
    if (normalize(item.controlling_idea) !== normalize(answer.primary_claim))
      issues.push(
        `writing-review:question:controlling-idea-drift:${item.candidate_id}:${item.question_id}`,
      );
    const synthesis = item.contextual_synthesis;
    const answerEvidence = new Set(answer.evidence_refs || []);
    if (
      synthesis.primary_evidence_refs.length > expression.maximum_primary_evidence_anchors
    )
      issues.push(
        `writing-review:question:primary-evidence-count:${item.candidate_id}:${item.question_id}:${synthesis.primary_evidence_refs.length}`,
      );
    for (const ref of synthesis.primary_evidence_refs)
      if (!answerEvidence.has(ref))
        issues.push(
          `writing-review:question:primary-evidence-drift:${item.candidate_id}:${item.question_id}:${ref}`,
        );
      else if (!applicantProjectEvidenceIds.has(ref))
        issues.push(
          `writing-review:question:primary-evidence-not-substantive:${item.candidate_id}:${item.question_id}:${ref}`,
        );
    const observedChains = enumerationChains(answer.text);
    if (item.observed_enumeration_chain_count !== observedChains.length)
      issues.push(
        `writing-review:question:enumeration-measure:${item.candidate_id}:${item.question_id}:${observedChains.length}`,
      );
    if (
      JSON.stringify(item.enumeration_chain_excerpts.map(normalize)) !==
      JSON.stringify(observedChains.map(normalize))
    )
      issues.push(
        `writing-review:question:enumeration-excerpts:${item.candidate_id}:${item.question_id}`,
      );
    if (item.interpreted_enumeration_chain_count > observedChains.length)
      issues.push(
        `writing-review:question:enumeration-interpretation-count:${item.candidate_id}:${item.question_id}`,
      );
    const uninterpreted = observedChains.length - item.interpreted_enumeration_chain_count;
    if (uninterpreted > expression.maximum_uninterpreted_enumeration_chains)
      issues.push(
        `writing-review:question:uninterpreted-enumeration:${item.candidate_id}:${item.question_id}:${uninterpreted}`,
      );
    const perspectives = item.expert_observations.map(observation => observation.perspective);
    for (const perspective of duplicates(perspectives))
      issues.push(
        `writing-review:question:expert-perspective-duplicate:${item.candidate_id}:${item.question_id}:${perspective}`,
      );
    for (const perspective of ['applicant_evidence', 'question_expression'])
      if (!perspectives.includes(perspective))
        issues.push(
          `writing-review:question:expert-perspective-missing:${item.candidate_id}:${item.question_id}:${perspective}`,
        );
    if (!perspectives.includes('company_context') && !perspectives.includes('domain_responsibility'))
      issues.push(
        `writing-review:question:expert-context-missing:${item.candidate_id}:${item.question_id}`,
      );
    for (const observation of item.expert_observations) {
      for (const ref of observation.evidence_refs)
        if (!admittedReviewEvidenceIds.has(ref))
          issues.push(
            `writing-review:question:expert-observation-unknown-ref:${item.candidate_id}:${item.question_id}:${observation.perspective}:${ref}`,
          );
      const typedEvidence = {
        applicant_evidence: evidenceMatches(observation.evidence_refs, ref =>
          applicantProjectEvidenceIds.has(ref)),
        question_expression: evidenceMatches(observation.evidence_refs, ref =>
          ref === item.question_id || questionImplicationById.get(ref)?.question_id === item.question_id),
        company_context: evidenceMatches(observation.evidence_refs, (ref, source) =>
          companyContextIds.has(ref) || ['official_posting', 'official_company'].includes(source?.source_type)),
        domain_responsibility: evidenceMatches(observation.evidence_refs, (ref, source) =>
          domainStakeIds.has(ref) || ['official_documentation', 'official_posting', 'official_company'].includes(source?.source_type)),
        interview_defensibility: observation.evidence_refs.length > 0,
      }[observation.perspective];
      if (!typedEvidence)
        issues.push(
          `writing-review:question:expert-observation-evidence-type:${item.candidate_id}:${item.question_id}:${observation.perspective}`,
        );
    }
    const observed = new Set(item.observed_move_ids);
    for (const move of item.observed_move_ids)
      if (!moveIds.has(move))
        issues.push(
          `writing-review:question:unknown-move:${item.candidate_id}:${item.question_id}:${move}`,
        );
    if (item.family_fit_status === 'pass' && family)
      for (const move of family.requiredMoveIds)
        if (!observed.has(move))
          issues.push(
            `writing-review:question:unobserved-required-move:${item.candidate_id}:${item.question_id}:${move}`,
          );
    const realizedMoves = new Set(item.realization.move_sequence);
    for (const move of realizedMoves)
      if (!moveIds.has(move))
        issues.push(
          `writing-review:question:realization-unknown-move:${item.candidate_id}:${item.question_id}:${move}`,
        );
    if (item.family_fit_status === 'pass' && family)
      for (const move of family.requiredMoveIds)
        if (!realizedMoves.has(move))
          issues.push(
            `writing-review:question:realization-missing-move:${item.candidate_id}:${item.question_id}:${move}`,
          );
    if (
      (answer.unknown_refs || []).length > 0 &&
      item.realization.uncertainty_disposition === 'none-needed'
    )
      issues.push(
        `writing-review:question:unknown-disposition:${item.candidate_id}:${item.question_id}`,
      );
    for (const key of [
      'family_fit_status',
      'applicant_voice_status',
      'synthesis_status',
      'selective_evidence_status',
      'applicant_authorship_status',
      'company_domain_integration_status',
      'answer_boundary_status',
      'public_language_status',
      'expression_status',
    ])
      if (item[key] !== 'pass')
        issues.push(
          `writing-review:question:${key}:${item.candidate_id}:${item.question_id}:${item[key]}`,
        );
  }

  for (const [questionId] of questions) {
    const items = review.question_reviews.filter(item => item.question_id === questionId);
    const readerTakeaways = items.map(item => normalize(item.reader_takeaway));
    for (const takeaway of duplicates(readerTakeaways))
      issues.push(
        `writing-review:question:reader-takeaway-duplicate:${questionId}:${digestText(takeaway)}`,
      );
    const openingCount = new Set(items.map(item => item.realization.opening_mode)).size;
    const closingCount = new Set(items.map(item => item.realization.closing_mode)).size;
    const sequenceCount = new Set(items.map(item => JSON.stringify(item.realization.move_sequence)))
      .size;
    if (openingCount < expression.minimum_distinct_opening_modes)
      issues.push(
        `writing-review:question:opening-variety:${questionId}:${openingCount}:${expression.minimum_distinct_opening_modes}`,
      );
    if (closingCount < expression.minimum_distinct_closing_modes)
      issues.push(
        `writing-review:question:closing-variety:${questionId}:${closingCount}:${expression.minimum_distinct_closing_modes}`,
      );
    if (sequenceCount < expression.minimum_distinct_move_sequences)
      issues.push(
        `writing-review:question:move-sequence-variety:${questionId}:${sequenceCount}:${expression.minimum_distinct_move_sequences}`,
      );
    for (const signature of duplicates(
      items.map(item => normalize(JSON.stringify(item.realization))),
    ))
      issues.push(
        `writing-review:question:realization-duplicate:${questionId}:${digestText(signature)}`,
      );
  }

  const crossByQuestion = new Map(
    review.cross_candidate_reviews.map(item => [item.question_id, item]),
  );
  for (const questionId of duplicates(review.cross_candidate_reviews.map(item => item.question_id)))
    issues.push(`writing-review:cross-candidate:duplicate:${questionId}`);
  for (const [questionId] of questions) {
    const item = crossByQuestion.get(questionId);
    if (!item) {
      issues.push(`writing-review:cross-candidate:missing:${questionId}`);
      continue;
    }
    const answerTexts = result.candidates
      .map(candidate => candidate.answers.find(answer => answer.question_id === questionId)?.text)
      .filter(Boolean);
    const metrics = expressionMetrics({
      answers: answerTexts,
      ngramSize: expression.ngram_size,
      minimumSentenceLength: expression.repeated_sentence_min_codepoints,
      minimumCandidateShare: expression.minimum_candidate_share,
    });
    if (item.max_pairwise_ngram_jaccard !== metrics.maxPairwiseNgramJaccard)
      issues.push(
        `writing-review:cross-candidate:overlap-measure:${questionId}:${metrics.maxPairwiseNgramJaccard}`,
      );
    if (
      JSON.stringify([...item.repeated_long_sentence_hashes].sort()) !==
      JSON.stringify(metrics.repeatedLongSentenceHashes)
    )
      issues.push(`writing-review:cross-candidate:repetition-measure:${questionId}`);
    const justified = new Set(item.justified_repetitions.map(entry => entry.text_hash));
    for (const hash of metrics.repeatedLongSentenceHashes)
      if (!justified.has(hash))
        issues.push(`writing-review:cross-candidate:unjustified-repetition:${questionId}:${hash}`);
    if (
      metrics.maxPairwiseNgramJaccard >= expression.pairwise_overlap_review_threshold &&
      item.status !== 'pass'
    )
      issues.push(`writing-review:cross-candidate:high-overlap-unresolved:${questionId}`);
    if (item.status !== 'pass')
      issues.push(`writing-review:cross-candidate:status:${questionId}:${item.status}`);
  }

  const qualityPolicy = load(
    path.join(owner, 'vocabularies', 'job-application-report-quality-policy.json'),
  );
  const publicText = result.report?.publication_validation?.public_text_extract || '';
  for (const dimension of qualityPolicy.defaultComparativeDimensions)
    if (publicText.includes(dimension.id))
      issues.push(`writing-review:public-raw-criterion-id:${dimension.id}`);

  const editorialDimensions = [
    'audience_separation',
    'information_hierarchy',
    'comparison_structure',
    'page_economy',
    'public_labels',
    'cover_purpose',
    'cover_restraint',
    'heading_nonredundancy',
    'candidate_score_visibility',
    'pagination_coherence',
    'visual_integration',
    'source_link_usability',
    'single_stylesheet_integrity',
    'design_consistency',
  ];
  for (const key of ['status', ...editorialDimensions])
    if (review.editorial_review[key] !== 'pass')
      issues.push(`writing-review:editorial:${key}:${review.editorial_review[key]}`);
  const reviewedPages = [...review.editorial_review.reviewed_page_numbers].sort((a, b) => a - b);
  const expectedPages = Array.from(
    { length: result.report?.publication_validation?.page_count || 0 },
    (_, index) => index + 1,
  );
  if (JSON.stringify(reviewedPages) !== JSON.stringify(expectedPages))
    issues.push('writing-review:editorial:page-coverage');
  const reviewedCandidates = [...review.editorial_review.reviewed_candidate_ids].sort();
  const expectedCandidateIds = [...candidates.keys()].sort();
  if (JSON.stringify(reviewedCandidates) !== JSON.stringify(expectedCandidateIds))
    issues.push('writing-review:editorial:candidate-coverage');
  const observationDimensions = review.editorial_review.observations.map(item => item.dimension);
  for (const dimension of duplicates(observationDimensions))
    issues.push(`writing-review:editorial:observation-duplicate:${dimension}`);
  for (const dimension of editorialDimensions) {
    const observation = review.editorial_review.observations.find(
      item => item.dimension === dimension,
    );
    if (!observation) issues.push(`writing-review:editorial:observation-missing:${dimension}`);
    else if (observation.status !== review.editorial_review[dimension])
      issues.push(`writing-review:editorial:observation-status-drift:${dimension}`);
  }
  if (review.overall_status !== 'pass')
    issues.push(`writing-review:overall:${review.overall_status}`);
  return issues;
}

function usage() {
  console.error(
    'usage: check_job_application_writing_quality.mjs --profile <profile.json> --request <request.json> --result <result.json> --review <review.json> [--no-digest]',
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const arg = name => {
    const index = args.indexOf(name);
    return index >= 0 && args[index + 1] ? path.resolve(args[index + 1]) : null;
  };
  const profilePath = arg('--profile');
  const requestPath = arg('--request');
  const resultPath = arg('--result');
  const reviewPath = arg('--review');
  if (!profilePath || !requestPath || !resultPath || !reviewPath) {
    usage();
    process.exitCode = 2;
  } else {
    const issues = checkJobApplicationWritingQuality({
      profile: load(profilePath),
      request: load(requestPath),
      result: load(resultPath),
      review: load(reviewPath),
      requestPath,
      resultPath,
      checkDigests: !args.includes('--no-digest'),
    });
    if (issues.length) {
      for (const issue of issues) console.error(`- ${issue}`);
      process.exitCode = 1;
    } else console.log('OK job-application writing quality review');
  }
}
