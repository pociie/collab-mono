#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const COMPONENTS_ROOT = path.resolve(__dirname, '../../..');
const REPO_ROOT = path.resolve(COMPONENTS_ROOT, '../../..');
const ALGORITHM_SCHEMA = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../schemas/component-algorithm.schema.json')),
);
const RESEARCH_SCHEMA = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../schemas/component-algorithm-research.schema.json')),
);
const FORBIDDEN_KEYS = new Set([
  'command',
  'credentials',
  'workerId',
  'taskId',
  'sessionId',
  'runtimeHandle',
  'privateReasoning',
]);

function rel(file) {
  return path.relative(REPO_ROOT, file).split(path.sep).join('/');
}

function walk(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(file));
    else files.push(file);
  }
  return files;
}

function loadUnits() {
  return walk(COMPONENTS_ROOT)
    .filter(file => path.basename(file) === 'algorithm.json')
    .sort()
    .map(file => ({ file, ref: rel(file), record: JSON.parse(fs.readFileSync(file, 'utf8')) }));
}

function collectForbidden(value, pointer = '$', findings = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectForbidden(item, `${pointer}[${index}]`, findings));
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key)) findings.push(`${pointer}.${key}: forbidden runtime field`);
      collectForbidden(item, `${pointer}.${key}`, findings);
    }
  }
  return findings;
}

function collectStrings(value, strings = []) {
  if (typeof value === 'string') strings.push(value);
  else if (Array.isArray(value)) value.forEach(item => collectStrings(item, strings));
  else if (value && typeof value === 'object')
    Object.values(value).forEach(item => collectStrings(item, strings));
  return strings;
}

function resolveRepoRef(ref) {
  if (typeof ref !== 'string') return null;
  const fileRef = ref.split('#', 1)[0];
  if (!fileRef.startsWith('artifacts/') && !fileRef.startsWith('docs/')) return null;
  const resolved = path.resolve(REPO_ROOT, fileRef);
  return resolved.startsWith(REPO_ROOT + path.sep) ? resolved : null;
}

function readJsonRef(ref) {
  const file = resolveRepoRef(ref);
  return file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
}

