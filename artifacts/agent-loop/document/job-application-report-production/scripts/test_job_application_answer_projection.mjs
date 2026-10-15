#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkJobApplicationAnswerProjection } from './check_job_application_answer_projection.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = ref => JSON.parse(fs.readFileSync(path.join(owner, ref), 'utf8'));
const request = load('examples/job-application-report-request.example.json');
const result = load('examples/job-application-report-result.example.json');

function projection() {
  return {
    kind: 'job-application-answer-projection/v1',
    schema_version: 1,
    application: {
      company_name: request.application.company_name,
      role_title: request.application.role_title,
    },
    candidate_sets: result.candidates.map(candidate => ({
      candidate_id: candidate.id,
      answers: candidate.answers.map(answer => ({
        question_id: answer.question_id,
        prompt: request.questions.find(question => question.id === answer.question_id).prompt,
        text: answer.text,
        char_count: answer.char_count,
      })),
    })),
    authority_effect: 'none',
  };
}

test('a projection contains only application metadata and exact answer text', () => {
  assert.deepEqual(checkJobApplicationAnswerProjection({ request, result, projection: projection() }), []);
});

test('review metadata cannot be added to an application answer projection', () => {
  const value = projection();
  value.candidate_sets[0].score = 96;
  const issues = checkJobApplicationAnswerProjection({ request, result, projection: value });
  assert(issues.includes('answer-projection:schema:/candidate_sets/0:additionalProperties'));
});

test('projection prose must be byte-equivalent to the reviewed answer', () => {
  const value = projection();
  value.candidate_sets[0].answers[0].text += ' 내부 평가를 통과했습니다.';
  value.candidate_sets[0].answers[0].char_count = Array.from(value.candidate_sets[0].answers[0].text).length;
  const issues = checkJobApplicationAnswerProjection({ request, result, projection: value });
  assert(issues.includes('answer-projection:answer:text:candidate-a:question-capability'));
});
