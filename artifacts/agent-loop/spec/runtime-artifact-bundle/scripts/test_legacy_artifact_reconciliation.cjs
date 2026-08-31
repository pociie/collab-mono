#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { check, digestManifest } = require('./check_legacy_artifact_reconciliation.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const INSPECTOR = path.join(__dirname, 'inspect_legacy_artifact_root.cjs');

function inspect(repoRoot, extra = []) {
  const result = spawnSync(
    process.execPath,
    [
      INSPECTOR,
      '--repo-root',
      repoRoot,
      '--source-root',
      '.collab/artifacts/work-example',
      '--work-id',
      'work-example',
      '--run-id',
      'reconciliation-r1',
      '--observed-at',
      '2026-08-23T00:00:00Z',
      '--snapshot-ref',
      'observation:test',
      '--historical-disposition',
      'completed_claim',
      ...extra,
    ],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'legacy-artifact-reconciliation-'));
const root = path.join(temp, '.collab/artifacts/work-example');
fs.mkdirSync(path.join(root, 'phase-00'), { recursive: true });
fs.mkdirSync(path.join(root, 'phase-10'), { recursive: true });
fs.writeFileSync(
  path.join(root, 'phase-00', 'inventory.json'),
  '{"kind":"inventory/v1","integrity":{}}\n',
);
fs.writeFileSync(
  path.join(root, 'phase-00', 'phase-transition.completed.json'),
  '{"state":"completed"}\n',
);
fs.writeFileSync(path.join(root, 'phase-10', 'report.md'), '# report\n');
fs.mkdirSync(path.join(root, 'reconciliation-r0'), { recursive: true });
fs.writeFileSync(path.join(root, 'reconciliation-r0', 'manifest.json'), '{"must":"not recurse"}\n');

const first = inspect(temp);
assert.deepEqual(check(first), []);
assert.equal(first.source.fileCount, 3);
assert.equal(first.source.jsonFileCount, 2);
assert.equal(first.source.lifecycleControlFileCount, 1);
assert.equal(first.source.excludedEntryCount, 1);
assert.equal(first.sanitation.status, 'ready');
assert.equal(first.target.qualification, 'bridge_candidate');
assert.equal(first.propertySummary.topLevelKindCoverageCount, 1);
assert.equal(first.propertySummary.topLevelIntegrityCoverageCount, 1);
assert.ok(first.propertySummary.maximumTopLevelProperties >= 1);
assert.ok(first.propertySummary.maximumJsonBytes >= 1);

const repeat = inspect(temp);
assert.equal(repeat.source.sourceSetDigest, first.source.sourceSetDigest);
assert.equal(repeat.integrity.manifestDigest, first.integrity.manifestDigest);

fs.appendFileSync(path.join(root, 'phase-10', 'report.md'), 'changed\n');
const changed = inspect(temp);
assert.notEqual(changed.source.sourceSetDigest, first.source.sourceSetDigest);

const contentHandle = ['term', '12345678-abcd'].join('_');
const pathHandle = ['term', '87654321-abcd'].join('_');
const machinePath = ['', 'Users', 'example', 'private'].join('/');
fs.writeFileSync(
  path.join(root, 'phase-10', `${pathHandle}.md`),
  `runtime ${contentHandle} and ${machinePath}\n`,
);
const sensitive = inspect(temp);
assert.equal(sensitive.sanitation.status, 'requires_sanitization');
assert.equal(sensitive.target.qualification, 'incompatible');
assert.ok(sensitive.sanitation.findingCounts.terminal_handle > 0);
assert.ok(sensitive.sanitation.findingCounts.machine_local_path > 0);
assert.equal(JSON.stringify(sensitive).includes(contentHandle), false);
assert.equal(JSON.stringify(sensitive).includes(pathHandle), false);
assert.equal(JSON.stringify(sensitive).includes(machinePath), false);
assert.deepEqual(check(sensitive), []);

const forged = structuredClone(first);
forged.source.fileCount += 1;
assert.ok(check(forged).some(item => item.code === 'phase_file_total'));
assert.ok(check(forged).some(item => item.code === 'integrity_mismatch'));

const stale = structuredClone(first);
stale.currentness.currentQualification = 'stale';
stale.integrity.manifestDigest = digestManifest(stale);
assert.ok(check(stale).some(item => item.code === 'stale_invalidator'));

const examplePath = path.join(PACKAGE, 'examples/legacy-artifact-reconciliation.example.json');
const example = JSON.parse(fs.readFileSync(examplePath, 'utf8'));
example.integrity.manifestDigest = digestManifest(example);
assert.deepEqual(check(example), []);

fs.rmSync(temp, { recursive: true, force: true });
process.stdout.write(
  'legacy artifact reconciliation tests: PASS (portable, digest-bound, sanitation-fenced)\n',
);
