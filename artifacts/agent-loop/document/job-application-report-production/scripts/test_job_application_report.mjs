#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkJobApplicationReport } from './check_job_application_report.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = ref => JSON.parse(fs.readFileSync(path.join(owner, ref), 'utf8'));
const clone = value => structuredClone(value);
const base = {
  request: load('examples/job-application-report-request.example.json'),
  result: load('examples/job-application-report-result.example.json'),
};

function issuesFor(mutation) {
  const fixture = clone(base);
  mutation?.(fixture);
  return checkJobApplicationReport({
    ...fixture,
    checkRequestDigest: false,
  });
}

test('the example closes schema and cross-record invariants', () => {
  assert.deepEqual(issuesFor(), []);
});

test('an answer outside the question character boundary is rejected', () => {
  const issues = issuesFor(({ result }) => {
    result.candidates[0].answers[0].text = '짧은 답변';
    result.candidates[0].answers[0].char_count = 5;
  });
  assert(issues.some(issue => issue.includes('char-range')));
});

test('an undeclared evidence reference cannot support an answer', () => {
  const issues = issuesFor(({ result }) => {
    result.candidates[0].answers[0].evidence_refs.push('invented-evidence');
  });
  assert(issues.some(issue => issue.includes('unknown-ref:invented-evidence')));
});

test('a question identifier cannot substitute for applicant or project evidence', () => {
  const issues = issuesFor(({ result }) => {
    for (const candidate of result.candidates)
      for (const answer of candidate.answers) answer.evidence_refs = [answer.question_id];
  });
  assert(
    issues.some(issue =>
      issue.endsWith(':question-capability:substantive-applicant-evidence-missing'),
    ),
  );
});

test('an unconfirmed applicant fact or a project container cannot substitute for qualified evidence', () => {
  const unconfirmedIssues = issuesFor(({ request, result }) => {
    request.applicant_evidence.facts[0].confirmed = false;
    for (const candidate of result.candidates)
      for (const answer of candidate.answers)
        answer.evidence_refs = ['applicant-fact-backend'];
  });
  assert(
    unconfirmedIssues.some(issue =>
      issue.endsWith(':question-capability:substantive-applicant-evidence-missing'),
    ),
  );

  const containerIssues = issuesFor(({ result }) => {
    for (const candidate of result.candidates)
      for (const answer of candidate.answers)
        answer.evidence_refs = ['project-personal-backend'];
  });
  assert(
    containerIssues.some(issue =>
      issue.endsWith(':question-capability:substantive-applicant-evidence-missing'),
    ),
  );
});

test('a repository observation cannot confirm an applicant-owned fact or value', () => {
  const issues = issuesFor(({ request }) => {
    request.applicant_evidence.facts[0].source_refs = ['source-project'];
  });
  assert(
    issues.includes(
      'request:applicant-evidence:confirmation-source:applicant-fact-backend',
    ),
  );
});

test('an applicant-confirmed project claim requires an applicant-owned source', () => {
  const issues = issuesFor(({ request }) => {
    request.project_evidence[0].claims[0].source_refs = ['source-project'];
  });
  assert(
    issues.includes(
      'request:project-claim:confirmation-source:project-claim-responsibility-boundary',
    ),
  );
});

test('protected publication policy categories cannot be removed by a runtime request', () => {
  const issues = issuesFor(({ request, result }) => {
    request.output_profile.publication.content_policies = [];
    result.report.publication_validation.content_policy_results = [];
  });
  assert(issues.includes('request:content-policy-category:missing:privacy_path_exclusion'));
  assert(issues.includes('request:content-policy-category:missing:internal_process_exclusion'));
  assert(issues.includes('request:content-policy-category:missing:reader_navigation_presence'));
});

test('a weighted score must be reproducible from the frozen profile', () => {
  const issues = issuesFor(({ result }) => {
    result.candidates[0].dimensions[0].weighted_score = 19.5;
  });
  assert(issues.some(issue => issue.includes('weighted-score:question-fit-and-differentiation')));
});

test('a mandatory gate failure cannot be compensated by a high score', () => {
  const issues = issuesFor(({ result }) => {
    result.candidates[0].mandatory_gates[0].status = 'fail';
  });
  assert(issues.includes('result:qualified-candidate-reduction'));
  assert(issues.includes('result:candidate-a:qualified-status'));
});

test('a runtime content policy detects its own configured term without checker source changes', () => {
  const issues = issuesFor(({ request, result }) => {
    request.output_profile.publication.content_policies[0].matcher.values = ['runtime-only-marker'];
    result.report.publication_validation.public_text_extract += '\nruntime-only-marker';
  });
  assert(issues.includes('result:publication:content-policy-status:exclude-internal-bookkeeping'));
  assert(issues.includes('result:publication:content-policy-matches:exclude-internal-bookkeeping'));
  assert(issues.includes('result:publication:mandatory-content-policy:exclude-internal-bookkeeping'));
});

test('a visible source outside the allowlist fails publication qualification', () => {
  const issues = issuesFor(({ result }) => {
    result.report.publication_validation.visible_sources.source_ids.push('source-private-extra');
    result.report.publication_validation.visible_sources.undeclared_source_ids.push('source-private-extra');
    result.report.publication_validation.visible_sources.passed = false;
  });
  assert(issues.includes('result:publication:visible-source-policy'));
  assert(issues.includes('result:qualified-candidate-reduction'));
});

test('an absolute report artifact path is rejected by schema', () => {
  const issues = issuesFor(({ result }) => {
    result.report.artifacts[0].path = '/tmp/report.pdf';
  });
  assert(issues.some(issue => issue === 'result:schema:/report/artifacts/0/path:pattern'));
});

test('the primary review report must be the sole final PDF output', () => {
  const issues = issuesFor(({ result }) => {
    const primary = result.report.artifacts.find(item => item.role === 'primary_report');
    primary.path = 'runtime/report/job-application-report.html';
    primary.media_type = 'text/html';
  });
  assert(issues.some(issue => issue.includes('primary-artifact-not-pdf')));
});

test('every candidate must answer every question', () => {
  const issues = issuesFor(({ result }) => {
    result.candidates[1].answers.pop();
  });
  assert(issues.includes('result:candidate-b:missing-answer:question-project'));
});

test('a revision may not trade away comparative quality silently', () => {
  const issues = issuesFor(({ result }) => {
    result.revision.changes[0].before_score = 98;
  });
  assert(issues.includes('result:revision:score-regression:candidate-a'));
});

test('the protected quality dimensions cannot disappear from a runtime profile', () => {
  const issues = issuesFor(({ request }) => {
    request.quality_profile.dimensions = request.quality_profile.dimensions.filter(
      item => item.id !== 'applicant-viewpoint-and-values',
    );
    request.quality_profile.dimensions[0].weight += 18;
  });
  assert(issues.includes('request:quality:missing-default-dimension:applicant-viewpoint-and-values'));
});
