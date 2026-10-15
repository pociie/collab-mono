#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  checkJobApplicationWritingQuality,
  enumerationChains,
  expressionMetrics,
} from './check_job_application_writing_quality.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = ref => JSON.parse(fs.readFileSync(path.join(owner, ref), 'utf8'));
const clone = value => structuredClone(value);
const base = {
  profile: load('profiles/five-set-pdf-report.profile.json'),
  request: load('examples/job-application-report-request.example.json'),
  result: load('examples/job-application-report-result.example.json'),
};

function reviewFor(fixture) {
  const expression = fixture.profile.expression_quality;
  const openingModes = ['direct-claim', 'scene', 'evidence-first', 'contrast', 'decision-point'];
  const closingModes = [
    'role-contribution',
    'earned-learning',
    'repeatable-practice',
    'responsibility-boundary',
    'result-emphasis',
  ];
  const questionReviews = fixture.result.candidates.flatMap((candidate, candidateIndex) =>
    fixture.request.questions.map(question => {
      const answer = candidate.answers.find(item => item.question_id === question.id);
      const moves = question.focus.rhetorical_move_ids;
      const offset = candidateIndex % moves.length;
      const moveSequence = [...moves.slice(offset), ...moves.slice(0, offset)];
      const chains = enumerationChains(answer.text);
      return {
        candidate_id: candidate.id,
        question_id: question.id,
        family_id: question.focus.family_id,
        observed_move_ids: question.focus.rhetorical_move_ids,
        controlling_idea: answer.primary_claim,
        reader_takeaway: `${answer.primary_claim}라는 판단 근거가 남는다.`,
        realization: {
          opening_mode: openingModes[candidateIndex],
          move_sequence: moveSequence,
          evidence_emphasis: `${candidate.id}가 선택한 핵심 근거`,
          judgment_emphasis: `${candidate.id}가 우선한 판단 원칙`,
          closing_mode: closingModes[candidateIndex],
          uncertainty_disposition: answer.unknown_refs.length
            ? 'narrow-to-confirmed-scope'
            : 'none-needed',
        },
        contextual_synthesis: {
          applicant_position: answer.primary_claim,
          primary_evidence_refs: answer.evidence_refs.slice(-1),
          evidence_interpretation: `${candidate.id}는 이 근거에서 문제를 구조화하고 확인 기준을 남기는 판단을 도출했다.`,
          company_or_domain_consequence: `${question.id}가 요구하는 업무 결과와 사용자의 다음 판단을 더 신뢰할 수 있게 만든다.`,
          excluded_material: ['다른 문항의 프로젝트 세부 기술 목록'],
        },
        family_fit_status: 'pass',
        applicant_voice_status: 'pass',
        synthesis_status: 'pass',
        selective_evidence_status: 'pass',
        applicant_authorship_status: 'pass',
        company_domain_integration_status: 'pass',
        answer_boundary_status: 'pass',
        public_language_status: 'pass',
        expression_status: 'pass',
        observed_enumeration_chain_count: chains.length,
        interpreted_enumeration_chain_count: chains.length,
        enumeration_chain_excerpts: chains,
        expert_observations: [
          {
            perspective: 'applicant_evidence',
            evidence_refs: [answer.evidence_refs.slice(-1)[0]],
            assessment: '확인된 프로젝트 선택에서 지원자의 판단을 읽을 수 있다.',
            why_it_matters: '경험 나열이 아니라 이 지원자의 반복 가능한 작업 방식을 보여 준다.',
            action: '선택의 이유와 이후 달라진 기준을 유지한다.',
            interview_probe: '그 판단을 바꾸게 만든 구체적인 상황은 무엇이었나요?',
          },
          {
            perspective: 'question_expression',
            evidence_refs: [question.id],
            assessment: '중심 주장과 근거의 기능이 이 문항의 독자 질문에 맞는다.',
            why_it_matters: '다른 문항과 같은 이력을 반복하지 않고 답변의 역할을 구분한다.',
            action: '한 근거를 더 깊이 설명하고 주변 이력은 제외한다.',
            interview_probe: '이 답변에서 반드시 남기고 싶은 한 문장은 무엇인가요?',
          },
          {
            perspective: 'domain_responsibility',
            evidence_refs: ['domain-stake-decision-continuity'],
            assessment: '업무 결과의 정확성과 확인 가능성을 현재 도메인의 책임으로 연결한다.',
            why_it_matters: '기술 선택이 사용자와 조직에 미치는 결과를 설명한다.',
            action: '공고와 자료가 지지하는 품질 속성만 유지한다.',
            interview_probe: '이 품질을 실제 업무에서 어떤 상태로 확인하겠습니까?',
          },
        ],
        findings: [],
      };
    }),
  );
  const crossCandidateReviews = fixture.request.questions.map(question => {
    const metrics = expressionMetrics({
      answers: fixture.result.candidates.map(
        candidate => candidate.answers.find(answer => answer.question_id === question.id).text,
      ),
      ngramSize: expression.ngram_size,
      minimumSentenceLength: expression.repeated_sentence_min_codepoints,
      minimumCandidateShare: expression.minimum_candidate_share,
    });
    return {
      question_id: question.id,
      max_pairwise_ngram_jaccard: metrics.maxPairwiseNgramJaccard,
      repeated_long_sentence_hashes: metrics.repeatedLongSentenceHashes,
      justified_repetitions: [],
      strategy_distinction: '두 후보는 중심 주장과 독자에게 남길 책임 관점을 달리한다.',
      status: 'pass',
    };
  });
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
  return {
    kind: 'job-application-writing-quality-review/v1',
    schema_version: 1,
    request_ref: { path: 'runtime/request.json', digest: '1'.repeat(64) },
    result_ref: { path: 'runtime/result.json', digest: '2'.repeat(64) },
    research_review: {
      status: 'pass',
      company_identity_status: 'pass',
      role_responsibility_status: 'pass',
      domain_stakes_status: 'pass',
      applicant_relevance_status: 'pass',
      question_implication_status: 'pass',
      source_ids: fixture.request.source_policy.allowed_source_ids,
      observations: [
        ['company_identity', ['company-context-service-operation'], '회사의 서비스 방향을 공식 자료에서 확인했다.', '회사 일반론 대신 현재 역할 선택의 이유를 좁혔다.'],
        ['role_responsibility', ['role-concern-reliable-flow'], '직무가 책임지는 결과를 공고에서 확인했다.', '기술명이 아니라 결과 책임을 답안 중심에 두었다.'],
        ['domain_stakes', ['domain-stake-decision-continuity'], '결과 실패가 사용자 업무에 미치는 영향을 확인했다.', '품질 기준을 사용자의 다음 행동과 연결했다.'],
        ['applicant_relevance', ['applicant-fact-backend'], '지원자의 확인된 선택과 경험을 연결했다.', '지원자만의 판단이 근거에서 드러나게 했다.'],
        ['question_implication', ['writing-implication-capability', 'writing-implication-project'], '각 문항의 연구 활용 범위를 구분했다.', '문항마다 다른 주장과 근거를 선택했다.'],
      ].map(([dimension, evidence_refs, evidence, writing_effect]) => ({
        dimension,
        status: 'pass',
        evidence_refs,
        evidence,
        writing_effect,
      })),
      limitations: [],
    },
    expert_panel: [
      ['company-context-reviewer', '현재 회사의 서비스 방향과 직무 선택 이유', '회사 배경이 답안 선택을 바꾸는지 검토한다.', '회사 자료는 개인 동기를 증명하지 않는다.'],
      ['domain-responsibility-reviewer', '현재 서비스의 사용자 결과와 실패 영향', '도메인 품질 기준이 근거에서 도출됐는지 검토한다.', '도메인 원칙은 지원자 경험을 증명하지 않는다.'],
      ['applicant-evidence-reviewer', '확인된 백엔드 설계 경험과 개선 가치', '지원자의 선택·기여·한계를 검토한다.', '확인되지 않은 성과와 감정을 보완하지 않는다.'],
      ['question-expression-reviewer', '역량과 프로젝트 문항의 독자 질문', '선택적 근거와 문항별 전개를 검토한다.', '하나의 문장 틀을 모든 문항에 적용하지 않는다.'],
      ['interview-defensibility-reviewer', '주요 주장과 보완 사실의 면접 방어', '후속 질문과 최소 확인 자료를 검토한다.', '답변이나 제출 결정을 지원자 대신 확정하지 않는다.'],
    ].map(([reviewer_id, runtime_specialization, review_scope, limitation]) => ({
      reviewer_id,
      runtime_specialization,
      source_ids: fixture.request.source_policy.allowed_source_ids,
      review_scope,
      status: 'pass',
      limitation,
    })),
    swarm_review: {
      protocol_ref: 'vocabularies/job-application-expert-review-swarm-policy.json',
      execution_mode: 'supervised_multi_agent',
      logical_reviewer_ids: [
        'company-context-reviewer',
        'domain-responsibility-reviewer',
        'applicant-evidence-reviewer',
        'question-expression-reviewer',
        'interview-defensibility-reviewer',
      ],
      proposal_rounds: 1,
      challenge_rounds: 1,
      proposals: [
        ['company-context-reviewer', '회사 맥락', '회사 자료가 답안의 책임 선택을 바꾼다.', 'company-context-service-operation'],
        ['domain-responsibility-reviewer', '도메인 책임', '사용자의 다음 판단을 지키는 품질 기준이 필요하다.', 'domain-stake-decision-continuity'],
        ['applicant-evidence-reviewer', '지원자 근거', '확인된 설계 선택에서 지원자 판단을 읽을 수 있다.', 'applicant-fact-backend'],
        ['question-expression-reviewer', '문항과 표현', '역량과 프로젝트 문항은 서로 다른 근거 기능을 갖는다.', 'writing-implication-capability'],
        ['interview-defensibility-reviewer', '면접 방어', '성과와 직접 기여의 경계를 후속 질문으로 확인해야 한다.', 'unknown-outcome-metric'],
      ].map(([reviewer_id, scope, finding, ref]) => ({
        reviewer_id,
        scope,
        finding,
        evidence_refs: [ref],
        proposed_disposition: 'preserve',
      })),
      challenges: [
        ['company-context-reviewer', 'domain-responsibility-reviewer', '도메인 원칙을 회사 정책으로 쓰지 않는다.', 'source-company'],
        ['domain-responsibility-reviewer', 'applicant-evidence-reviewer', '품질 원칙이 지원자의 운영 경험을 증명하지 않는다.', 'source-project'],
        ['applicant-evidence-reviewer', 'question-expression-reviewer', '표현을 위해 개인 의미를 새로 만들지 않는다.', 'source-applicant'],
        ['question-expression-reviewer', 'interview-defensibility-reviewer', '제한 설명이 답안의 중심을 대체하지 않게 한다.', 'question-project'],
        ['interview-defensibility-reviewer', 'company-context-reviewer', '회사 선택 이유는 면접에서 개인 근거로 방어할 수 있어야 한다.', 'question-capability'],
      ].map(([challenger_id, target_reviewer_id, issue, ref]) => ({
        challenger_id,
        target_reviewer_id,
        issue,
        evidence_refs: [ref],
        outcome: 'resolved',
      })),
      reconciliations: [
        {
          issue: '회사·도메인 맥락과 지원자 경험의 귀속 경계를 조정했다.',
          evidence_precedence: '회사 사실은 공식 자료, 개인 경험은 지원자·프로젝트 근거를 우선했다.',
          decision: '도메인 맥락은 결과의 중요성을 설명하고 경험의 소유권은 별도 근거에 한정한다.',
          affected_question_ids: fixture.request.questions.map(question => question.id),
        },
      ],
      unresolved_material_dissent: [],
      final_validator_status: 'pass',
      status: 'pass',
    },
    question_reviews: questionReviews,
    cross_candidate_reviews: crossCandidateReviews,
    editorial_review: {
      status: 'pass',
      audience_separation: 'pass',
      information_hierarchy: 'pass',
      comparison_structure: 'pass',
      page_economy: 'pass',
      public_labels: 'pass',
      cover_purpose: 'pass',
      cover_restraint: 'pass',
      heading_nonredundancy: 'pass',
      candidate_score_visibility: 'pass',
      pagination_coherence: 'pass',
      visual_integration: 'pass',
      source_link_usability: 'pass',
      single_stylesheet_integrity: 'pass',
      design_consistency: 'pass',
      reviewed_page_numbers: Array.from(
        { length: fixture.result.report.publication_validation.page_count },
        (_, index) => index + 1,
      ),
      reviewed_candidate_ids: fixture.result.candidates.map(candidate => candidate.id),
      observations: editorialDimensions.map(dimension => ({
        dimension,
        status: 'pass',
        evidence: `${dimension}을 실제 페이지와 후보 단위로 확인했다.`,
      })),
      findings: [],
    },
    overall_status: 'pass',
    limitations: [],
    authority_effect: 'none',
  };
}

