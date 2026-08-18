'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const {
  GitReviewCandidateFingerprint,
  fingerprintEntries,
} = require('./compute_review_candidate_fingerprint.cjs');

test('fingerprint entries sort paths and bind raw content digests', () => {
  const forward = fingerprintEntries([
    { path: 'z.txt', content: Buffer.from('last') },
    { path: 'a.txt', content: Buffer.from('first') },
  ]);
  const reverse = fingerprintEntries([
    { path: 'a.txt', content: Buffer.from('first') },
    { path: 'z.txt', content: Buffer.from('last') },
  ]);
  assert.deepEqual(forward, reverse);
  assert.equal(forward.changedPathCount, 2);
});

test('v1 fingerprint rejects ambiguous newline paths', () => {
  assert.throws(
    () => fingerprintEntries([{ path: 'bad\npath', content: Buffer.from('value') }]),
    /newline-free/u,
  );
});

test('published revision 4 fingerprint is independently reproducible', () => {
  const result = new GitReviewCandidateFingerprint().compute(
    '789a4f3c136fd43a5d2a97c74dca3258dcb87f02',
    '130ddfb646d907547b1e5b90a425cac821a860d6',
  );
  assert.equal(result.changedPathCount, 31);
  assert.equal(
    result.fingerprint,
    'sha256:4b83bb661cfffcb4e6e17c5e522c9607b47fa63486699784dd293665a7db887b',
  );
});
