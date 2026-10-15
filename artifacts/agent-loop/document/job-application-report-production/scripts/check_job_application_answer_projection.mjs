#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const owner = path.resolve(here, '..');
const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const length = text => Array.from(text).length;

export function checkJobApplicationAnswerProjection({ request, result, projection }) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(load(path.join(owner, 'schemas', 'job-application-answer-projection.schema.json')));
  const issues = validate(projection)
    ? []
    : (validate.errors || []).map(error => `answer-projection:schema:${error.instancePath || '$'}:${error.keyword}`);
  if (issues.length) return issues;

  if (projection.application.company_name !== request.application.company_name)
    issues.push('answer-projection:application:company');
  if (projection.application.role_title !== request.application.role_title)
    issues.push('answer-projection:application:role');
  const questions = new Map(request.questions.map(question => [question.id, question]));
  const candidates = new Map(result.candidates.map(candidate => [candidate.id, candidate]));
  const projectedCandidates = new Set();
  for (const set of projection.candidate_sets) {
    if (projectedCandidates.has(set.candidate_id)) issues.push(`answer-projection:candidate:duplicate:${set.candidate_id}`);
    projectedCandidates.add(set.candidate_id);
    const candidate = candidates.get(set.candidate_id);
    if (!candidate) {
      issues.push(`answer-projection:candidate:unknown:${set.candidate_id}`);
      continue;
    }
    const projectedQuestions = new Set();
    for (const answer of set.answers) {
      if (projectedQuestions.has(answer.question_id))
        issues.push(`answer-projection:question:duplicate:${set.candidate_id}:${answer.question_id}`);
      projectedQuestions.add(answer.question_id);
      const question = questions.get(answer.question_id);
      const source = candidate.answers.find(item => item.question_id === answer.question_id);
      if (!question || !source) {
        issues.push(`answer-projection:question:unknown:${set.candidate_id}:${answer.question_id}`);
        continue;
      }
      if (answer.prompt !== question.prompt)
        issues.push(`answer-projection:question:prompt:${set.candidate_id}:${answer.question_id}`);
      if (answer.text !== source.text)
        issues.push(`answer-projection:answer:text:${set.candidate_id}:${answer.question_id}`);
      if (answer.char_count !== length(answer.text) || answer.char_count !== source.char_count)
        issues.push(`answer-projection:answer:char-count:${set.candidate_id}:${answer.question_id}`);
    }
    for (const questionId of questions.keys())
      if (!projectedQuestions.has(questionId))
        issues.push(`answer-projection:question:missing:${set.candidate_id}:${questionId}`);
  }
  if (projection.authority_effect !== 'none') issues.push('answer-projection:authority-effect');
  return issues;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const get = name => {
    const index = args.indexOf(name);
    return index >= 0 && args[index + 1] ? path.resolve(args[index + 1]) : null;
  };
  const requestPath = get('--request');
  const resultPath = get('--result');
  const projectionPath = get('--projection');
  if (!requestPath || !resultPath || !projectionPath) {
    console.error('usage: check_job_application_answer_projection.mjs --request <request.json> --result <result.json> --projection <projection.json>');
    process.exitCode = 2;
  } else {
    const issues = checkJobApplicationAnswerProjection({
      request: load(requestPath),
      result: load(resultPath),
      projection: load(projectionPath),
    });
    if (issues.length) {
      for (const issue of issues) console.error(`- ${issue}`);
      process.exitCode = 1;
    } else console.log('OK job-application answer projection');
  }
}
