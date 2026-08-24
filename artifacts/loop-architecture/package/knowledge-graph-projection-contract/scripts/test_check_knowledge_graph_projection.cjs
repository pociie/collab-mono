#!/usr/bin/env node

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validate } = require('./check_knowledge_graph_projection.cjs');

const baseline = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../examples/knowledge-graph-projection.example.json'),
    'utf8',
  ),
);
const clone = () => JSON.parse(JSON.stringify(baseline));
const cases = [];

function test(name, mutate, expected) {
  const candidate = clone();
  mutate(candidate);
  const issues = validate(candidate);
  if (expected === null) assert.deepEqual(issues, [], `${name}: ${issues.join('; ')}`);
  else assert.match(issues.join('\n'), expected, name);
  cases.push(name);
}

test('valid baseline', () => {}, null);
test(
  'rejects provider-private field',
  candidate => {
    candidate.provider = 'provider:example';
  },
  /adapter-private or raw content/,
);
test(
  'rejects unknown nested field',
  candidate => {
    candidate.sourceCatalog.providerHint = 'private';
  },
  /must NOT have additional properties/,
);
test(
  'requires source lineage',
  candidate => {
    candidate.edges[0].sourceRefs = [];
    candidate.edges[0].textUnitRefs = [];
    candidate.edges[0].claimRefs = [];
  },
  /requires source, TextUnit, or claim evidence/,
);
test(
  'rejects inferred override',
  candidate => {
    candidate.edges.push({
      ...candidate.edges[0],
      id: 'edge:model-inferred-duplicate',
      origin: 'model_inferred',
      lifecycle: 'candidate',
    });
  },
  /model-inferred edge duplicates higher-precedence edge/,
);
test(
  'requires safe fallback',
  candidate => {
    candidate.queryProfiles[1].fallback = 'graph_global';
  },
  /fallback must be catalog_lexical or hybrid/,
);
test(
  'requires tombstone agreement',
  candidate => {
    candidate.nodes[0].lifecycle = 'tombstone';
  },
  /is tombstone but absent from sync/,
);
test(
  'requires affected closure',
  candidate => {
    candidate.sync.changedSourceRefs = ['source:progressive-knowledge-page'];
    candidate.sync.projectionState = 'rebuild_required';
  },
  /sync.affectedRefs misses/,
);
test(
  'accepts complete affected closure',
  candidate => {
    candidate.sync.changedSourceRefs = ['source:progressive-knowledge-page'];
    candidate.sync.projectionState = 'rebuild_required';
    candidate.sync.affectedRefs = [
      'textunit:progressive-knowledge-claim',
      'node:progressive-knowledge',
      'node:knowledge-gap',
      'edge:progressive-knowledge-supports-gap',
      'view:progressive-knowledge-community',
    ];
    candidate.sync.rebuildReasonCodes = ['source_digest_changed'];
  },
  null,
);
test(
  'rejects derived authority',
  candidate => {
    candidate.derivedViews[0].authorityEffect = 'publication';
  },
  /authorityEffect must be none/,
);

console.log(`[knowledge graph tests] ok (${cases.length} cases)`);