function issuesFor(mutation) {
  const fixture = clone(base);
  mutation?.(fixture);
  const review = reviewFor(fixture);
  return {
    fixture,
    review,
    issues: checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false }),
  };
}

test('a family-planned, independently reviewed example passes', () => {
  assert.deepEqual(issuesFor().issues, []);
});

test('the stored writing review example covers all five candidates and passes', () => {
  const review = load('examples/job-application-writing-quality-review.example.json');
  assert.deepEqual(checkJobApplicationWritingQuality({ ...base, review, checkDigests: false }), []);
});

test('a copied long ending used to fill variants is rejected without a substantive justification', () => {
  const shared =
    '이러한 경험을 바탕으로 입사 후에도 맡은 업무를 책임감 있게 수행하며 회사 발전에 기여하겠습니다.';
  const { issues } = issuesFor(({ result }) => {
    for (const candidate of result.candidates)
      candidate.answers.find(answer => answer.question_id === 'question-capability').text +=
        ` ${shared}`;
  });
  assert(issues.some(issue => issue.includes('unjustified-repetition:question-capability')));
});

test('a question cannot silently reuse the wrong rhetorical family', () => {
  const { issues } = issuesFor(({ request }) => {
    request.questions[1].focus.family_id = 'motivation-and-company-fit';
  });
  assert(
    issues.some(issue =>
      issue.includes('request:question-move:missing:question-project:direct-answer'),
    ),
  );
  assert(
    issues.some(issue => issue.includes('request:question-closing:mismatch:question-project')),
  );
});

