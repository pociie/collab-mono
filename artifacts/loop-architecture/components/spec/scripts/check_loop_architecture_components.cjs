#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const COMPONENTS_ROOT = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(COMPONENTS_ROOT, '../../..');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../schemas/loop-architecture-component.schema.json')),
);
const COMPLIANCE_SCHEMA = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../schemas/component-compliance.schema.json')),
);
const FORBIDDEN_KEYS = new Set([
  'decisionSteps',
  'routingDimensions',
  'communicationTopology',
  'memberPolicy',
  'roleBindings',
  'command',
  'workerId',
  'taskId',
  'sessionId',
  'runtimeHandle',
  'privateReasoning',
]);
const ROLE_ROOTS = {
  routing_pattern: ['artifacts/loop-architecture/components/execution-routing/patterns/'],
  workflow_pattern: ['artifacts/loop-architecture/components/agentic-architecture/patterns/'],
  coordination_pattern: [
    'artifacts/loop-architecture/components/agent-architecture-coordination/patterns/',
  ],
  agent_architecture: ['artifacts/agents/'],
  agent_swarm: ['artifacts/agent-swarms/'],
};
const COMPONENT_OWNED_PATTERN_ROLES = new Set([
  'routing_pattern',
  'workflow_pattern',
  'coordination_pattern',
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
    .filter(file => path.basename(file) === 'component.json')
    .sort()
    .map(file => ({ file, ref: rel(file), record: JSON.parse(fs.readFileSync(file, 'utf8')) }));
}

function resolveRef(ref) {
  if (typeof ref !== 'string' || !ref.startsWith('artifacts/')) return null;
  const resolved = path.resolve(REPO_ROOT, ref);
  return resolved.startsWith(REPO_ROOT + path.sep) ? resolved : null;
}

function collectForbidden(value, pointer = '$', findings = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectForbidden(item, `${pointer}[${index}]`, findings));
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key))
        findings.push(`${pointer}.${key}: forbidden inline or runtime field`);
      collectForbidden(item, `${pointer}.${key}`, findings);
    }
  }
  return findings;
}

function readKind(file) {
  if (path.extname(file) !== '.json') return path.extname(file) === '.md' ? 'document' : 'source';
  return JSON.parse(fs.readFileSync(file, 'utf8')).kind || 'json';
}

function sameMembers(left, right) {
  return left.length === right.length && left.every(value => right.includes(value));
}

