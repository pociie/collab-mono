#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { evaluate, sha256 } = require('./check_deprecated_artifact_roots.cjs');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'deprecated-artifact-root-'));
const frozen = 'artifacts/review/frozen.json';
fs.mkdirSync(path.dirname(path.join(root, frozen)), { recursive: true });
fs.writeFileSync(path.join(root, frozen), '{}\n');
const baseline = {
  kind: 'deprecated-artifact-root-baseline/v1',
  status: 'report_only',
  authorityEffect: 'none',
  roots: [
    {
      rootRef: 'artifacts/review',
      entries: [
        {
          path: frozen,
          digest: sha256('{}\n'),
          inboundConsumerRefs: [],
          outboundRefs: [],
        },
      ],
    },
  ],
};

assert.deepEqual(evaluate(root, baseline), []);
fs.writeFileSync(path.join(root, 'artifacts/review/new.json'), '{}\n');
assert(evaluate(root, baseline).some(item => item.id === 'DAR-NEW-WRITE-001'));
fs.rmSync(path.join(root, 'artifacts/review/new.json'));
fs.writeFileSync(path.join(root, frozen), '{"changed":true}\n');
assert(evaluate(root, baseline).some(item => item.id === 'DAR-MODIFIED-001'));
fs.rmSync(root, { recursive: true, force: true });
process.stdout.write('deprecated artifact root tests passed\n');
