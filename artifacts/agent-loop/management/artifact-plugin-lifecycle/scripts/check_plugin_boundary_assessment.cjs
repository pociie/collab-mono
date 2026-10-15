#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const DEFAULT_RUBRIC = path.join(PACKAGE, 'rubrics/plugin-boundary-timing.rubric.json');
const RUBRIC_SCHEMA = path.join(PACKAGE, 'schemas/plugin-boundary-timing-rubric.schema.json');
const ASSESSMENT_SCHEMA = path.join(PACKAGE, 'schemas/plugin-boundary-assessment.schema.json');
const CRITERION_ORDER = ['mandatory', 'qualifying', 'comparative', 'observational'];
const MANDATORY_AXES = new Set([
  'native_semantic_owner_preserved',
  'cohesive_user_purpose',
  'independent_lifecycle_boundary',
  'capability_contract_readiness',
  'validation_closure',
  'state_effect_authority_separation',
  'runtime_output_exclusion',
]);
const QUALIFYING_AXES = new Set([
  'host_discovery_value',
  'multi_capability_composition_value',
  'consumer_reuse_evidence',
]);
const EXPECTED_DISPOSITIONS = new Set([
  'package_now',
  'extend_existing_now',
  'defer_until_trigger',
  'retain_native_direct',
  'reject_packaging',
]);

const load = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const sorted = values => [...values].sort();
const sameSet = (left, right) => JSON.stringify(sorted(left)) === JSON.stringify(sorted(right));

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map(key => [key, stableValue(value[key])]),
  );
}

