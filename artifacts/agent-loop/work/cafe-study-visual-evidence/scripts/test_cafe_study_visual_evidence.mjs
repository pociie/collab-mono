#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkRecords } from './check_cafe_study_visual_evidence.mjs';

const owner = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = relative => JSON.parse(fs.readFileSync(path.join(owner, relative), 'utf8'));
const fixtures = () => ({
  chronology: load('examples/cafe-study-work-evolution.example.json'),
  outcome: load('examples/current-work-outcome.example.json'),
  rubric: load('vocabularies/cafe-study-visual-rubric.profile.json'),
  checkRefs: false,
});

test('accepts the chronology-bound current-work projection', () => {
  assert.deepEqual(checkRecords(fixtures()), []);
});

test('rejects observational evidence leaking into preference score', () => {
  const value = fixtures();
  value.rubric.observationalCriteria[0].scoreContribution = 5;
  assert(checkRecords(value).includes('rubric:observational-score-leak'));
});

test('rejects review use and an unchanged low image floor', () => {
  const value = fixtures();
  value.chronology.currentConstraintSnapshot.minimumInspectedImages = 50;
  value.outcome.sourcePolicy.reviewsUsed = true;
  assert(checkRecords(value).includes('task-bound:not-materially-over-fifty'));
  assert(checkRecords(value).includes('outcome:review-source-leak'));
});

test('rejects forward or missing supersession references', () => {
  const value = fixtures();
  value.chronology.events[0].supersedes = ['future-event'];
  assert(checkRecords(value).some(issue => issue.startsWith('chronology:invalid-supersession:')));
});
