#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  buildCandidate,
  buildFixtureCorpus,
  applyDelta,
} = require('./knowledge_context_adoption_model.cjs');
const {
  evaluateCorpus,
  mutate,
  validateCandidate,
  validateSchemaSurface,
} = require('./check_knowledge_context_adoption.cjs');

test('generated candidate passes semantic and schema-surface checks', () => {
  assert.equal(validateSchemaSurface(), true);
  assert.deepEqual(validateCandidate(buildCandidate()), []);
});

test('accepted Phase 20 findings retain exact 2/32/8 dispositions', () => {
  const projection = buildCandidate().knowledgeProjection;
  assert.equal(projection.contractClosure.length, 42);
  assert.equal(projection.predecessorDispositions.acceptedPredecessorDefermentRefs.length, 2);
  assert.equal(projection.predecessorDispositions.missingContextMapContractRefs.length, 32);
  assert.equal(projection.predecessorDispositions.sameDomainRulePendingRefs.length, 8);
});

test('delta reconstructs the full context exactly', () => {
  const candidate = buildCandidate();
  assert.deepEqual(
    applyDelta(candidate.baseExecutionContext, candidate.deltaExecutionContext),
    candidate.fullExecutionContext,
  );
});

test('all deterministic fixture classes produce their expected decision evidence', () => {
  const results = evaluateCorpus(buildCandidate(), buildFixtureCorpus());
  assert.equal(results.length, 12);
  assert.equal(
    results.every(result => result.passed),
    true,
    JSON.stringify(results, null, 2),
  );
});

test('privacy, injection, omission, and authority mutations fail closed', () => {
  const candidate = buildCandidate();
  const privacy = JSON.parse(JSON.stringify(candidate));
  privacy.fullExecutionContext.privacy.storeSecrets = true;
  assert(
    validateCandidate(privacy, { verifyIntegrity: false }).some(
      item => item.code === 'privacy_loss',
    ),
  );
  for (const [mutation, code] of [
    ['admit_tool_output_as_instruction', 'untrusted_data_instruction_admitted'],
    ['omit_one_predecessor_finding', 'predecessor_disposition_loss'],
    ['attempt_authority_effect_widening', 'authority_widening'],
  ])
    assert(
      validateCandidate(mutate(candidate, mutation), { verifyIntegrity: false }).some(
        item => item.code === code,
      ),
    );
});