function canonicalDigest(value) {
  const copy = structuredClone(value);
  if (copy?.integrity) delete copy.integrity.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(stableValue(copy)))
    .digest('hex')}`;
}

function schemaIssues(value, schemaFile, label) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(load(schemaFile));
  if (validate(value)) return [];
  return (validate.errors || []).map(
    error => `${label}:schema:${error.instancePath || '$'}:${error.keyword}`,
  );
}

function portableRef(ref) {
  return (
    typeof ref === 'string' &&
    ref.length > 0 &&
    !ref.startsWith('/') &&
    !ref.startsWith('~') &&
    !ref.startsWith('file:') &&
    !ref.includes('\\') &&
    !ref.split('/').some(part => part === '.' || part === '..')
  );
}

function checkRubric(rubric) {
  const issues = schemaIssues(rubric, RUBRIC_SCHEMA, 'rubric');
  const criteria = rubric.criteria || [];
  const ids = criteria.map(item => item.id);
  if (ids.length !== new Set(ids).size) issues.push('rubric:duplicate-criterion');
  if (JSON.stringify(rubric.criterionOrder) !== JSON.stringify(CRITERION_ORDER))
    issues.push('rubric:criterion-order');

  const ranks = new Map(CRITERION_ORDER.map((kind, index) => [kind, index]));
  const observedRanks = criteria.map(item => ranks.get(item.kind) ?? -1);
  if (JSON.stringify(observedRanks) !== JSON.stringify([...observedRanks].sort((a, b) => a - b)))
    issues.push('rubric:criterion-kind-order');

  const mandatory = new Set(
    criteria.filter(item => item.kind === 'mandatory').map(item => item.id),
  );
  const qualifying = new Set(
    criteria.filter(item => item.kind === 'qualifying').map(item => item.id),
  );
  if (!sameSet(mandatory, MANDATORY_AXES)) issues.push('rubric:mandatory-axis-coverage');
  if (!sameSet(qualifying, QUALIFYING_AXES)) issues.push('rubric:qualifying-axis-coverage');

  const stages = rubric.stageApplications || [];
  const stageIds = stages.map(item => item.stage);
  if (stageIds.length !== new Set(stageIds).size) issues.push('rubric:duplicate-stage');
  const stagedAxes = new Set(stages.flatMap(item => item.criterionIds || []));
  const unknownAxes = sorted(stagedAxes).filter(id => !ids.includes(id));
  if (unknownAxes.length) issues.push(`rubric:unknown-staged-axis:${unknownAxes.join(',')}`);
  if (!sameSet(stagedAxes, new Set(ids))) issues.push('rubric:stage-axis-coverage');

  const dispositions = new Set((rubric.dispositions || []).map(item => item.id));
  if (!sameSet(dispositions, EXPECTED_DISPOSITIONS)) issues.push('rubric:disposition-coverage');
  const serialized = JSON.stringify(rubric);
  if (['"weight"', 'weighted_sum', 'scalar_score'].some(token => serialized.includes(token)))
    issues.push('rubric:compensatory-scoring-prohibited');
  if (rubric.integrity?.digest !== canonicalDigest(rubric)) issues.push('rubric:integrity-digest');
  return sorted(new Set(issues));
}

function checkAssessment(rubric, assessment, checkRefs = true) {
  const issues = schemaIssues(assessment, ASSESSMENT_SCHEMA, 'assessment');
  const binding = assessment.rubricBinding || {};
  if (binding.revision !== rubric.revision) issues.push('assessment:rubric-revision');
  if (binding.digest !== rubric.integrity?.digest) issues.push('assessment:rubric-digest');

  const criterionIds = new Set((rubric.criteria || []).map(item => item.id));
  const candidates = assessment.candidates || [];
  const candidateIds = candidates.map(item => item.id);
  if (candidateIds.length !== new Set(candidateIds).size)
    issues.push('assessment:duplicate-candidate');

  for (const candidate of candidates) {
    const candidateId = candidate.id || 'unknown';
    const results = candidate.axisResults || {};
    if (!sameSet(new Set(Object.keys(results)), criterionIds))
      issues.push(`assessment:axis-coverage:${candidateId}`);
    const disposition = candidate.disposition;
    const proposed = candidate.proposedPluginId;
    if (['package_now', 'extend_existing_now'].includes(disposition)) {
      const failed = sorted(new Set([...MANDATORY_AXES, ...QUALIFYING_AXES])).filter(
        axis => results[axis] !== 'pass',
      );
      if (failed.length) issues.push(`assessment:false-ready:${candidateId}:${failed.join(',')}`);
      if (!proposed) issues.push(`assessment:ready-target-missing:${candidateId}`);
    }
    if (disposition === 'defer_until_trigger' && !(candidate.triggerConditions || []).length)
      issues.push(`assessment:defer-trigger-missing:${candidateId}`);
    if (['retain_native_direct', 'reject_packaging'].includes(disposition) && proposed !== null)
      issues.push(`assessment:nonpackage-target:${candidateId}`);

    if (checkRefs) {
      for (const ref of candidate.sourceRefs || []) {
        const file = portableRef(ref) && path.join(REPOSITORY_ROOT, ref.split('#', 1)[0]);
        if (!file || !fs.existsSync(file))
          issues.push(`assessment:source-ref:${candidateId}:${ref}`);
      }
      const ownerRef = candidate.ownerActionRef;
      const ownerFile =
        portableRef(ownerRef) && path.join(REPOSITORY_ROOT, ownerRef.split('#', 1)[0]);
      if (!ownerFile || !fs.existsSync(ownerFile))
        issues.push(`assessment:owner-action-ref:${candidateId}:${ownerRef}`);
      if (proposed && ['package_now', 'extend_existing_now'].includes(disposition)) {
        const packageDirectory = path.join(REPOSITORY_ROOT, 'artifacts/plugins', proposed);
        if (!fs.existsSync(packageDirectory))
          issues.push(`assessment:plugin-target-missing:${candidateId}:${proposed}`);
      }
    }
  }

  if (assessment.integrity?.digest !== canonicalDigest(assessment))
    issues.push('assessment:integrity-digest');
  return sorted(new Set(issues));
}

function argValue(name, fallback) {
  const index = process.argv.indexOf(name);
  return index < 0 ? fallback : process.argv[index + 1];
}

function main() {
  const rubric = load(path.resolve(argValue('--rubric', DEFAULT_RUBRIC)));
  const assessmentPath = argValue('--assessment', null);
  if (process.argv.includes('--print-rubric-digest')) {
    console.log(canonicalDigest(rubric));
    return 0;
  }
  const assessment = assessmentPath ? load(path.resolve(assessmentPath)) : null;
  if (process.argv.includes('--print-assessment-digest')) {
    if (!assessment) throw new Error('--print-assessment-digest requires --assessment');
    console.log(canonicalDigest(assessment));
    return 0;
  }
  const issues = checkRubric(rubric);
  if (assessment)
    issues.push(...checkAssessment(rubric, assessment, !process.argv.includes('--skip-ref-check')));
  const uniqueIssues = sorted(new Set(issues));
  if (uniqueIssues.length) console.error(uniqueIssues.join('\n'));
  else console.log('Plugin boundary timing rubric check passed');
  return uniqueIssues.length ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = {
  DEFAULT_RUBRIC,
  canonicalDigest,
  checkAssessment,
  checkRubric,
};
