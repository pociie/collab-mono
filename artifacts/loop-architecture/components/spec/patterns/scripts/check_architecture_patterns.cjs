#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const COMPONENTS_ROOT = path.resolve(__dirname, '../../..');
const REPO_ROOT = path.resolve(COMPONENTS_ROOT, '../../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../schemas/architecture-pattern.schema.json')),
);
const NATIVE_NAMES = new Set([
  'routing-policy.json',
  'workflow-pattern.json',
  'coordination-policy.json',
]);
const FORBIDDEN_KEYS = new Set([
  'command',
  'credentials',
  'workerId',
  'taskId',
  'sessionId',
  'runtimeHandle',
  'privateReasoning',
]);
const COMPONENT_BY_DOMAIN = {
  routing: {
    ref: 'artifacts/loop-architecture/components/execution-routing/component.json',
    id: 'loop-architecture-component:execution-routing',
    patternRoot: 'artifacts/loop-architecture/components/execution-routing/patterns/',
  },
  workflow: {
    ref: 'artifacts/loop-architecture/components/agentic-architecture/component.json',
    id: 'loop-architecture-component:agentic-architecture',
    patternRoot: 'artifacts/loop-architecture/components/agentic-architecture/patterns/',
  },
  coordination: {
    ref: 'artifacts/loop-architecture/components/agent-architecture-coordination/component.json',
    id: 'loop-architecture-component:agent-architecture-coordination',
    patternRoot: 'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/',
  },
};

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
  return Object.values(COMPONENT_BY_DOMAIN)
    .flatMap(owner => walk(path.resolve(REPO_ROOT, owner.patternRoot)))
    .filter(file => NATIVE_NAMES.has(path.basename(file)))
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

function resolveRef(ref) {
  if (typeof ref !== 'string' || !ref.startsWith('artifacts/')) return null;
  const resolved = path.resolve(REPO_ROOT, ref);
  return resolved.startsWith(REPO_ROOT + path.sep) ? resolved : null;
}

function validateUnits(units, options = {}) {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(SCHEMA);
  const findings = [];
  const byRef = new Map(units.map(unit => [unit.ref, unit]));
  const ids = new Set();

  for (const unit of units) {
    findings.push(...collectForbidden(unit.record).map(item => `${unit.ref}: ${item}`));
    if (JSON.stringify(unit.record).includes('artifacts/loop-architecture/package/')) {
      findings.push(`${unit.ref}: package dependencies are prohibited from native patterns`);
    }
    if (!validate(unit.record)) {
      for (const error of validate.errors || []) {
        findings.push(`${unit.ref}: schema${error.instancePath} ${error.message}`);
      }
      continue;
    }
    if (ids.has(unit.record.id)) findings.push(`${unit.ref}: duplicate id ${unit.record.id}`);
    ids.add(unit.record.id);

    const expectedComponent = COMPONENT_BY_DOMAIN[unit.record.domain];
    const componentFile = resolveRef(unit.record.componentRef);
    const component =
      componentFile && fs.existsSync(componentFile)
        ? JSON.parse(fs.readFileSync(componentFile, 'utf8'))
        : null;
    if (
      unit.record.componentRef !== expectedComponent.ref ||
      component?.kind !== 'loop-architecture-component/v1' ||
      component.id !== expectedComponent.id
    ) {
      findings.push(
        `${unit.ref}: ${unit.record.domain} pattern must bind owning component ${expectedComponent.ref}`,
      );
    }
    if (!unit.ref.startsWith(expectedComponent.patternRoot)) {
      findings.push(
        `${unit.ref}: ${unit.record.domain} pattern must be placed under ${expectedComponent.patternRoot}`,
      );
    }

    const expectedName = `${unit.record.domain === 'routing' ? 'routing-policy' : unit.record.domain === 'workflow' ? 'workflow-pattern' : 'coordination-policy'}.json`;
    if (path.basename(unit.file) !== expectedName) {
      findings.push(`${unit.ref}: native filename must equal ${expectedName}`);
    }
    const semanticRefs = [];
    if (unit.record.domain === 'routing')
      semanticRefs.push([unit.record.routing.algorithmRef, 'architecture-algorithm/v1']);
    if (unit.record.domain === 'workflow') {
      semanticRefs.push([unit.record.workflow.coordinationPolicyRef, 'architecture-pattern/v1']);
      semanticRefs.push([
        unit.record.workflow.qualificationAlgorithmRef,
        'architecture-algorithm/v1',
      ]);
    }
    if (unit.record.domain === 'coordination')
      semanticRefs.push([
        unit.record.coordination.closureAlgorithmRef,
        'architecture-algorithm/v1',
      ]);

    for (const [ref, kind] of semanticRefs) {
      const nativeRoots =
        kind === 'architecture-pattern/v1'
          ? [COMPONENT_BY_DOMAIN.coordination.patternRoot]
          : unit.record.domain === 'routing'
            ? ['artifacts/loop-architecture/components/execution-routing/algorithms/']
            : unit.record.domain === 'workflow'
              ? ['artifacts/loop-architecture/components/agentic-architecture/algorithms/']
              : [
                  'artifacts/loop-architecture/components/agent-architecture-coordination/algorithms/',
                ];
      if (!nativeRoots.some(root => ref.startsWith(root))) {
        findings.push(`${unit.ref}: semantic ref must resolve to a native descriptor: ${ref}`);
        continue;
      }
      const resolved = resolveRef(ref);
      if (!resolved || !fs.existsSync(resolved)) {
        findings.push(`${unit.ref}: unresolved semantic ref ${ref}`);
        continue;
      }
      const target = byRef.get(ref)?.record || JSON.parse(fs.readFileSync(resolved, 'utf8'));
      if (target.kind !== kind) findings.push(`${unit.ref}: ${ref} must have kind ${kind}`);
      if (
        kind === 'architecture-algorithm/v1' &&
        target.componentRef !== unit.record.componentRef
      ) {
        findings.push(`${unit.ref}: algorithm must be owned by the pattern component`);
      }
      if (unit.record.domain === 'workflow' && kind === 'architecture-pattern/v1') {
        if (
          target.domain !== 'coordination' ||
          target.coordination?.patternId !== unit.record.workflow.patternId
        ) {
          findings.push(
            `${unit.ref}: coordination policy must match pattern ${unit.record.workflow.patternId}`,
          );
        }
      }
    }
  }

  if (!options.skipCatalogScan) {
    for (const owner of Object.values(COMPONENT_BY_DOMAIN)) {
      for (const file of walk(path.resolve(REPO_ROOT, owner.patternRoot))) {
        if (/catalog\.json$/i.test(path.basename(file))) {
          findings.push(`${rel(file)}: central semantic catalogs are prohibited`);
        }
      }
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
  const counts = Object.fromEntries(
    ['routing', 'workflow', 'coordination'].map(domain => [
      domain,
      units.filter(unit => unit.record.domain === domain).length,
    ]),
  );
  process.stdout.write(
    `Architecture pattern check passed (${counts.routing} routing, ${counts.workflow} workflow, ${counts.coordination} coordination)\n`,
  );
  return 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { loadUnits, validateUnits };
