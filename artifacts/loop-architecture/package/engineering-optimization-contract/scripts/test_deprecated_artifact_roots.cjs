#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { evaluate, sha256 } = require('./check_deprecated_artifact_roots.cjs');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'deprecated-artifact-root-'));
const frozen = 'artifacts/review/frozen.json';
const consumer = 'docs/consumer.md';
const outbound = 'docs/target.md';
fs.mkdirSync(path.dirname(path.join(root, frozen)), { recursive: true });
fs.mkdirSync(path.dirname(path.join(root, consumer)), { recursive: true });
fs.writeFileSync(path.join(root, frozen), `{"ref":"${outbound}"}\n`);
fs.writeFileSync(path.join(root, consumer), `${frozen}\n`);
fs.writeFileSync(path.join(root, outbound), 'target\n');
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
          digest: sha256(`{"ref":"${outbound}"}\n`),
          inboundConsumerRefs: [consumer],
          outboundRefs: [{ ref: outbound, state: 'present' }],
        },
      ],
    },
  ],
};

assert.deepEqual(evaluate(root, baseline), []);
const omittedInbound = JSON.parse(JSON.stringify(baseline));
omittedInbound.roots[0].entries[0].inboundConsumerRefs = [];
assert(
  evaluate(root, omittedInbound).some(item => item.id === 'DAR-INBOUND-OMITTED-001'),
  'an omitted discovered consumer must fail exact reference equality',
);
const omittedOutbound = JSON.parse(JSON.stringify(baseline));
omittedOutbound.roots[0].entries[0].outboundRefs = [];
assert(
  evaluate(root, omittedOutbound).some(item => item.id === 'DAR-OUTBOUND-OMITTED-001'),
  'an omitted discovered outbound reference must fail exact reference equality',
);
fs.writeFileSync(path.join(root, 'artifacts/review/new.json'), '{}\n');
assert(evaluate(root, baseline).some(item => item.id === 'DAR-NEW-WRITE-001'));
fs.rmSync(path.join(root, 'artifacts/review/new.json'));
fs.writeFileSync(path.join(root, frozen), '{"changed":true}\n');
assert(evaluate(root, baseline).some(item => item.id === 'DAR-MODIFIED-001'));

const retiredRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'retired-artifact-root-'));
const destination = 'docs/report/topic/evidence.json';
const canonicalOutbound = 'docs/report/topic/evidence.sha256';
fs.mkdirSync(path.dirname(path.join(retiredRoot, destination)), { recursive: true });
fs.writeFileSync(path.join(retiredRoot, destination), '{"preserved":true}\n');
fs.writeFileSync(path.join(retiredRoot, canonicalOutbound), 'digest\n');
const retired = {
  kind: 'deprecated-artifact-root-baseline/v2',
  status: 'report_only',
  authorityEffect: 'none',
  roots: [
    {
      rootRef: 'artifacts/review',
      writePolicy: 'retired_absent_no_recreation',
      entries: [
        {
          path: frozen,
          digest: sha256('{"preserved":true}\n'),
          canonicalDestination: destination,
          destinationDigest: sha256('{"preserved":true}\n'),
          outboundRefs: [
            {
              ref: 'artifacts/review/frozen.sha256',
              state: 'relocated',
              canonicalRef: canonicalOutbound,
            },
          ],
        },
      ],
    },
  ],
};
assert.deepEqual(evaluate(retiredRoot, retired), []);
const forgedHistoricalState = JSON.parse(JSON.stringify(retired));
forgedHistoricalState.roots[0].entries[0].outboundRefs[0].state = 'present';
assert(
  evaluate(retiredRoot, forgedHistoricalState).some(item => item.id === 'DAR-HISTORICAL-STATE-001'),
  'retired outbound ref must not be resealed as present',
);
fs.rmSync(path.join(retiredRoot, canonicalOutbound));
assert(
  evaluate(retiredRoot, retired).some(item => item.id === 'DAR-HISTORICAL-STATE-001'),
  'relocated outbound with stale/missing canonical target must fail',
);
fs.writeFileSync(path.join(retiredRoot, canonicalOutbound), 'digest\n');
fs.mkdirSync(path.join(retiredRoot, 'artifacts/review'), { recursive: true });
assert(evaluate(retiredRoot, retired).some(item => item.id === 'DAR-ROOT-RECREATED-001'));
fs.rmSync(path.join(retiredRoot, 'artifacts/review'), { recursive: true });
fs.writeFileSync(path.join(retiredRoot, destination), '{"changed":true}\n');
assert(evaluate(retiredRoot, retired).some(item => item.id === 'DAR-CONTENT-PARITY-001'));
fs.rmSync(root, { recursive: true, force: true });
fs.rmSync(retiredRoot, { recursive: true, force: true });
process.stdout.write('deprecated artifact root tests passed\n');
