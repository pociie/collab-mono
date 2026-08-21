#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const DEFAULT_BASELINE = path.join(
  PACKAGE_ROOT,
  'vocabularies/deprecated-artifact-root-baseline.json',
);

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function filesBelow(root, directory) {
  const absolute = path.join(root, directory);
  if (!fs.existsSync(absolute)) return [];
  const result = [];
  const visit = current => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const child = path.join(current, entry.name);
      if (entry.isDirectory()) visit(child);
      if (entry.isFile()) result.push(path.relative(root, child).split(path.sep).join('/'));
    }
  };
  visit(absolute);
  return result.sort();
}

function evaluate(repoRoot, baseline) {
  const findings = [];
  if (
    baseline.kind !== 'deprecated-artifact-root-baseline/v1' ||
    baseline.status !== 'report_only' ||
    baseline.authorityEffect !== 'none'
  ) {
    return [{ id: 'DAR-BASELINE-001', reason: 'baseline envelope is not report-only v1' }];
  }

  for (const root of baseline.roots || []) {
    const declared = new Map((root.entries || []).map(entry => [entry.path, entry]));
    for (const relative of filesBelow(repoRoot, root.rootRef)) {
      if (!declared.has(relative)) {
        findings.push({
          id: 'DAR-NEW-WRITE-001',
          path: relative,
          reason: 'undeclared file in frozen root',
        });
      }
    }
    for (const [relative, entry] of declared) {
      const absolute = path.join(repoRoot, relative);
      if (!fs.existsSync(absolute)) {
        findings.push({
          id: 'DAR-MISSING-001',
          path: relative,
          reason: 'frozen source is missing',
        });
        continue;
      }
      if (sha256(fs.readFileSync(absolute)) !== entry.digest) {
        findings.push({
          id: 'DAR-MODIFIED-001',
          path: relative,
          reason: 'frozen source digest changed',
        });
      }
      for (const ref of entry.inboundConsumerRefs || []) {
        if (!fs.existsSync(path.join(repoRoot, ref))) {
          findings.push({
            id: 'DAR-CONSUMER-001',
            path: relative,
            ref,
            reason: 'declared consumer is missing',
          });
        }
      }
      for (const outbound of entry.outboundRefs || []) {
        const state = fs.existsSync(path.join(repoRoot, outbound.ref)) ? 'present' : 'missing';
        if (state !== outbound.state) {
          findings.push({
            id: 'DAR-OUTBOUND-001',
            path: relative,
            ref: outbound.ref,
            reason: `expected ${outbound.state}; observed ${state}`,
          });
        }
      }
    }
  }
  return findings;
}

function main() {
  const args = process.argv.slice(2);
  const rootIndex = args.indexOf('--root');
  const baselineIndex = args.indexOf('--baseline');
  const pretty = args.includes('--pretty');
  const repoRoot =
    rootIndex >= 0 ? path.resolve(args[rootIndex + 1]) : path.resolve(PACKAGE_ROOT, '../../../..');
  const baselinePath =
    baselineIndex >= 0 ? path.resolve(args[baselineIndex + 1]) : DEFAULT_BASELINE;
  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
  const findings = evaluate(repoRoot, baseline);
  const result = {
    kind: 'deprecated-artifact-root-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsFrozenBaseline: findings.length === 0,
    findings,
  };
  process.stdout.write(`${JSON.stringify(result, null, pretty ? 2 : 0)}\n`);
  process.exitCode = findings.length === 0 ? 0 : 1;
}

if (require.main === module) main();

module.exports = { evaluate, filesBelow, sha256 };
