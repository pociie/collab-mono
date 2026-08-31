#!/usr/bin/env node

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const {
  inspectKnowledgeContractSchemas,
  inspectSchemaExample,
} = require('./check_knowledge_contract_schemas.cjs');

assert.deepEqual(inspectSchemaExample({ type: 'object', required: ['id'] }, { id: 'ok' }), []);
assert.ok(inspectSchemaExample({ type: 'object', required: ['id'] }, {}).length > 0);

const repository = inspectKnowledgeContractSchemas();
assert.equal(repository.acceptedAsEvidence, true, repository.findings.join('\n'));
assert.equal(repository.pairCount, 6);
assert.equal(repository.authorityEffect, 'none');

const packageRoot = resolve(
  'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection',
);
const projectionSchema = JSON.parse(
  readFileSync(resolve(packageRoot, 'schemas/knowledge-corpus-projection.schema.json'), 'utf8'),
);
const projection = JSON.parse(
  readFileSync(resolve(packageRoot, 'examples/knowledge-corpus-projection.example.json'), 'utf8'),
);
delete projection.items[0].accessClass;
assert.ok(inspectSchemaExample(projectionSchema, projection).length > 0);

const syncSchema = JSON.parse(
  readFileSync(
    resolve(packageRoot, 'schemas/knowledge-corpus-sync-observation.schema.json'),
    'utf8',
  ),
);
const sync = JSON.parse(
  readFileSync(
    resolve(packageRoot, 'examples/knowledge-corpus-sync-observation.example.json'),
    'utf8',
  ),
);
sync.catalog.provider = 'synthetic-provider';
assert.ok(inspectSchemaExample(syncSchema, sync).length > 0);

const consumptionRoot = resolve(
  'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-consumption',
);
const consumptionSchema = JSON.parse(
  readFileSync(
    resolve(consumptionRoot, 'schemas/agent-knowledge-consumption-receipt.schema.json'),
    'utf8',
  ),
);
const consumption = JSON.parse(
  readFileSync(
    resolve(consumptionRoot, 'examples/agent-knowledge-consumption-receipt.example.json'),
    'utf8',
  ),
);
consumption.consumptionState = 'accepted';
assert.ok(inspectSchemaExample(consumptionSchema, consumption).length > 0);
consumption.consumptionState = 'available';
consumption.channel = 'runtime_memory';
consumption.sourceNamespace = 'shared';
assert.ok(inspectSchemaExample(consumptionSchema, consumption).length > 0);

console.log('knowledge contract schema fitness tests: ok');
