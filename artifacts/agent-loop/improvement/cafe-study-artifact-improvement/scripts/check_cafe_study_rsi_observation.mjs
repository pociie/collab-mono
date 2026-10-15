#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const owner = path.resolve(here, '..');
const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const filePart = ref => String(ref).split('#', 1)[0];
const portable = ref =>
  typeof ref === 'string' &&
  ref.length > 0 &&
  !ref.startsWith('/') &&
  !ref.startsWith('~') &&
  !ref.startsWith('file:') &&
  !ref.includes('\\') &&
  !filePart(ref).split('/').includes('..');

function schemaIssues(record) {
  const schema = load(path.join(owner, 'schemas/cafe-study-rsi-observation.schema.json'));
  const validate = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
  if (validate(record)) return [];
  return (validate.errors || []).map(
    error => `schema:${error.instancePath || '$'}:${error.keyword}`,
  );
}

function fingerprint(refs) {
  const hash = crypto.createHash('sha256');
  for (const ref of refs) hash.update(fs.readFileSync(path.join(root, filePart(ref))));
  return `sha256:${hash.digest('hex')}`;
}

function hasScalarScore(value) {
  if (Array.isArray(value)) return value.some(hasScalarScore);
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(
    ([key, item]) => key.toLowerCase() === 'score' || hasScalarScore(item),
  );
}

export function checkRecords({
  record,
  chronology,
  catalog,
  checkRefs = true,
  checkFingerprint = true,
}) {
  const issues = schemaIssues(record);
  const eventIds = new Set((chronology.events || []).map(event => event.id));
  const profiles = new Map((catalog.profiles || []).map(profile => [profile.profileId, profile]));
  const observationIds = (record.observations || []).map(item => item.id);
  if (new Set(observationIds).size !== observationIds.length)
    issues.push('observation:duplicate-id');

  for (const item of record.observations || []) {
    const profile = profiles.get(item.profileId);
    if (!profile) {
      issues.push(`profile:unknown:${item.id}:${item.profileId}`);
      continue;
    }
    if (profile.componentClass !== item.componentClass)
      issues.push(`profile:component-class-drift:${item.id}`);
    if (!(profile.allowedCandidateOperations || []).includes(item.operationCandidate))
      issues.push(`profile:operation-not-allowed:${item.id}`);
    for (const prohibition of item.mustNotOptimize || [])
      if (!(profile.mustNotOptimize || []).includes(prohibition))
        issues.push(`profile:unknown-prohibition:${item.id}:${prohibition}`);
    for (const eventId of item.evidenceEventIds || [])
      if (!eventIds.has(eventId)) issues.push(`observation:unknown-event:${item.id}:${eventId}`);
    if (
      item.implementationState === 'implemented_candidate' &&
      !(item.resultingArtifactRefs || []).length
    )
      issues.push(`observation:implemented-without-artifact:${item.id}`);
  }

  const roles = record.roleSeparation || {};
  const identities = [
    roles.candidateAuthor,
    roles.deterministicValidator,
    roles.independentValidator,
  ];
  if (new Set(identities).size !== identities.length || roles.selfValidation !== false)
    issues.push('separation:self-validation-or-role-overlap');
  if (
    record.cycleEffect?.sourceMutationByCycle !== false ||
    record.cycleEffect?.automaticPromotion !== false ||
    record.cycleEffect?.acceptedRevision !== null
  )
    issues.push('effect:automatic-mutation-promotion-or-acceptance');
  if (record.nextCycle?.unchangedFingerprintPolicy !== 'stop_without_equivalent_candidate')
    issues.push('recursion:unchanged-fingerprint-retry');
  if (hasScalarScore(record)) issues.push('rubric:cross-class-scalar-score');

  if (checkRefs) {
    for (const ref of [record.profileCatalogRef, ...(record.baselineRefs || [])]) {
      if (!portable(ref) || !fs.existsSync(path.join(root, filePart(ref))))
        issues.push(`reference:missing-or-nonportable:${ref}`);
    }
    for (const item of record.observations || [])
      for (const ref of item.resultingArtifactRefs || [])
        if (!portable(ref) || !fs.existsSync(path.join(root, filePart(ref))))
          issues.push(`artifact-reference:missing-or-nonportable:${item.id}:${ref}`);
  }
  if (checkFingerprint && record.evidenceFingerprint !== fingerprint(record.baselineRefs || []))
    issues.push('evidence:fingerprint-mismatch');

  return [...new Set(issues)].sort();
}

function main() {
  const positional = process.argv.slice(2).find(argument => !argument.startsWith('--'));
  const recordPath = path.resolve(
    positional || path.join(owner, 'examples/cafe-study-rsi-observation.example.json'),
  );
  const record = load(recordPath);
  const chronology = load(path.join(root, filePart(record.baselineRefs[0])));
  const catalog = load(path.join(root, filePart(record.profileCatalogRef)));
  const issues = checkRecords({ record, chronology, catalog });
  const result = {
    valid: issues.length === 0,
    authorityEffect: 'none',
    record: path.relative(root, recordPath),
    issues,
  };
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (issues.length) console.error(issues.join('\n'));
  else console.log('Cafe study RSI observation check passed');
  process.exitCode = issues.length ? 1 : 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
