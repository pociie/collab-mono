#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');
const OUTPUT_PATH = path.join(
  PACKAGE_ROOT,
  'examples/artifact-operation-historical-corpus.current.json',
);
const SNAPSHOT_PATH = path.join(PACKAGE_ROOT, 'examples/artifact-portfolio.current.snapshot.json');
const LABEL_GUIDE_PATH = path.join(
  PACKAGE_ROOT,
  'vocabularies/artifact-operation-label-guide.json',
);
const LABEL_GUIDE_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-operation-label-guide.json';
const SIGNAL_KEYS = [
  'mandatoryComplete',
  'qualifyingComplete',
  'independentValidation',
  'reuseExhausted',
  'stableGap',
  'sameIdentity',
  'consumerClosure',
  'mixedResponsibilities',
  'disjointConsumers',
  'semanticOverlap',
  'repeatedComposition',
  'compatibleLifecycle',
  'superseded',
  'alreadyRetired',
  'zeroActiveConsumers',
  'retentionReady',
  'noChangePreferred',
];

function sha256(buffer) {
  return `sha256:${crypto.createHash('sha256').update(buffer).digest('hex')}`;
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map(key => [key, stable(value[key])]),
  );
}

function canonicalDigest(value, omittedKey) {
  const copy = JSON.parse(JSON.stringify(value));
  delete copy[omittedKey];
  return sha256(Buffer.from(JSON.stringify(stable(copy))));
}

function parseHistory(limit, revision = 'HEAD') {
  if (!/^(HEAD|[0-9a-f]{40})$/.test(revision)) {
    throw new Error(`invalid history revision ${revision}`);
  }
  const output = execFileSync(
    'git',
    [
      'log',
      `-n${limit}`,
      '--format=@@@%H%x09%P%x09%ct%x09%aE%x09%s',
      '--name-status',
      '--find-renames',
      revision,
      '--',
      'artifacts',
    ],
    { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  const commits = [];
  let current = null;
  for (const rawLine of output.split('\n')) {
    if (rawLine.startsWith('@@@')) {
      const [hash, parents, timestamp, authorEmail, ...subject] = rawLine.slice(3).split('\t');
      current = {
        hash,
        baseCommit: (parents || '').split(' ')[0] || null,
        timestamp: Number(timestamp),
        candidateAuthorRef: `git-author:${sha256(Buffer.from(authorEmail.trim().toLowerCase())).slice(7)}`,
        subject: subject.join('\t'),
        changes: [],
      };
      commits.push(current);
      continue;
    }
    if (!current || !rawLine.trim()) continue;
    const parts = rawLine.split('\t');
    const status = parts[0];
    if (!/^[AMDR]/.test(status)) continue;
    current.changes.push({ status, paths: parts.slice(1) });
  }
  return commits.filter(commit => commit.baseCommit && commit.changes.length > 0);
}

function findArtifact(snapshot, sourceRef) {
  return snapshot.artifacts.find(
    artifact =>
      sourceRef === artifact.sourceRef ||
      sourceRef === artifact.contentRoot ||
      sourceRef.startsWith(`${artifact.contentRoot}/`),
  );
}

function observedKinds(changes, subjectCount) {
  const kinds = new Set();
  for (const change of changes) {
    if (change.status.startsWith('A')) kinds.add('added_path');
    else if (change.status.startsWith('D')) kinds.add('deleted_path');
    else if (change.status.startsWith('R')) kinds.add('renamed_path');
    else if (change.status.startsWith('M')) kinds.add('modified_path');
  }
  if (subjectCount > 1) kinds.add('multi_artifact_change');
  if (kinds.size === 0) kinds.add('unclassified_change');
  return [...kinds].sort();
}

function buildCorpus(options = {}) {
  const limit = options.limit || 200;
  const snapshot = options.snapshot || JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  const headCommit =
    options.headCommit ||
    execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    }).trim();
  const commits = options.commits || parseHistory(limit, headCommit);
  const cases = [];
  for (const commit of commits) {
    const sourceRefs = [...new Set(commit.changes.flatMap(change => change.paths))].sort();
    const subjects = [
      ...new Map(
        sourceRefs
          .map(sourceRef => findArtifact(snapshot, sourceRef))
          .filter(Boolean)
          .map(artifact => [artifact.artifactId, artifact]),
      ).values(),
    ];
    const materialCandidate =
      commit.changes.some(change => /^[ADR]/.test(change.status)) || subjects.length > 1;
    if (!materialCandidate) continue;
    const classes = [...new Set(subjects.map(subject => subject.componentClass))];
    cases.push({
      caseId: `historical-case:${commit.hash}`,
      baseCommit: commit.baseCommit,
      targetCommit: commit.hash,
      commitTimestamp: commit.timestamp,
      componentClass:
        classes.length === 1 ? classes[0] : classes.length > 1 ? 'mixed' : 'unclassified',
      candidateAuthorRef: commit.candidateAuthorRef,
      subjectArtifactRefs: subjects.map(subject => subject.artifactId).sort(),
      sourceRefs,
      observedChanges: observedKinds(commit.changes, subjects.length),
      requestedOperation: null,
      signals: Object.fromEntries(SIGNAL_KEYS.map(key => [key, null])),
      annotations: [],
      adjudication: {
        status: 'pending',
        groundTruthOperation: null,
        adjudicatorRef: null,
        evidenceRefs: [],
      },
      datasetPartition: 'unassigned',
    });
  }
  const corpus = {
    kind: 'artifact-operation-historical-corpus/v1',
    schemaVersion: 1,
    status: 'candidate_observation',
    authorityEffect: 'none',
    corpusId: 'artifact-operation-history:current-working-tree',
    repositoryRef: 'repository:collab-mono',
    collection: {
      headCommit,
      commitWindow: limit,
      observedCommitCount: commits.length,
      candidateSelectionPolicy: 'git-adr-or-multi-artifact-change/v1',
      partitionPolicy: 'unassigned-until-independent-review/v1',
    },
    labelRubric: {
      ref: LABEL_GUIDE_REF,
      digest: sha256(fs.readFileSync(LABEL_GUIDE_PATH)),
      frozenBeforeReview: false,
    },
    cases,
    limitations: [
      'Git path status and co-change discover review candidates but do not label artifact operations.',
      'Deleted historical identities may not resolve to the current portfolio.',
      'Candidate author identity is a mailmap-aware SHA-256 pseudonym; reviewer identity mapping still requires controlled review custody.',
      'No case may enter replay until label guide, annotations, adjudication, and partition are frozen.',
    ],
    corpusDigest: 'sha256:'.padEnd(71, '0'),
  };
  corpus.corpusDigest = canonicalDigest(corpus, 'corpusDigest');
  return corpus;
}

