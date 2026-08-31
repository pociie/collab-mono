#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const {
  COMPONENT_CLASSES,
  OUTPUT_PATH,
  PROFILE_PATH,
  RESPONSIBILITY_PATH,
  buildSnapshot,
  canonicalDigest,
  matchesCurrentState,
} = require('./collect_artifact_portfolio.cjs');

const REPO_ROOT = path.resolve(__dirname, '../../../../../..');

function sha256File(filePath) {
  const crypto = require('node:crypto');
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`;
}

function validateSnapshot(snapshot, options = {}) {
  const errors = [];
  const add = (pathRef, message) => errors.push(`${pathRef}: ${message}`);
  const expectedRootKeys = [
    'kind',
    'schemaVersion',
    'status',
    'authorityEffect',
    'snapshotId',
    'observedRevision',
    'profileCatalog',
    'responsibilityCatalog',
    'scope',
    'artifacts',
    'edges',
    'coverage',
    'history',
    'readiness',
    'limitations',
    'snapshotDigest',
  ];
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
    return ['$: must be an object'];
  }
  for (const key of expectedRootKeys) {
    if (!Object.prototype.hasOwnProperty.call(snapshot, key)) add('$', `missing ${key}`);
  }
  for (const key of Object.keys(snapshot)) {
    if (!expectedRootKeys.includes(key)) add('$', `unknown key ${key}`);
  }
  if (snapshot.kind !== 'artifact-portfolio-snapshot/v1')
    add('$.kind', 'must equal artifact-portfolio-snapshot/v1');
  if (snapshot.schemaVersion !== 1) add('$.schemaVersion', 'must equal 1');
  if (snapshot.status !== 'report_only_observation')
    add('$.status', 'must equal report_only_observation');
  if (snapshot.authorityEffect !== 'none') add('$.authorityEffect', 'must equal none');
  if (snapshot.snapshotDigest !== canonicalDigest(snapshot, 'snapshotDigest'))
    add('$.snapshotDigest', 'does not match canonical snapshot content');

  if (snapshot.profileCatalog?.digest !== sha256File(PROFILE_PATH))
    add('$.profileCatalog.digest', 'does not match current RSI profile catalog');
  if (snapshot.responsibilityCatalog?.digest !== sha256File(RESPONSIBILITY_PATH))
    add('$.responsibilityCatalog.digest', 'does not match current responsibility catalog');

  const profileCatalog = JSON.parse(fs.readFileSync(PROFILE_PATH, 'utf8'));
  const responsibilityCatalog = JSON.parse(fs.readFileSync(RESPONSIBILITY_PATH, 'utf8'));
  const profileClasses = profileCatalog.profiles.map(profile => profile.componentClass).sort();
  const responsibilityClasses = responsibilityCatalog.components
    .map(component => component.id)
    .sort();
  if (JSON.stringify(profileClasses) !== JSON.stringify([...COMPONENT_CLASSES].sort()))
    add('$.profileCatalog', 'must cover every component class exactly once');
  if (JSON.stringify(profileClasses) !== JSON.stringify(responsibilityClasses))
    add('$.profileCatalog', 'must remain class-aligned with responsibility catalog');

  const artifacts = Array.isArray(snapshot.artifacts) ? snapshot.artifacts : [];
  const ids = new Set();
  const sources = new Set();
  for (const [index, artifact] of artifacts.entries()) {
    if (!COMPONENT_CLASSES.includes(artifact.componentClass))
      add(`$.artifacts[${index}].componentClass`, 'unknown component class');
    if (ids.has(artifact.artifactId)) add(`$.artifacts[${index}].artifactId`, 'must be unique');
    if (sources.has(artifact.sourceRef)) add(`$.artifacts[${index}].sourceRef`, 'must be unique');
    ids.add(artifact.artifactId);
    sources.add(artifact.sourceRef);
    const expectedProfile = `artifact-rsi:${artifact.componentClass.replaceAll('_', '-')}/v1`;
    if (artifact.rsiProfileRef !== expectedProfile)
      add(`$.artifacts[${index}].rsiProfileRef`, `must equal ${expectedProfile}`);
    const sourcePath = path.resolve(REPO_ROOT, artifact.sourceRef || '');
    if (!sourcePath.startsWith(REPO_ROOT) || !fs.existsSync(sourcePath))
      add(`$.artifacts[${index}].sourceRef`, 'must resolve inside current repository');
    if (!['declared', 'missing_or_unparsed'].includes(artifact.responsibilityEvidence))
      add(`$.artifacts[${index}].responsibilityEvidence`, 'unknown state');
    if (!['declared', 'class_default', 'missing'].includes(artifact.ownerEvidence))
      add(`$.artifacts[${index}].ownerEvidence`, 'unknown state');
    if (!Array.isArray(artifact.consumerRefs) || !Array.isArray(artifact.dependencyArtifactIds))
      add(`$.artifacts[${index}]`, 'consumer and dependency arrays are required');
  }

  const edges = Array.isArray(snapshot.edges) ? snapshot.edges : [];
  const edgeIds = new Set();
  for (const [index, edge] of edges.entries()) {
    if (!ids.has(edge.fromArtifactId) || !ids.has(edge.toArtifactId))
      add(`$.edges[${index}]`, 'edge endpoints must resolve');
    if (edge.fromArtifactId === edge.toArtifactId)
      add(`$.edges[${index}]`, 'self edges are not admitted');
    if (edge.relation !== 'literal_reference')
      add(`$.edges[${index}].relation`, 'must preserve bounded literal semantics');
    const key = `${edge.fromArtifactId}\0${edge.toArtifactId}`;
    if (edgeIds.has(key)) add(`$.edges[${index}]`, 'duplicate edge');
    edgeIds.add(key);
  }

  const coverage = Array.isArray(snapshot.coverage) ? snapshot.coverage : [];
  if (coverage.length !== COMPONENT_CLASSES.length)
    add('$.coverage', 'must include every component class');
  for (const componentClass of COMPONENT_CLASSES) {
    const row = coverage.find(item => item.componentClass === componentClass);
    if (!row) {
      add('$.coverage', `missing ${componentClass}`);
      continue;
    }
    const classArtifacts = artifacts.filter(artifact => artifact.componentClass === componentClass);
    if (row.artifactCount !== classArtifacts.length)
      add(`$.coverage.${componentClass}.artifactCount`, 'does not match artifact inventory');
    if (
      row.responsibilityDeclaredCount !==
      classArtifacts.filter(artifact => artifact.responsibilityEvidence === 'declared').length
    )
      add(
        `$.coverage.${componentClass}.responsibilityDeclaredCount`,
        'does not match artifact inventory',
      );
  }

  if (snapshot.scope?.referenceSemantics !== 'bounded_literal_reference')
    add('$.scope.referenceSemantics', 'must not claim semantic or complete graph inference');
  if (
    snapshot.history?.labelStatus !== 'unavailable' ||
    snapshot.history?.historicalOperationLabelCount !== 0
  )
    add('$.history', 'unreviewed Git changes must not become operation labels');
  if (snapshot.readiness?.consumerClosure !== 'partial_literal_reference_only')
    add('$.readiness.consumerClosure', 'must preserve partial coverage');
  if (snapshot.readiness?.historicalLabelCoverage !== 'unavailable')
    add(
      '$.readiness.historicalLabelCoverage',
      'must remain unavailable until reviewed labels exist',
    );
  if (snapshot.readiness?.actualEvolutionDisposition !== 'require_context')
    add('$.readiness.actualEvolutionDisposition', 'must withhold actual evolution');
  for (const key of ['sourceMutation', 'retirementExecuted', 'removalExecuted']) {
    if (snapshot.readiness?.[key] !== false) add(`$.readiness.${key}`, 'must equal false');
  }

  if (options.compareCurrent) {
    const current = buildSnapshot();
    if (!matchesCurrentState(snapshot, current))
      add('$', 'snapshot is stale relative to current repository state');
  }
  return errors;
}

function parseArgs(argv) {
  const args = { input: OUTPUT_PATH, pretty: false, compareCurrent: true };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = path.resolve(argv[++index]);
    else if (argv[index] === '--pretty') args.pretty = true;
    else if (argv[index] === '--no-current-compare') args.compareCurrent = false;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const snapshot = JSON.parse(fs.readFileSync(args.input, 'utf8'));
    const errors = validateSnapshot(snapshot, { compareCurrent: args.compareCurrent });
    const report = {
      kind: 'artifact-portfolio-snapshot-check/v1',
      valid: errors.length === 0,
      input: path.relative(process.cwd(), args.input),
      artifactCount: Array.isArray(snapshot.artifacts) ? snapshot.artifacts.length : 0,
      edgeCount: Array.isArray(snapshot.edges) ? snapshot.edges.length : 0,
      actualEvolutionDisposition: snapshot.readiness?.actualEvolutionDisposition,
      authorityEffect: 'none',
      errors,
    };
    process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = errors.length === 0 ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();

module.exports = { validateSnapshot };
