#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE_ROOT = path.resolve(__dirname, '..');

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

function repositoryFiles(root) {
  try {
    return require('node:child_process')
      .execFileSync('git', ['ls-files', '-z'], {
        cwd: root,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      .toString('utf8')
      .split('\0')
      .filter(Boolean)
      .sort();
  } catch {
    return filesBelow(root, '.');
  }
}

function readableText(root, relative) {
  try {
    return fs.readFileSync(path.join(root, relative), 'utf8');
  } catch {
    return null;
  }
}

function referencedPaths(source, content, candidates) {
  const result = new Set();
  for (const candidate of candidates) {
    if (candidate !== source && content.includes(candidate)) result.add(candidate);
  }
  const markdownLinks = content.matchAll(/\]\(<?([^)>#?]+)(?:[?#][^>]*)?>?\)/g);
  for (const match of markdownLinks) {
    const target = match[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue;
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(source), target));
    if (candidates.includes(resolved) && resolved !== source) result.add(resolved);
  }
  return [...result].sort();
}

function referenceInventory(repoRoot, baseline) {
  const excluded = new Set([
    'artifacts/agent-loop/improvement/engineering-optimization/examples/deprecated-artifact-root-baseline.example.json',
  ]);
  const declaredOutboundRefs = (baseline.roots || []).flatMap(root =>
    (root.entries || []).flatMap(entry => (entry.outboundRefs || []).map(item => item.ref)),
  );
  const candidates = [
    ...new Set([
      ...repositoryFiles(repoRoot).filter(relative => !excluded.has(relative)),
      ...declaredOutboundRefs,
    ]),
  ].sort();
  const contents = new Map(
    candidates
      .map(relative => [relative, readableText(repoRoot, relative)])
      .filter(([, text]) => text !== null),
  );
  const result = [];
  for (const root of baseline.roots || []) {
    for (const entry of root.entries || []) {
      const inbound = [];
      for (const [source, content] of contents) {
        if (source === entry.path) continue;
        if (referencedPaths(source, content, [entry.path]).includes(entry.path))
          inbound.push(source);
      }
      const sourceContent = contents.get(entry.path) ?? readableText(repoRoot, entry.path) ?? '';
      const outbound = referencedPaths(entry.path, sourceContent, candidates);
      result.push({
        path: entry.path,
        inboundConsumerRefs: inbound.sort(),
        outboundRefs: outbound,
        outboundReferenceSet: {
          count: outbound.length,
          digest: sha256(outbound.join('\0')),
        },
      });
    }
  }
  return result;
}

function setDifference(left, right) {
  const rightSet = new Set(right);
  return left.filter(item => !rightSet.has(item));
}

function evaluate(repoRoot, baseline) {
  const findings = [];
  if (
    !['deprecated-artifact-root-baseline/v1', 'deprecated-artifact-root-baseline/v2'].includes(
      baseline.kind,
    ) ||
    baseline.status !== 'report_only' ||
    baseline.authorityEffect !== 'none'
  ) {
    return [{ id: 'DAR-BASELINE-001', reason: 'baseline envelope is not report-only v1' }];
  }

  if (baseline.kind === 'deprecated-artifact-root-baseline/v2') {
    const destinations = new Set();
    const allowedHistoricalPrefixes = [
      'docs/plan/',
      'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/',
      'artifacts/agent-loop/improvement/engineering-optimization/examples/deprecated-artifact-root-baseline.example.json',
      'artifacts/agent-loop/meta/loop-architecture-requirement-realization/semantic-rule-responsibility/examples/',
      'artifacts/loop-architecture/registry/by-admission.md',
      'artifacts/agent-loop/document/documentation-surface/vocabularies/documentation-surface-policy.json',
      'docs/report/project-knowledge-operation/review-evidence/',
    ];
    const repository = repositoryFiles(repoRoot);
    const textByRef = new Map(
      repository
        .filter(ref => !allowedHistoricalPrefixes.some(prefix => ref.startsWith(prefix)))
        .map(ref => [ref, readableText(repoRoot, ref)])
        .filter(([, text]) => text !== null),
    );
    for (const root of baseline.roots || []) {
      if (root.writePolicy !== 'retired_absent_no_recreation') {
        findings.push({
          id: 'DAR-POLICY-001',
          path: root.rootRef,
          reason: 'retired root must use the absent no-recreation policy',
        });
      }
      if (fs.existsSync(path.join(repoRoot, root.rootRef))) {
        findings.push({
          id: 'DAR-ROOT-RECREATED-001',
          path: root.rootRef,
          reason: 'retired root exists, including as an empty directory',
        });
      }
      for (const entry of root.entries || []) {
        if (fs.existsSync(path.join(repoRoot, entry.path))) {
          findings.push({
            id: 'DAR-DUAL-WRITE-001',
            path: entry.path,
            reason: 'legacy source exists after one-way relocation',
          });
        }
        if (!entry.canonicalDestination || destinations.has(entry.canonicalDestination)) {
          findings.push({
            id: 'DAR-DESTINATION-IDENTITY-001',
            path: entry.path,
            reason: 'canonical destination is missing or duplicated',
          });
          continue;
        }
        destinations.add(entry.canonicalDestination);
        const destination = path.join(repoRoot, entry.canonicalDestination);
        if (!fs.existsSync(destination)) {
          findings.push({
            id: 'DAR-DESTINATION-MISSING-001',
            path: entry.canonicalDestination,
            reason: 'canonical relocation destination is missing',
          });
        } else {
          const digest = sha256(fs.readFileSync(destination));
          if (digest !== entry.digest || digest !== entry.destinationDigest) {
            findings.push({
              id: 'DAR-CONTENT-PARITY-001',
              path: entry.canonicalDestination,
              reason: 'canonical destination does not preserve the source digest',
            });
          }
        }
        for (const [ref, text] of textByRef) {
          if (text.includes(entry.path)) {
            findings.push({
              id: 'DAR-LIVE-CONSUMER-001',
              path: entry.path,
              ref,
              reason: 'live consumer still targets the retired exact path',
            });
          }
        }
        for (const outbound of entry.outboundRefs || []) {
          const legacyPresent = fs.existsSync(path.join(repoRoot, outbound.ref));
          if (outbound.ref.startsWith(`${root.rootRef}/`) && outbound.state === 'present') {
            findings.push({
              id: 'DAR-HISTORICAL-STATE-001',
              path: entry.path,
              ref: outbound.ref,
              reason: 'retired-root outbound reference cannot remain declared present',
            });
          }
          if (outbound.state === 'relocated') {
            if (
              legacyPresent ||
              !outbound.canonicalRef ||
              !fs.existsSync(path.join(repoRoot, outbound.canonicalRef))
            ) {
              findings.push({
                id: 'DAR-HISTORICAL-STATE-001',
                path: entry.path,
                ref: outbound.ref,
                reason:
                  'relocated outbound must have an absent legacy ref and present canonical ref',
              });
            }
          } else if (outbound.state === 'present' && !legacyPresent) {
            findings.push({
              id: 'DAR-OUTBOUND-001',
              path: entry.path,
              ref: outbound.ref,
              reason: 'declared present outbound reference is missing',
            });
          } else if (outbound.state === 'missing' && legacyPresent) {
            findings.push({
              id: 'DAR-OUTBOUND-001',
              path: entry.path,
              ref: outbound.ref,
              reason: 'declared missing outbound reference is present',
            });
          } else if (!['relocated', 'present', 'missing'].includes(outbound.state)) {
            findings.push({
              id: 'DAR-HISTORICAL-STATE-001',
              path: entry.path,
              ref: outbound.ref,
              reason: 'outbound reference state is not recognized',
            });
          }
        }
      }
    }
    return findings;
  }

  const discovered = new Map(referenceInventory(repoRoot, baseline).map(item => [item.path, item]));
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
      const inventory = discovered.get(relative) || {
        inboundConsumerRefs: [],
        outboundRefs: [],
        outboundReferenceSet: { count: 0, digest: sha256('') },
      };
      const declaredInbound = [...(entry.inboundConsumerRefs || [])].sort();
      for (const ref of setDifference(inventory.inboundConsumerRefs, declaredInbound)) {
        findings.push({
          id: 'DAR-INBOUND-OMITTED-001',
          path: relative,
          ref,
          reason: 'discovered inbound consumer is omitted from the frozen inventory',
        });
      }
      for (const ref of setDifference(declaredInbound, inventory.inboundConsumerRefs)) {
        findings.push({
          id: 'DAR-INBOUND-EXTRA-001',
          path: relative,
          ref,
          reason: 'declared inbound consumer is not present in the source snapshot',
        });
      }
      const declaredOutbound = (entry.outboundRefs || []).map(item => item.ref).sort();
      if (entry.outboundReferenceSet) {
        if (
          entry.outboundReferenceSet.count !== inventory.outboundReferenceSet.count ||
          entry.outboundReferenceSet.digest !== inventory.outboundReferenceSet.digest
        ) {
          findings.push({
            id: 'DAR-OUTBOUND-SET-001',
            path: relative,
            reason: 'discovered outbound reference set does not equal the frozen count and digest',
          });
        }
      } else {
        for (const ref of setDifference(inventory.outboundRefs, declaredOutbound)) {
          findings.push({
            id: 'DAR-OUTBOUND-OMITTED-001',
            path: relative,
            ref,
            reason: 'discovered outbound reference is omitted from the frozen inventory',
          });
        }
        for (const ref of setDifference(declaredOutbound, inventory.outboundRefs)) {
          findings.push({
            id: 'DAR-OUTBOUND-EXTRA-001',
            path: relative,
            ref,
            reason: 'declared outbound reference is not present in the frozen source',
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
  if (baselineIndex < 0 || !args[baselineIndex + 1]) {
    process.stderr.write(
      '--baseline is required; select an explicit example, record, or runtime evidence packet\n',
    );
    process.exitCode = 2;
    return;
  }
  const repoRoot =
    rootIndex >= 0 ? path.resolve(args[rootIndex + 1]) : path.resolve(PACKAGE_ROOT, '../../../..');
  const baselinePath = path.resolve(args[baselineIndex + 1]);
  const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
  const findings = evaluate(repoRoot, baseline);
  const references = referenceInventory(repoRoot, baseline);
  const result = {
    kind: 'deprecated-artifact-root-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsFrozenBaseline: findings.length === 0,
    findings,
    references,
  };
  process.stdout.write(`${JSON.stringify(result, null, pretty ? 2 : 0)}\n`);
  process.exitCode = findings.length === 0 ? 0 : 1;
}

if (require.main === module) main();

module.exports = { evaluate, filesBelow, referenceInventory, referencedPaths, sha256 };
