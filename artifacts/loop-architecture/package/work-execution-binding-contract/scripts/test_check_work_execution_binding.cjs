#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { checkBinding, computedDigest } = require('./check_work_execution_binding.cjs');

const EXAMPLE = path.resolve(__dirname, '../examples/work-execution-binding.example.json');

function fixture() {
  const value = JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
  value.integrity.bindingDigest = computedDigest(value);
  return value;
}

test('accepts a sanitized top-level worktree delivery binding', () => {
  assert.deepEqual(checkBinding(fixture()), []);
});

test('rejects delegated-child external pull request delivery', () => {
  const value = fixture();
  value.delivery.topologyMode = 'delegated_child';
  value.delivery.parentDeliveryRef = 'delivery:parent';
  value.integrity.bindingDigest = computedDigest(value);
  assert.ok(checkBinding(value).some(finding => finding.id === 'schema'));
});

test('rejects progress notifications to the originating chat', () => {
  const value = fixture();
  value.notificationPolicy.deliverOn = ['hitl_required', 'review_ready', 'completed', 'progress'];
  value.integrity.bindingDigest = computedDigest(value);
  assert.ok(checkBinding(value).some(finding => finding.id === 'notification_boundary'));
});

test('rejects raw prompt material', () => {
  const value = fixture();
  value.instruction.promptBody = 'private prompt';
  value.integrity.bindingDigest = computedDigest(value);
  assert.ok(checkBinding(value).some(finding => finding.id === 'forbidden_content_key'));
});

test('rejects dispatch evidence without a run and task chain', () => {
  const value = fixture();
  value.execution.dispatchRef = 'dispatch:opaque:1';
  value.integrity.bindingDigest = computedDigest(value);
  const ids = new Set(checkBinding(value).map(finding => finding.id));
  assert.ok(ids.has('orchestration_ref_chain'));
  assert.ok(ids.has('dispatch_without_task'));
});

test('rejects a stale integrity digest', () => {
  const value = fixture();
  value.workRevision = 'r3';
  assert.ok(checkBinding(value).some(finding => finding.id === 'integrity_digest_mismatch'));
});