function validateUnits(units, options = {}) {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validateAlgorithm = ajv.compile(ALGORITHM_SCHEMA);
  const validateResearch = ajv.compile(RESEARCH_SCHEMA);
  const findings = [];
  const ids = new Set();

  for (const unit of units) {
    findings.push(...collectForbidden(unit.record).map(item => `${unit.ref}: ${item}`));
    if (!validateAlgorithm(unit.record)) {
      for (const error of validateAlgorithm.errors || []) {
        findings.push(`${unit.ref}: schema${error.instancePath} ${error.message}`);
      }
      continue;
    }
    if (ids.has(unit.record.id)) findings.push(`${unit.ref}: duplicate id ${unit.record.id}`);
    ids.add(unit.record.id);
    if (
      collectStrings(unit.record).some(value =>
        value.includes('artifacts/loop-architecture/package/'),
      )
    ) {
      findings.push(`${unit.ref}: package refs are prohibited from component algorithms`);
    }

    const unitRoot = path.dirname(unit.file);
    const componentRoot = path.resolve(unitRoot, '../..');
    const componentRef = rel(path.join(componentRoot, 'component.json'));
    const unitName = path.basename(unitRoot);
    const expectedRefs = {
      componentRef,
      researchRef: rel(path.join(componentRoot, 'research', `${unitName}.research.json`)),
      implementationRef: rel(path.join(unitRoot, 'implementation.py')),
      inputSchemaRef: rel(path.join(unitRoot, 'schemas/input.schema.json')),
      outputSchemaRef: rel(path.join(unitRoot, 'schemas/output.schema.json')),
      casesRef: rel(path.join(unitRoot, 'evaluation/cases.json')),
      testRef: rel(path.join(unitRoot, 'tests/test_implementation.py')),
      runnerRef:
        'artifacts/loop-architecture/components/spec/tools/evaluate_component_algorithms.py',
    };
    for (const [field, expected] of Object.entries(expectedRefs)) {
      const actual =
        field === 'implementationRef'
          ? unit.record.realization.implementationRef
          : field === 'casesRef'
            ? unit.record.evaluation.casesRef
            : field === 'testRef'
              ? unit.record.realization.validationRefs[0]
              : field === 'runnerRef'
                ? unit.record.evaluation.runnerRef
                : unit.record[field];
      if (actual !== expected) findings.push(`${unit.ref}: ${field} must equal ${expected}`);
    }

    const component = readJsonRef(unit.record.componentRef);
    if (component?.kind !== 'loop-architecture-component/v1') {
      findings.push(`${unit.ref}: componentRef must resolve to a component descriptor`);
    }
    const refs = [
      unit.record.componentRef,
      unit.record.researchRef,
      unit.record.inputSchemaRef,
      unit.record.outputSchemaRef,
      unit.record.realization.implementationRef,
      ...unit.record.realization.validationRefs,
      unit.record.evaluation.runnerRef,
      unit.record.evaluation.casesRef,
    ];
    for (const ref of refs) {
      const resolved = resolveRepoRef(ref);
      if (!resolved || !fs.existsSync(resolved))
        findings.push(`${unit.ref}: unresolved ref ${ref}`);
    }

    const implementation = resolveRepoRef(unit.record.realization.implementationRef);
    if (implementation && fs.existsSync(implementation)) {
      const source = fs.readFileSync(implementation, 'utf8');
      if (!/^def resolve\(payload/m.test(source)) {
        findings.push(`${unit.ref}: implementation must expose def resolve(payload)`);
      }
      for (const forbidden of [
        /\bimport\s+(random|time|datetime|subprocess|socket|requests)\b/,
        /\bfrom\s+(random|time|datetime|subprocess|socket|requests)\b/,
        /\bopen\s*\(/,
        /artifacts\/loop-architecture\/package\//,
      ]) {
        if (forbidden.test(source)) {
          findings.push(`${unit.ref}: implementation contains a prohibited dependency`);
        }
      }
    }

    const requiredChecks = new Set(unit.record.evaluation.requiredChecks);
    for (const check of [
      'exact_expected_output',
      'repeatability',
      'input_immutability',
      'typed_negative_cases',
      'schema_conformance',
    ]) {
      if (!requiredChecks.has(check))
        findings.push(`${unit.ref}: evaluation must require ${check}`);
    }

    const cases = readJsonRef(unit.record.evaluation.casesRef);
    const caseIds = new Set(cases?.cases?.map(candidate => candidate.id) || []);
    if (cases?.kind !== 'architecture-algorithm-evaluation-cases/v1') {
      findings.push(`${unit.ref}: evaluation cases have the wrong kind`);
    }
    if (cases?.componentId !== component?.id) {
      findings.push(`${unit.ref}: evaluation cases must identify the owning component`);
    }
    if (!Array.isArray(cases?.cases) || cases.cases.length < unit.record.evaluation.minimumCases) {
      findings.push(`${unit.ref}: evaluation cases do not meet minimumCases`);
    }
    if (!cases?.cases?.some(candidate => candidate.expectedError)) {
      findings.push(`${unit.ref}: evaluation cases require a typed negative case`);
    }

    const research = readJsonRef(unit.record.researchRef);
    if (!research || !validateResearch(research)) {
      for (const error of validateResearch.errors || []) {
        findings.push(`${unit.ref}: research schema${error.instancePath} ${error.message}`);
      }
      if (!research) findings.push(`${unit.ref}: researchRef does not resolve`);
      continue;
    }
    if (research.componentRef !== unit.record.componentRef || research.algorithmRef !== unit.ref) {
      findings.push(`${unit.ref}: research must bind the exact component and algorithm`);
    }
    if (
      collectStrings(research).some(value => value.includes('artifacts/loop-architecture/package/'))
    ) {
      findings.push(`${unit.ref}: research cannot use package sources`);
    }
    const sourceIds = new Set();
    for (const source of research.sources) {
      if (sourceIds.has(source.id))
        findings.push(`${unit.ref}: duplicate research source ${source.id}`);
      sourceIds.add(source.id);
      const resolved = resolveRepoRef(source.ref);
      if (!resolved || !fs.existsSync(resolved)) {
        findings.push(`${unit.ref}: unresolved research source ${source.ref}`);
      }
    }
    const requirementIds = new Set();
    const tracedSourceIds = new Set();
    const tracedCaseIds = new Set();
    for (const requirement of research.requirements) {
      if (requirementIds.has(requirement.id)) {
        findings.push(`${unit.ref}: duplicate research requirement ${requirement.id}`);
      }
      requirementIds.add(requirement.id);
      for (const sourceId of requirement.sourceIds) {
        if (!sourceIds.has(sourceId)) findings.push(`${unit.ref}: unknown source id ${sourceId}`);
        tracedSourceIds.add(sourceId);
      }
      for (const implementationRef of requirement.implementedBy) {
        if (resolveRepoRef(implementationRef) !== implementation) {
          findings.push(
            `${unit.ref}: requirement ${requirement.id} must map to local implementation`,
          );
        }
      }
      for (const caseId of requirement.evaluationCaseIds) {
        if (!caseIds.has(caseId)) findings.push(`${unit.ref}: unknown evaluation case ${caseId}`);
        tracedCaseIds.add(caseId);
      }
    }
    for (const sourceId of sourceIds) {
      if (!tracedSourceIds.has(sourceId)) {
        findings.push(`${unit.ref}: research source ${sourceId} is not used by a requirement`);
      }
    }
    for (const caseId of caseIds) {
      if (!tracedCaseIds.has(caseId)) {
        findings.push(`${unit.ref}: evaluation case ${caseId} is not traced to a requirement`);
      }
    }
    const descriptorRequirementIds = new Set(unit.record.requirementRefs);
    if (
      descriptorRequirementIds.size !== requirementIds.size ||
      [...descriptorRequirementIds].some(id => !requirementIds.has(id))
    ) {
      findings.push(`${unit.ref}: requirementRefs must exactly match research requirements`);
    }
  }

  if (!options.skipCatalogScan) {
    for (const file of walk(COMPONENTS_ROOT)) {
      if (
        file.includes(`${path.sep}algorithms${path.sep}`) &&
        /catalog\.json$/i.test(path.basename(file))
      ) {
        findings.push(`${rel(file)}: central algorithm catalogs are prohibited`);
      }
    }
    const formerGlobalRoot = path.resolve(COMPONENTS_ROOT, '../algorithms');
    if (fs.existsSync(formerGlobalRoot) && walk(formerGlobalRoot).length) {
      findings.push(`${rel(formerGlobalRoot)}: former global algorithm source must remain removed`);
    }
  }
  return findings.sort();
}

function main() {
  const units = loadUnits();
  const findings = validateUnits(units);
  if (findings.length) {
    process.stderr.write(`${findings.join('\n')}\n`);
    return 1;
  }
  process.stdout.write(
    `Component algorithm check passed (${units.length} component-owned algorithms)\n`,
  );
  return 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { loadUnits, validateUnits };