function validateUnits(units) {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(SCHEMA);
  const validateCompliance = ajv.compile(COMPLIANCE_SCHEMA);
  const findings = [];
  const ids = new Set();

  for (const unit of units) {
    findings.push(...collectForbidden(unit.record).map(item => `${unit.ref}: ${item}`));
    if (JSON.stringify(unit.record).includes('artifacts/loop-architecture/package/')) {
      findings.push(`${unit.ref}: package dependencies are prohibited from native components`);
    }
    if (!validate(unit.record)) {
      for (const error of validate.errors || []) {
        findings.push(`${unit.ref}: schema${error.instancePath} ${error.message}`);
      }
      continue;
    }
    if (ids.has(unit.record.id)) findings.push(`${unit.ref}: duplicate id ${unit.record.id}`);
    ids.add(unit.record.id);
    const componentRoot = path.dirname(unit.file);
    const expectedComplianceRef = rel(path.join(componentRoot, 'compliance/requirements.json'));
    if (unit.record.complianceRef !== expectedComplianceRef) {
      findings.push(`${unit.ref}: complianceRef must equal ${expectedComplianceRef}`);
    }
    const complianceFile = resolveRef(unit.record.complianceRef);
    const compliance =
      complianceFile && fs.existsSync(complianceFile)
        ? JSON.parse(fs.readFileSync(complianceFile, 'utf8'))
        : null;
    if (!compliance) {
      findings.push(`${unit.ref}: complianceRef does not resolve`);
    } else if (!validateCompliance(compliance)) {
      for (const error of validateCompliance.errors || []) {
        findings.push(`${unit.ref}: compliance schema${error.instancePath} ${error.message}`);
      }
    } else {
      if (compliance.componentRef !== unit.ref) {
        findings.push(`${unit.ref}: compliance must bind the exact component`);
      }
      const portComparisons = [
        ['requiredInputPortIds', unit.record.inputPorts.map(port => port.id)],
        ['requiredOutputPortIds', unit.record.outputPorts.map(port => port.id)],
        ['requiredArtifactPortIds', unit.record.artifactPorts.map(port => port.id)],
      ];
      for (const [field, actual] of portComparisons) {
        if (!sameMembers(compliance[field], actual)) {
          findings.push(`${unit.ref}: compliance ${field} must match component ports`);
        }
      }
      if (compliance.failureDisposition !== unit.record.failureDisposition) {
        findings.push(`${unit.ref}: compliance failureDisposition must match component`);
      }
      const algorithmPortRefs = unit.record.artifactPorts
        .filter(port => port.role === 'architecture_algorithm')
        .flatMap(port => port.defaultArtifactRefs);
      if (!sameMembers(compliance.localAlgorithmRefs, algorithmPortRefs)) {
        findings.push(`${unit.ref}: compliance localAlgorithmRefs must match algorithm ports`);
      }
      const localAlgorithmRoot = `${rel(componentRoot)}/algorithms/`;
      for (const algorithmRef of compliance.localAlgorithmRefs) {
        if (!algorithmRef.startsWith(localAlgorithmRoot)) {
          findings.push(`${unit.ref}: algorithm must be owned beneath ${localAlgorithmRoot}`);
          continue;
        }
        const algorithmFile = resolveRef(algorithmRef);
        const algorithm =
          algorithmFile && fs.existsSync(algorithmFile)
            ? JSON.parse(fs.readFileSync(algorithmFile, 'utf8'))
            : null;
        if (
          algorithm?.kind !== 'architecture-algorithm/v1' ||
          algorithm.componentRef !== unit.ref
        ) {
          findings.push(`${unit.ref}: local algorithm must bind back to its component`);
          continue;
        }
        const checks = [...algorithm.evaluation.requiredChecks, 'research_traceability'];
        if (!sameMembers(compliance.requiredAlgorithmChecks, checks)) {
          findings.push(`${unit.ref}: compliance checks must match algorithm qualification`);
        }
      }
    }
    const portIds = new Set();
    for (const port of unit.record.artifactPorts) {
      if (portIds.has(port.id)) findings.push(`${unit.ref}: duplicate artifact port ${port.id}`);
      portIds.add(port.id);
      for (const root of ROLE_ROOTS[port.role] || []) {
        if (!port.acceptedRoots.includes(root)) {
          findings.push(`${unit.ref}: ${port.id} must accept its owner root ${root}`);
        }
      }
      if (port.role === 'architecture_algorithm') {
        const localAlgorithmRoot = `${rel(componentRoot)}/algorithms/`;
        if (port.acceptedRoots.length !== 1 || port.acceptedRoots[0] !== localAlgorithmRoot) {
          findings.push(`${unit.ref}: ${port.id} must accept only its local algorithm root`);
        }
      }
      for (const ref of port.defaultArtifactRefs) {
        if (
          ref.includes('/package/') &&
          [
            'routing_pattern',
            'workflow_pattern',
            'coordination_pattern',
            'architecture_algorithm',
          ].includes(port.role)
        ) {
          findings.push(
            `${unit.ref}: ${port.id} cannot use a package contract as semantic meaning`,
          );
        }
        if (!port.acceptedRoots.some(root => ref.startsWith(root))) {
          findings.push(`${unit.ref}: ${ref} is outside accepted roots for ${port.id}`);
          continue;
        }
        const resolved = resolveRef(ref);
        if (!resolved || !fs.existsSync(resolved)) {
          findings.push(`${unit.ref}: unresolved default artifact ${ref}`);
          continue;
        }
        const kind = readKind(resolved);
        if (!port.expectedKinds.includes(kind)) {
          findings.push(`${unit.ref}: ${ref} kind ${kind} is incompatible with ${port.id}`);
        }
        if (COMPONENT_OWNED_PATTERN_ROLES.has(port.role)) {
          const pattern = JSON.parse(fs.readFileSync(resolved, 'utf8'));
          if (pattern.componentRef !== unit.ref) {
            findings.push(
              `${unit.ref}: ${ref} must bind back to the component that injects its framework policy`,
            );
          }
        }
      }
    }
    for (const list of [unit.record.inputPorts, unit.record.outputPorts]) {
      const seen = new Set();
      for (const port of list) {
        if (seen.has(port.id)) findings.push(`${unit.ref}: duplicate data port ${port.id}`);
        seen.add(port.id);
        if (port.valueKind !== 'artifact_ref' && port.artifactKinds.length) {
          findings.push(
            `${unit.ref}: ${port.id} declares artifact kinds but is not an artifact_ref`,
          );
        }
      }
    }
  }
  const coordination = units.find(
    unit => unit.record.id === 'loop-architecture-component:agent-architecture-coordination',
  );
  if (coordination) {
    const roles = new Set(coordination.record.artifactPorts.map(port => port.role));
    for (const required of [
      'coordination_pattern',
      'agent_architecture',
      'agent_swarm',
      'architecture_algorithm',
    ]) {
      if (!roles.has(required))
        findings.push(`${coordination.ref}: missing required injected role ${required}`);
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
  process.stdout.write(`Loop Architecture component check passed (${units.length} components)\n`);
  return 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { loadUnits, validateUnits };
