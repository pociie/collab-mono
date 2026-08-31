'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { checkBlueprint, computedDigest } = require('./check_dynamic_agent_blueprint.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const EXAMPLE = path.join(PACKAGE, 'examples/dynamic-agent-blueprint.example.json');

function loadJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function setPath(target, dottedPath, value) {
  const parts = dottedPath.split('.');
  let cursor = target;
  for (const part of parts.slice(0, -1)) cursor = cursor[part];
  cursor[parts.at(-1)] = value;
}

function redigest(blueprint) {
  blueprint.integrity.blueprintDigest = computedDigest(blueprint);
  return blueprint;
}

test('valid example is accepted', () => {
  const blueprint = loadJson(EXAMPLE);
  assert.deepEqual(checkBlueprint(blueprint), []);
});

for (const fixtureName of [
  'invalid-authority-expansion.patch.json',
  'invalid-self-validation.patch.json',
]) {
  test(`negative mutation reports ${fixtureName}`, () => {
    const fixture = loadJson(path.join(PACKAGE, 'fixtures', fixtureName));
    const blueprint = clone(loadJson(EXAMPLE));
    setPath(blueprint, fixture.set.path, fixture.set.value);
    redigest(blueprint);
    const ids = checkBlueprint(blueprint).map(finding => finding.id);
    assert.ok(ids.includes(fixture.expectedFinding), JSON.stringify(ids));
  });
}

test('digest is deterministic across object key order', () => {
  const blueprint = loadJson(EXAMPLE);
  const reordered = Object.fromEntries(Object.entries(blueprint).reverse());
  assert.equal(computedDigest(blueprint), computedDigest(reordered));
});

test('Dynamic Agent v3 cannot prescribe an Agency action or delegation menu', () => {
  const blueprint = clone(loadJson(EXAMPLE));
  blueprint.agency = {
    initiativeActions: ['investigate', 'delegate'],
    delegation: { maximumDepth: 1, maximumChildren: 1 },
  };
  redigest(blueprint);
  const findings = checkBlueprint(blueprint);
  assert.ok(
    findings.some(
      finding => finding.id === 'schema' && finding.reason.includes('must NOT be valid'),
    ),
    JSON.stringify(findings),
  );
});

test('Dynamic Agent v3 subject must align with the Persona objective', () => {
  const blueprint = clone(loadJson(EXAMPLE));
  blueprint.subject.objectiveRef = 'objective:other';
  redigest(blueprint);
  const ids = checkBlueprint(blueprint).map(finding => finding.id);
  assert.ok(ids.includes('subject_persona_objective_mismatch'), JSON.stringify(ids));
});

test('Dynamic Agent v3 Persona must preserve its non-authority boundary', () => {
  const blueprint = clone(loadJson(EXAMPLE));
  blueprint.persona.mustNotImply = blueprint.persona.mustNotImply.filter(
    item => item !== 'identity',
  );
  redigest(blueprint);
  const ids = checkBlueprint(blueprint).map(finding => finding.id);
  assert.ok(ids.includes('persona_v3_non_authority_boundary_missing'), JSON.stringify(ids));
});

test('Dynamic Agent v3 rejects an embedded Domain Language policy', () => {
  const blueprint = clone(loadJson(EXAMPLE));
  blueprint.domainLanguage = { homeBoundedContextId: 'bounded-context:fixed' };
  redigest(blueprint);
  const findings = checkBlueprint(blueprint);
  assert.ok(
    findings.some(
      finding => finding.id === 'schema' && finding.reason.includes('additional properties'),
    ),
    JSON.stringify(findings),
  );
});
