'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const {
  checkBlueprint,
  computedDigest,
  patternResolutionFindings,
  resolvePatternStack,
} = require('./check_dynamic_loop_blueprint.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const EXAMPLE = path.join(PACKAGE, 'examples/dynamic-loop-blueprint.example.json');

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
  assert.deepEqual(checkBlueprint(loadJson(EXAMPLE)), []);
});

test('legacy aliases resolve to canonical kernels plus modifiers', () => {
  const aliases = [
    'deterministic_sequence',
    'parallel_fanout_fanin',
    'manager_workers',
    'bounded_handoff',
    'evaluator_optimizer',
    'bounded_orchestrator_workers',
  ];
  const resolved = resolvePatternStack(aliases);
  assert.deepEqual(
    resolved.map(item => item.kernelId),
    [
      'pipeline',
      'fan_out_fan_in',
      'supervisor',
      'expert_pool',
      'generator_validator',
      'hierarchical_delegation',
    ],
  );
  assert.ok(resolved.every(item => item.compositionModifiers.length > 0));
});

test('blueprint schema and alias registry sets are bijective', () => {
  const blueprint = loadJson(EXAMPLE);
  const aliases = loadJson(path.join(PACKAGE, 'vocabularies/pattern-alias-resolution.json'));
  const schema = loadJson(path.join(PACKAGE, 'schemas/dynamic-loop-blueprint.schema.json'));
  assert.deepEqual(patternResolutionFindings(blueprint), []);
  aliases.aliases.pop();
  assert.ok(
    patternResolutionFindings(blueprint, aliases, undefined, schema).some(
      item => item.id === 'pattern_alias_set_mismatch',
    ),
  );
});

test('alias resolution accepts only the pinned canonical kernel registry', () => {
  const blueprint = loadJson(EXAMPLE);
  const source = loadJson(path.join(PACKAGE, 'vocabularies/pattern-alias-resolution.json'));
  for (const kernelRegistryRef of [
    '../workflow-pattern-registry-contract/registries/workflow-pattern-kernels.json',
    'artifacts/loop-architecture/package/unrelated/registries/workflow-pattern-kernels.json',
  ]) {
    const aliases = clone(source);
    aliases.kernelRegistryRef = kernelRegistryRef;
    const findingIds = patternResolutionFindings(blueprint, aliases).map(item => item.id);
    assert.ok(findingIds.includes('pattern_alias_registry_schema'));
    assert.ok(findingIds.includes('untrusted_pattern_alias_kernel_registry_ref'));
  }
});

test('unknown aliases make a blueprint untranslatable', () => {
  const blueprint = loadJson(EXAMPLE);
  blueprint.patternStack.push('orca_provider_pattern');
  redigest(blueprint);
  assert.ok(checkBlueprint(blueprint).some(item => item.id === 'untranslatable_pattern_stack'));
});

for (const fixtureName of ['invalid-covered-loop.patch.json', 'invalid-cycle.patch.json']) {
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
