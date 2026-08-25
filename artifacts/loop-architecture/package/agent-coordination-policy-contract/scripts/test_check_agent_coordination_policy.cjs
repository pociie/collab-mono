#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { check } = require('./check_agent_coordination_policy.cjs');

const EXAMPLE = path.resolve(__dirname, '../examples/agent-coordination-policy.example.json');

function fixture() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

test('canonical report-only coordination policy passes', () => {
  assert.deepEqual(check(fixture()), []);
});

test('unknown participant and duplicate-unsafe delivery fail closed', () => {
  const record = fixture();
  record.communication.channels[0].recipientRefs.push('unknown-worker');
  record.communication.channels[0].idempotencyRequired = false;
  const codes = new Set(check(record).map(item => item.code));
  assert(codes.has('unknown_channel_participant'));
  assert(codes.has('at_least_once_without_idempotency'));
});

test('majority cannot silently replace evidence adjudication safeguards', () => {
  const record = fixture();
  record.agreement.mechanism = 'quorum_with_veto';
  record.agreement.aggregationRule = 'quorum';
  record.agreement.quorum = { minimumParticipation: 2, minimumApproval: 2 };
  record.agreement.tiePolicy = 'stop';
  const codes = new Set(check(record).map(item => item.code));
  assert(codes.has('agreement_participant_count'));
  assert(codes.has('quorum_tie_policy_invalid'));
});

test('full-context fanout, transcript retention, and missing outcome joins fail', () => {
  const record = fixture();
  record.contextEconomics.fullContextFanout = true;
  record.contextEconomics.rawTranscriptRetention = true;
  record.contextEconomics.exactOutcomeJoinRequired = false;
  assert(check(record).some(item => item.code === 'context_economics_boundary_invalid'));
});

test('agreement and checker success cannot widen authority', () => {
  const record = fixture();
  record.authorityEffect = 'candidate_acceptance';
  assert(check(record).some(item => item.code === 'authority_boundary_invalid'));
});
