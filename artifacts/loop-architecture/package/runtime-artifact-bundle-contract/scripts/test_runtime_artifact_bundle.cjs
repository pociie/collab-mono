'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { checkManifest, computedDigest } = require('./check_runtime_artifact_bundle.cjs');
const { materializeRequest } = require('./materialize_runtime_artifact_bundle.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const REQUEST = path.join(PACKAGE, 'examples/materialization-request.example.json');

function loadJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function redigest(manifest) {
  manifest.integrity.manifestDigest = computedDigest(manifest);
  return manifest;
}

function withTemporaryRepository(callback) {
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'runtime-artifact-bundle-'));
  try {
    const request = clone(loadJson(REQUEST));
    const sourceBlueprint = path.join(
      REPOSITORY_ROOT,
      'artifacts/loop-architecture/package/dynamic-loop-composition-contract/examples/dynamic-loop-blueprint.example.json',
    );
    const localBlueprint = path.join(
      temporaryRoot,
      'artifacts/loop-architecture/package/dynamic-loop-composition-contract/examples/dynamic-loop-blueprint.example.json',
    );
    fs.mkdirSync(path.dirname(localBlueprint), { recursive: true });
    fs.copyFileSync(sourceBlueprint, localBlueprint);
    const sourceBinding = path.join(
      REPOSITORY_ROOT,
      'artifacts/loop-architecture/package/work-execution-binding-contract/examples/work-execution-binding.example.json',
    );
    const localBinding = path.join(
      temporaryRoot,
      'artifacts/loop-architecture/package/work-execution-binding-contract/examples/work-execution-binding.example.json',
    );
    fs.mkdirSync(path.dirname(localBinding), { recursive: true });
    fs.copyFileSync(sourceBinding, localBinding);
    return callback(temporaryRoot, request);
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
}

test('example request materializes an accepted bundle', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = materializeRequest(request, output, temporaryRoot);
    assert.deepEqual(checkManifest(manifest), []);
    assert.equal(fs.existsSync(path.join(output, 'manifest.json')), true);
    assert.equal(manifest.artifacts.length, 6);
  });
});

test('settled bundle rejects active terminal resources', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = clone(materializeRequest(request, output, temporaryRoot));
    manifest.lifecycle.terminalResources.activeCount = 1;
    redigest(manifest);
    assert.ok(
      checkManifest(manifest).some(finding => finding.id === 'settled_bundle_has_active_resources'),
    );
  });
});

test('dynamic component cannot point at reusable source', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = clone(materializeRequest(request, output, temporaryRoot));
    manifest.composition.loopEntries[0].ref = 'artifacts/agent-loop/example/loop.yaml';
    redigest(manifest);
    assert.ok(
      checkManifest(manifest).some(finding => finding.id === 'dynamic_component_artifact_missing'),
    );
  });
});

test('materializer rejects prohibited sensitive keys', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const selection = request.documents.find(document => document.role === 'composition_selection');
    selection.payload.rawPrompt = 'do not retain';
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    assert.throws(
      () => materializeRequest(request, output, temporaryRoot),
      /prohibited in a sanitized artifact/,
    );
  });
});

test('artifact rejects a producer missing from the execution trace', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = clone(materializeRequest(request, output, temporaryRoot));
    manifest.artifacts[0].producerRef = 'assignment:untracked';
    redigest(manifest);
    assert.ok(
      checkManifest(manifest).some(finding => finding.id === 'artifact_producer_trace_mismatch'),
    );
  });
});

test('assignment rejects a branch that does not match its worktree', () => {
  withTemporaryRepository((temporaryRoot, request) => {
    const output = path.join(
      temporaryRoot,
      '.collab/artifacts/runtime-loop-agent-artifacts/example-run',
    );
    const manifest = clone(materializeRequest(request, output, temporaryRoot));
    manifest.executionTrace.assignments[0].branchRef = 'refs/heads/unrelated';
    redigest(manifest);
    assert.ok(
      checkManifest(manifest).some(finding => finding.id === 'assignment_worktree_branch_mismatch'),
    );
  });
});
