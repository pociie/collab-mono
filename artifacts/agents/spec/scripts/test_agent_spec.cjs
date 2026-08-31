#!/usr/bin/env node

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const YAML = require('yaml');
const {
  checkRepository,
  validateArchitecture,
  validateContext,
  validateProjectProfile,
} = require('./check_agent_spec.cjs');

const root = process.cwd();
const architectureRef =
  'artifacts/agents/requirement-realization/architectures/requirement-realization.pipeline.json';
const contextRef = 'artifacts/agents/requirement-realization/composition.json';
const profileRef = 'artifacts/agents/requirement-realization/agents/independent-validator.yaml';
const authorityMap = JSON.parse(
  fs.readFileSync(path.join(root, 'artifacts/agents/agent-authority-map.json'), 'utf8'),
);
const mappedProfiles = new Map(authorityMap.profiles.map(item => [item.profileRef, item]));

test('current reusable Agent artifacts conform to the shared spec', () => {
  assert.deepEqual(checkRepository().issues, []);
});

test('a profile without one purpose fails the shared profile shape', () => {
  const profile = YAML.parse(fs.readFileSync(path.join(root, profileRef), 'utf8'));
  delete profile.role.purpose;
  const issues = validateProjectProfile(profile, profileRef, mappedProfiles.get(profileRef));
  assert.ok(issues.some(item => item.includes("must have required property 'purpose'")));
});

test('a native profile does not require central registration', () => {
  const nativeRef =
    'artifacts/agents/execution-preparation/agents/execution-preparation-curator.yaml';
  const profile = YAML.parse(fs.readFileSync(path.join(root, nativeRef), 'utf8'));
  assert.deepEqual(validateProjectProfile(profile, nativeRef, undefined), []);
});

test('a v2 native profile must own an explicit responsibility boundary', () => {
  const nativeRef =
    'artifacts/agents/execution-preparation/agents/execution-preparation-curator.yaml';
  const profile = YAML.parse(fs.readFileSync(path.join(root, nativeRef), 'utf8'));
  delete profile.role.responsibility;
  const issues = validateProjectProfile(profile, nativeRef, undefined);
  assert.ok(issues.some(item => item.includes("must have required property 'responsibility'")));
});

test('a v4 Agent profile must bind one valid Agency envelope', () => {
  const ref = 'artifacts/agents/evidence-governance/agents/engineering-workset-lane-operator.yaml';
  const profile = YAML.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  delete profile.role.agency_contract_ref;
  const issues = validateProjectProfile(profile, ref, mappedProfiles.get(ref));
  assert.ok(issues.some(item => item.includes('agency_contract_ref')));
});

test('a v4 Agent profile binds Persona without a fixed Domain Language envelope', () => {
  const ref = 'artifacts/agents/evidence-governance/agents/engineering-workset-lane-operator.yaml';
  const profile = YAML.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  delete profile.role.persona_contract_ref;
  const issues = validateProjectProfile(profile, ref, mappedProfiles.get(ref));
  assert.ok(issues.some(item => item.includes('persona_contract_ref')));
});

test('an Agency-aware Architecture cannot make its validator an objective subject', () => {
  const ref =
    'artifacts/agents/evidence-governance/architectures/persistent-engineering-workset-lanes.hierarchical-delegation.json';
  const architecture = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  architecture.subjectPolicy.subjectRoleIds.push('lane-settlement-validator');
  const issues = validateArchitecture(architecture, ref, mappedProfiles);
  assert.ok(issues.some(item => item.includes('validator role cannot be')));
});

test('a v3 Architecture rejects embedded semantic coordination policy', () => {
  const ref =
    'artifacts/agents/evidence-governance/architectures/persistent-engineering-workset-lanes.hierarchical-delegation.json';
  const architecture = JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
  architecture.semanticCoordinationPolicy = { contextMapRef: 'architecture-specific-context-map' };
  const issues = validateArchitecture(architecture, ref, mappedProfiles);
  assert.ok(issues.some(item => item.includes('schema')));
});

test('an Agent Architecture cannot collapse author and validator roles', () => {
  const architecture = JSON.parse(fs.readFileSync(path.join(root, architectureRef), 'utf8'));
  architecture.independence.validatorRoleIds = ['builder'];
  const issues = validateArchitecture(architecture, architectureRef, mappedProfiles);
  assert.ok(issues.some(item => item.includes('author-validator overlap builder')));
});

test('an Agent Context must cover every profile it owns', () => {
  const context = JSON.parse(fs.readFileSync(path.join(root, contextRef), 'utf8'));
  context.profileRefs.pop();
  const profileFiles = fs
    .readdirSync(path.join(root, 'artifacts/agents/requirement-realization/agents'))
    .filter(name => name.endsWith('.yaml'))
    .map(name => `artifacts/agents/requirement-realization/agents/${name}`)
    .sort();
  const issues = validateContext(context, contextRef, profileFiles, [architectureRef]);
  assert.ok(issues.some(item => item.includes('profileRefs must exactly cover context profiles')));
});