test('semantic leakage is non-compensatory even when lexical publication checks pass', () => {
  const fixture = clone(base);
  const review = reviewFor(fixture);
  review.question_reviews[0].public_language_status = 'fail';
  review.question_reviews[0].findings.push({
    category: 'internal-workflow-language',
    excerpt: '내부 평가 절차를 통과했습니다.',
    reader_risk: '지원자의 경험이 아니라 문서 생성 절차를 설명한다.',
    disposition: 'move-to-runtime',
  });
  review.overall_status = 'fail';
  const issues = checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false });
  assert(
    issues.includes(
      'writing-review:question:public_language_status:candidate-a:question-capability:fail',
    ),
  );
  assert(issues.includes('writing-review:overall:fail'));
});

test('a material applicant unknown withholds qualification before a score can compensate', () => {
  const fixture = clone(base);
  fixture.request.applicant_evidence.unknowns[0].resolution = 'block_answer_until_confirmed';
  const review = reviewFor(fixture);
  const issues = checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false });
  assert(
    issues.some(issue =>
      issue.startsWith(
        'result:qualified-candidate:blocking-unknown:candidate-a:question-project:unknown-outcome-metric',
      ),
    ),
  );
});

test('applicant voice and report boundary reviews are non-compensatory', () => {
  const fixture = clone(base);
  const review = reviewFor(fixture);
  review.question_reviews[0].applicant_voice_status = 'hold';
  review.question_reviews[0].answer_boundary_status = 'fail';
  review.overall_status = 'fail';
  const issues = checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false });
  assert(
    issues.includes(
      'writing-review:question:applicant_voice_status:candidate-a:question-capability:hold',
    ),
  );
  assert(
    issues.includes(
      'writing-review:question:answer_boundary_status:candidate-a:question-capability:fail',
    ),
  );
});

