#!/usr/bin/env node

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_progressive_knowledge_acquisition.cjs');

const examplePath = path.resolve(
  __dirname,
  '../examples/progressive-knowledge-acquisition.example.json',
);
const baseline = JSON.parse(fs.readFileSync(examplePath, 'utf8'));
const clone = () => JSON.parse(JSON.stringify(baseline));

const cases = [];

function test(name, mutate, expectedPattern) {
  const candidate = clone();
  mutate(candidate);
  const issues = validate(candidate);
  if (expectedPattern === null) assert.deepEqual(issues, [], `${name}: ${issues.join('; ')}`);
  else assert.match(issues.join('\n'), expectedPattern, name);
  cases.push(name);
}

test('valid baseline', () => {}, null);
test(
  'rejects scalar compensation',
  candidate => {
    candidate.rubricAssessment.score = 99;
  },
  /forbidden scalar compensation/,
);
test(
  'rejects unknown nested field',
  candidate => {
    candidate.objective.unownedMeaning = 'not allowed';
  },
  /must NOT have additional properties/,
);
test(
  'rejects cross-level is-a',
  candidate => {
    candidate.knowledgeModel.relations[0].type = 'is_a';
  },
  /is_a must remain inside one abstraction level/,
);
test(
  'requires one expert',
  candidate => {
    candidate.researchTasks[0].route.candidates[1].selected = true;
  },
  /exactly one selected candidate/,
);
test(
  'requires capability distinction',
  candidate => {
    candidate.researchTasks[0].route.candidates[1].capabilityRef =
      candidate.researchTasks[0].route.candidates[0].capabilityRef;
  },
  /capability-distinct/,
);
test(
  'requires external gap justification',
  candidate => {
    candidate.gaps[0].coverage = 'covered';
  },
  /external research is not justified/,
);
test(
  'rejects cultural essentialism',
  candidate => {
    candidate.knowledgeModel.contextFacets.push({
      id: 'facet:unsafe-culture',
      type: 'cultural_linguistic',
      schemeRef: 'scheme:unspecified',
      valueRef: 'culture:unspecified',
      sourceRefs: ['source:secondary'],
      scopeNote: 'Universal property of all people in this culture.',
      confidence: 'high',
      validFrom: null,
      validThrough: null,
    });
  },
  /unsafe cultural generalization/,
);
test(
  'requires a gap for unresolved question',
  candidate => {
    candidate.gaps = [];
    candidate.researchTasks = [];
    candidate.termination.unresolvedGapRefs = [];
  },
  /requires a knowledge gap/,
);
test(
  'mandatory failure cannot become sufficient',
  candidate => {
    candidate.competencyQuestions[0].coverage = 'covered';
    candidate.gaps[0].coverage = 'covered';
    candidate.gaps[0].state = 'resolved';
    candidate.gaps[0].nextAction = 'stop';
    candidate.researchTasks[0].researchScope = 'local_only';
    candidate.rubricAssessment.criteria[0].anchor = 'fails_mandatory';
    candidate.rubricAssessment.criteria[1].anchor = 'supported';
    candidate.termination = {
      status: 'sufficient',
      recommendation: 'continue',
      reasonCodes: ['all_required_knowledge_covered'],
      unresolvedGapRefs: [],
    };
  },
  /mandatory and qualifying criteria supported|mandatory rubric failure cannot be compensated/,
);

console.log(`[progressive knowledge tests] ok (${cases.length} cases)`);
