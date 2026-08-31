#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const SENSITIVE_PATTERNS = {
  terminal_handle: /term_[0-9a-f]{8,}(?:-[0-9a-f]{4,})*/gi,
  machine_local_path:
    /(?:\/Users\/[A-Za-z0-9._-]+|\/home\/[A-Za-z0-9._-]+|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+)/g,
  email_like: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
};
const LIFECYCLE_CONTROL = /(phase-transition|settlement|replan|revision|authorization|approval)/i;
const FORBIDDEN_ARGUMENT =
  /(?:\/Users\/|\/home\/|[A-Za-z]:\\Users\\|term_[0-9a-f]{8,}|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i;

function fail(message) {
  process.stderr.write(`${message}\n`);
  process.exitCode = 2;
}

function parseArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    if (!key.startsWith('--') || index + 1 >= argv.length)
      throw new Error(`invalid argument: ${key}`);
    result[key.slice(2)] = argv[index + 1];
    index += 1;
  }
  for (const key of [
    'repo-root',
    'source-root',
    'work-id',
    'run-id',
    'observed-at',
    'snapshot-ref',
  ]) {
    if (!result[key]) throw new Error(`--${key} is required`);
  }
  return result;
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function digestManifest(manifest) {
  const copy = JSON.parse(JSON.stringify(manifest));
  delete copy.integrity.manifestDigest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(copy)))
    .digest('hex')}`;
}

function portableRelativeRoot(value) {
  return (
    value.startsWith('.collab/artifacts/') &&
    !path.isAbsolute(value) &&
    !value.split('/').includes('..') &&
    !value.endsWith('/')
  );
}

function listFiles(root) {
  const files = [];
  let symlinkCount = 0;
  let excludedEntryCount = 0;
  function visit(directory, relativeDirectory = '') {
    for (const entry of fs
      .readdirSync(directory, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))) {
      const relative = relativeDirectory ? `${relativeDirectory}/${entry.name}` : entry.name;
      const absolute = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        symlinkCount += 1;
      } else if (entry.isDirectory()) {
        if (relativeDirectory || /^phase-[0-9]+$/.test(entry.name)) visit(absolute, relative);
        else excludedEntryCount += 1;
      } else if (entry.isFile()) {
        files.push({ absolute, relative });
      }
    }
  }
  visit(root);
  return { files, symlinkCount, excludedEntryCount };
}

function inspectJson(value, depth = 0) {
  if (Array.isArray(value)) {
    return value.reduce(
      (acc, child) => {
        const nested = inspectJson(child, depth + 1);
        acc.properties += nested.properties;
        acc.depth = Math.max(acc.depth, nested.depth);
        return acc;
      },
      { properties: 0, depth },
    );
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).reduce(
      (acc, [, child]) => {
        const nested = inspectJson(child, depth + 1);
        acc.properties += 1 + nested.properties;
        acc.depth = Math.max(acc.depth, nested.depth);
        return acc;
      },
      { properties: 0, depth },
    );
  }
  return { properties: 0, depth };
}

function countMatches(text, regex) {
  regex.lastIndex = 0;
  let count = 0;
  while (regex.exec(text)) count += 1;
  return count;
}

function inspectFile(file) {
  const bytes = fs.readFileSync(file.absolute);
  const digest = `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`;
  const text = bytes.toString('utf8');
  const findings = Object.fromEntries(
    Object.entries(SENSITIVE_PATTERNS).map(([key, regex]) => [
      key,
      countMatches(text, regex) + countMatches(file.relative, regex),
    ]),
  );
  const pathSensitive = findings.terminal_handle > 0 || findings.email_like > 0;
  const outputRelative = pathSensitive
    ? `sanitized-path/${crypto.createHash('sha256').update(file.relative).digest('hex')}.artifact`
    : file.relative;
  let json = null;
  let malformedJson = false;
  if (file.relative.endsWith('.json')) {
    try {
      json = JSON.parse(text);
    } catch {
      malformedJson = true;
    }
  }
  return {
    ...file,
    outputRelative,
    bytes: bytes.length,
    digest,
    findings,
    json,
    malformedJson,
  };
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    fail(error.message);
    return;
  }
  const repoRoot = path.resolve(args['repo-root']);
  const sourceRoot = args['source-root'];
  for (const [key, value] of Object.entries(args)) {
    if (key !== 'repo-root' && FORBIDDEN_ARGUMENT.test(value)) {
      fail(`--${key} contains a private or runtime-scoped value`);
      return;
    }
  }
  if (!portableRelativeRoot(sourceRoot)) {
    fail('--source-root must be a canonical repository-relative .collab/artifacts/** path');
    return;
  }
  const absoluteRoot = path.resolve(repoRoot, sourceRoot);
  if (
    !absoluteRoot.startsWith(`${repoRoot}${path.sep}`) ||
    !fs.existsSync(absoluteRoot) ||
    !fs.statSync(absoluteRoot).isDirectory()
  ) {
    fail('--source-root must resolve to a directory below --repo-root');
    return;
  }

  const listed = listFiles(absoluteRoot);
  const inspected = listed.files.map(inspectFile);
  const sourceSetHasher = crypto.createHash('sha256');
  for (const file of inspected) {
    sourceSetHasher.update(`${file.relative}\0${file.bytes}\0${file.digest}\n`);
  }
  const phaseMap = new Map();
  for (const file of inspected) {
    const first = file.relative.split('/')[0];
    const phase = /^phase-[0-9]+$/.test(first) ? first : 'unclassified';
    const summary = phaseMap.get(phase) || { phase, fileCount: 0, logicalBytes: 0 };
    summary.fileCount += 1;
    summary.logicalBytes += file.bytes;
    phaseMap.set(phase, summary);
  }

  const findingCounts = { terminal_handle: 0, machine_local_path: 0, email_like: 0 };
  let affectedFileCount = 0;
  let parsedJsonCount = 0;
  let topLevelKindCoverageCount = 0;
  let topLevelIntegrityCoverageCount = 0;
  let recursivePropertyCount = 0;
  let maximumDepth = 0;
  let maximumTopLevelProperties = 0;
  let maximumJsonBytes = 0;
  for (const file of inspected) {
    const affected = Object.values(file.findings).some(value => value > 0);
    if (affected) affectedFileCount += 1;
    for (const key of Object.keys(findingCounts)) findingCounts[key] += file.findings[key];
    if (file.relative.endsWith('.json')) maximumJsonBytes = Math.max(maximumJsonBytes, file.bytes);
    if (file.json !== null) {
      parsedJsonCount += 1;
      if (file.json && typeof file.json === 'object' && !Array.isArray(file.json)) {
        maximumTopLevelProperties = Math.max(
          maximumTopLevelProperties,
          Object.keys(file.json).length,
        );
        if (Object.hasOwn(file.json, 'kind')) topLevelKindCoverageCount += 1;
        if (Object.hasOwn(file.json, 'integrity')) topLevelIntegrityCoverageCount += 1;
      }
      const properties = inspectJson(file.json);
      recursivePropertyCount += properties.properties;
      maximumDepth = Math.max(maximumDepth, properties.depth);
    }
  }
  const malformedJsonCount = inspected.filter(file => file.malformedJson).length;
  const sanitationReady = affectedFileCount === 0;
  const compatible = sanitationReady && listed.symlinkCount === 0 && malformedJsonCount === 0;
  const workId = args['work-id'];
  const runId = args['run-id'];
  const currentQualification = args['current-qualification'] || 'unassessed';
  const acceptedCandidateDigest = args['accepted-candidate-digest'] || null;
  const acceptedAtRevision = args['accepted-at-revision'] || null;
  const invalidatedBy = args['invalidated-by']
    ? args['invalidated-by'].split(',').filter(Boolean).sort()
    : [];
  const manifest = {
    kind: 'legacy-artifact-reconciliation/v1',
    schemaVersion: 1,
    bridgeId: args['bridge-id'] || `bridge:${workId}:${runId}`,
    observedAt: args['observed-at'],
    authorityEffect: 'none',
    source: {
      relativeRoot: sourceRoot,
      layout: 'legacy_phase_root',
      selectionPolicy: 'root_files_and_phase_directories_only',
      snapshotRef: args['snapshot-ref'],
      fileCount: inspected.length,
      logicalBytes: inspected.reduce((sum, file) => sum + file.bytes, 0),
      sourceSetDigest: `sha256:${sourceSetHasher.digest('hex')}`,
      symlinkCount: listed.symlinkCount,
      excludedEntryCount: listed.excludedEntryCount,
      jsonFileCount: inspected.filter(file => file.relative.endsWith('.json')).length,
      malformedJsonCount,
      lifecycleControlFileCount: inspected.filter(file => LIFECYCLE_CONTROL.test(file.relative))
        .length,
      largestFiles: inspected
        .slice()
        .sort(
          (left, right) => right.bytes - left.bytes || left.relative.localeCompare(right.relative),
        )
        .slice(0, 10)
        .map(file => ({ path: file.outputRelative, bytes: file.bytes, digest: file.digest })),
    },
    target: {
      workId,
      runId,
      generatedArtifactRoot: `.collab/artifacts/${workId}/${runId}`,
      qualification: compatible ? 'bridge_candidate' : 'incompatible',
    },
    sanitation: {
      status: sanitationReady ? 'ready' : 'requires_sanitization',
      affectedFileCount,
      findingCounts,
      contentIncluded: false,
    },
    phaseSummaries: [...phaseMap.values()].sort((left, right) =>
      left.phase.localeCompare(right.phase),
    ),
    propertySummary: {
      parsedJsonCount,
      topLevelKindCoverageCount,
      topLevelIntegrityCoverageCount,
      recursivePropertyCount,
      maximumDepth,
      maximumTopLevelProperties,
      maximumJsonBytes,
    },
    currentness: {
      historicalDisposition: args['historical-disposition'] || 'unknown',
      acceptedCandidateDigest,
      acceptedAtRevision,
      currentQualification,
      invalidatedBy,
      runtimeEffect: 'none',
      requalificationOwner: args['requalification-owner'] || 'loop-architecture-governance-owner',
    },
    integrity: { algorithm: 'sha256', manifestDigest: '' },
  };
  manifest.integrity.manifestDigest = digestManifest(manifest);
  process.stdout.write(`${JSON.stringify(manifest, null, 2)}\n`);
}

main();
