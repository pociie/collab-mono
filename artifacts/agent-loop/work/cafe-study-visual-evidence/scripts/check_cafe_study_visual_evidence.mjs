#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const owner = path.resolve(here, '..');

const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const refFile = ref => String(ref).split('#', 1)[0];
const portable = ref =>
  typeof ref === 'string' &&
  ref.length > 0 &&
  !ref.startsWith('/') &&
  !ref.startsWith('~') &&
  !ref.startsWith('file:') &&
  !ref.includes('\\') &&
  !refFile(ref).split('/').includes('..');

const forbiddenKeys = new Set([
  'prompt',
  'promptBody',
  'messages',
  'privateReasoning',
  'credentials',
  'runtimeHandle',
  'sessionHandle',
  'transcript',
  'cookie',
]);

function containsForbiddenKey(value) {
  if (Array.isArray(value)) return value.some(containsForbiddenKey);
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(
    ([key, item]) => forbiddenKeys.has(key) || containsForbiddenKey(item),
  );
}

function schemaIssues(schemaPath, value, label) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(load(schemaPath));
  if (validate(value)) return [];
  return (validate.errors || []).map(
    error => `${label}:schema:${error.instancePath || '$'}:${error.keyword}`,
  );
}

export function checkRecords({ chronology, outcome, rubric, checkRefs = true }) {
  const issues = [
    ...schemaIssues(
      path.join(owner, 'schemas/cafe-study-work-evolution.schema.json'),
      chronology,
      'chronology',
    ),
    ...schemaIssues(
      path.join(owner, 'schemas/cafe-study-visual-evidence.schema.json'),
      outcome,
      'outcome',
    ),
  ];

  const events = chronology.events || [];
  const sequences = events.map(event => event.sequence);
  const eventIds = events.map(event => event.id);
  if (new Set(sequences).size !== sequences.length || new Set(eventIds).size !== eventIds.length)
    issues.push('chronology:duplicate-sequence-or-id');
  if (sequences.some((sequence, index) => sequence !== index + 1))
    issues.push('chronology:not-contiguous-and-ordered');
  const seen = new Set();
  for (const event of events) {
    for (const prior of event.supersedes || [])
      if (!seen.has(prior)) issues.push(`chronology:invalid-supersession:${event.id}:${prior}`);
    seen.add(event.id);
  }
  if (containsForbiddenKey(chronology) || containsForbiddenKey(outcome))
    issues.push('privacy:forbidden-runtime-field');

  const expectedOrder = ['mandatory', 'qualifying', 'comparative', 'observational'];
  if (JSON.stringify(rubric.decisionOrder) !== JSON.stringify(expectedOrder))
    issues.push('rubric:decision-order');
  const weights = (rubric.comparativeCriteria || []).map(item => item.weight);
  if (
    !weights.length ||
    weights.some(weight => !Number.isFinite(weight)) ||
    weights.reduce((a, b) => a + b, 0) !== 100
  )
    issues.push('rubric:comparative-weights');
  if ((rubric.observationalCriteria || []).some(item => item.scoreContribution !== 0))
    issues.push('rubric:observational-score-leak');
  if ((rubric.mandatoryCriteria || []).some(item => 'weight' in item))
    issues.push('rubric:mandatory-weight-leak');

  const current = chronology.currentConstraintSnapshot || {};
  const summary = outcome.summary || {};
  if (!(current.minimumInspectedImages > 50)) issues.push('task-bound:not-materially-over-fifty');
  if (summary.inspectedImageCount < current.minimumInspectedImages)
    issues.push('outcome:inspected-image-floor');
  if (summary.selectedVenueCount !== current.resultCount) issues.push('outcome:result-count');
  if (summary.admittedImageCount > summary.inspectedImageCount)
    issues.push('outcome:admitted-exceeds-inspected');
  if (summary.reviewCount !== 0 || outcome.sourcePolicy?.reviewsUsed !== false)
    issues.push('outcome:review-source-leak');
  if (outcome.sourcePolicy?.externalRatingsUsed !== false)
    issues.push('outcome:external-rating-leak');
  if (JSON.stringify(current.roleSeparation) !== JSON.stringify(rubric.roleBoundary))
    issues.push('task-bound:role-boundary-drift');

  if (checkRefs) {
    const refs = (chronology.artifactResponsibilityProjection || []).flatMap(
      item => item.refs || [],
    );
    for (const ref of refs) {
      if (!portable(ref) || !fs.existsSync(path.join(root, refFile(ref))))
        issues.push(`reference:missing-or-nonportable:${ref}`);
    }
    for (const ref of Object.values(outcome.outcomeRefs || {})) {
      if (!portable(ref) || !fs.existsSync(path.join(root, refFile(ref))))
        issues.push(`outcome-reference:missing-or-nonportable:${ref}`);
    }

    const manifestPath = path.join(root, refFile(outcome.outcomeRefs?.manifest));
    const evaluationPath = path.join(root, refFile(outcome.outcomeRefs?.evaluation));
    if (fs.existsSync(manifestPath) && fs.existsSync(evaluationPath)) {
      const manifest = load(manifestPath);
      const evaluation = load(evaluationPath);
      const manifestVenues = manifest.venues || manifest.places || [];
      const inspectedImageCount = manifestVenues.reduce(
        (total, place) => total + (place.images || []).length,
        0,
      );
      const observed = evaluation.summary || {};
      const comparisons = [
        ['candidate-count', summary.candidateCount, manifestVenues.length],
        ['inspected-image-count', summary.inspectedImageCount, inspectedImageCount],
        [
          'evaluated-image-count',
          summary.inspectedImageCount,
          observed.visuallyEvaluatedImageCount,
        ],
        ['admitted-image-count', summary.admittedImageCount, observed.acceptedImageCount],
        ['selected-venue-count', summary.selectedVenueCount, observed.selectedVenueCount],
        ['result-array-count', summary.selectedVenueCount, (evaluation.results || []).length],
        ['review-count', summary.reviewCount, observed.reviewCount],
      ];
      for (const [id, projected, actual] of comparisons)
        if (projected !== actual) issues.push(`runtime-projection:${id}:${projected}:${actual}`);
      if (
        evaluation.sourcePolicy?.reviewsUsed !== false ||
        evaluation.sourcePolicy?.externalSourcesUsed !== false
      )
        issues.push('runtime-projection:prohibited-source-use');
    }
  }

  return [...new Set(issues)].sort();
}

function argValue(name, fallback) {
  const index = process.argv.indexOf(name);
  return index < 0 ? fallback : process.argv[index + 1];
}

function main() {
  const chronologyPath = path.resolve(
    argValue('--chronology', path.join(owner, 'examples/cafe-study-work-evolution.example.json')),
  );
  const outcomePath = path.resolve(
    argValue('--outcome', path.join(owner, 'examples/current-work-outcome.example.json')),
  );
  const rubricPath = path.resolve(
    argValue('--rubric', path.join(owner, 'vocabularies/cafe-study-visual-rubric.profile.json')),
  );
  const issues = checkRecords({
    chronology: load(chronologyPath),
    outcome: load(outcomePath),
    rubric: load(rubricPath),
    checkRefs: !process.argv.includes('--skip-ref-check'),
  });
  const result = {
    valid: issues.length === 0,
    authorityEffect: 'none',
    chronology: path.relative(root, chronologyPath),
    outcome: path.relative(root, outcomePath),
    rubric: path.relative(root, rubricPath),
    issues,
  };
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (issues.length) console.error(issues.join('\n'));
  else console.log('Cafe study visual evidence check passed');
  process.exitCode = issues.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