test('report composition semantics cannot pass with hidden scores or design drift', () => {
  const fixture = clone(base);
  const review = reviewFor(fixture);
  review.editorial_review.candidate_score_visibility = 'fail';
  review.editorial_review.design_consistency = 'hold';
  review.editorial_review.status = 'fail';
  review.overall_status = 'fail';
  const issues = checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false });
  assert(issues.includes('writing-review:editorial:candidate_score_visibility:fail'));
  assert(issues.includes('writing-review:editorial:design_consistency:hold'));
});

test('an editorial review must cover every rendered page and candidate', () => {
  const fixture = clone(base);
  const review = reviewFor(fixture);
  review.editorial_review.reviewed_page_numbers.pop();
  review.editorial_review.reviewed_candidate_ids.pop();
  const issues = checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false });
  assert(issues.includes('writing-review:editorial:page-coverage'));
  assert(issues.includes('writing-review:editorial:candidate-coverage'));
});

test('raw criterion identifiers are not reader-facing report labels', () => {
  const fixture = clone(base);
  fixture.result.report.publication_validation.public_text_extract +=
    '\nexpression-specificity-and-coherence';
  const review = reviewFor(fixture);
  const issues = checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false });
  assert(
    issues.includes('writing-review:public-raw-criterion-id:expression-specificity-and-coherence'),
  );
});