function parseArgs(argv) {
  const args = { output: OUTPUT_PATH, check: false, limit: 200 };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--output') args.output = path.resolve(argv[++index]);
    else if (argv[index] === '--limit') args.limit = Number(argv[++index]);
    else if (argv[index] === '--check') args.check = true;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.check) {
    if (!fs.existsSync(args.output)) {
      process.stderr.write(`artifact historical candidate corpus is stale: ${args.output}\n`);
      process.exitCode = 1;
      return;
    }
    const committed = JSON.parse(fs.readFileSync(args.output, 'utf8'));
    const serialized = `${JSON.stringify(
      buildCorpus({
        limit: args.limit,
        headCommit: committed.collection?.headCommit,
      }),
      null,
      2,
    )}\n`;
    if (fs.readFileSync(args.output, 'utf8') !== serialized) {
      process.stderr.write(`artifact historical candidate corpus is stale: ${args.output}\n`);
      process.exitCode = 1;
      return;
    }
    process.stdout.write(`artifact historical candidate corpus is current: ${args.output}\n`);
    return;
  }
  const serialized = `${JSON.stringify(buildCorpus({ limit: args.limit }), null, 2)}\n`;
  fs.mkdirSync(path.dirname(args.output), { recursive: true });
  fs.writeFileSync(args.output, serialized);
  process.stdout.write(`wrote ${args.output}\n`);
}

if (require.main === module) main();

module.exports = {
  LABEL_GUIDE_PATH,
  OUTPUT_PATH,
  SIGNAL_KEYS,
  buildCorpus,
  canonicalDigest,
  parseHistory,
};