test('low lexical overlap cannot hide a copied candidate-question argument pattern', () => {
  const fixture = clone(base);
  const copiedClaim = fixture.result.candidates[0].answers[0].primary_claim;
  for (const candidate of fixture.result.candidates)
    candidate.answers.find(answer => answer.question_id === 'question-capability').primary_claim =
      copiedClaim;
  const review = reviewFor(fixture);
  const issues = checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false });
  assert(
    issues.some(issue =>
      issue.startsWith('result:answer-primary-claim:duplicate:question-capability:'),
    ),
  );
});

test('five paraphrases with one rhetorical realization are rejected', () => {
  const fixture = clone(base);
  const review = reviewFor(fixture);
  const first = structuredClone(
    review.question_reviews.find(
      item => item.candidate_id === 'candidate-a' && item.question_id === 'question-capability',
    ).realization,
  );
  for (const item of review.question_reviews.filter(
    item => item.question_id === 'question-capability',
  ))
    item.realization = structuredClone(first);
  const issues = checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false });
  assert(issues.includes('writing-review:question:opening-variety:question-capability:1:3'));
  assert(issues.includes('writing-review:question:closing-variety:question-capability:1:3'));
  assert(issues.includes('writing-review:question:move-sequence-variety:question-capability:1:3'));
});

test('research and expert judgments require evidence of the correct contextual type', () => {
  const fixture = clone(base);
  const review = reviewFor(fixture);
  review.research_review.observations.find(
    item => item.dimension === 'applicant_relevance',
  ).evidence_refs = ['source-posting'];
  review.question_reviews[0].contextual_synthesis.primary_evidence_refs = [
    'question-capability',
  ];
  review.question_reviews[0].expert_observations.find(
    item => item.perspective === 'applicant_evidence',
  ).evidence_refs = ['source-company'];
  const issues = checkJobApplicationWritingQuality({ ...fixture, review, checkDigests: false });
  assert(issues.includes('writing-review:research:observation-evidence-type:applicant_relevance'));
  assert(
    issues.includes(
      'writing-review:question:primary-evidence-not-substantive:candidate-a:question-capability:question-capability',
    ),
  );
  assert(
    issues.includes(
      'writing-review:question:expert-observation-evidence-type:candidate-a:question-capability:applicant_evidence',
    ),
  );
});
