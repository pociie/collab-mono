#!/usr/bin/env node

const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const projectRoot = resolve(__dirname, '../../../../../..');
const pairs = [
  [
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/schemas/knowledge-source-policy.schema.json',
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/examples/knowledge-source-policy.example.json',
  ],
  [
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/schemas/knowledge-corpus-projection.schema.json',
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/examples/knowledge-corpus-projection.example.json',
  ],
  [
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/schemas/knowledge-corpus-sync-observation.schema.json',
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-store-projection/examples/knowledge-corpus-sync-observation.example.json',
  ],
  [
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/schemas/knowledge-context-assessment.schema.json',
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-context-assessment/examples/knowledge-context-assessment.example.json',
  ],
  [
    'artifacts/agent-loop/assessment/engineering-evaluation/knowledge-offline-evaluation/schemas/knowledge-offline-gate-evaluation.schema.json',
    'artifacts/agent-loop/assessment/engineering-evaluation/knowledge-offline-evaluation/examples/knowledge-offline-gate-evaluation.example.json',
  ],
  [
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-consumption/schemas/agent-knowledge-consumption-receipt.schema.json',
    'artifacts/agent-loop/execution-preparation/context-resolution/knowledge-consumption/examples/agent-knowledge-consumption-receipt.example.json',
  ],
];

function inspectSchemaExample(schema, value) {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(schema);
  validate(value);
  return validate.errors ?? [];
}

function inspectKnowledgeContractSchemas(root = projectRoot) {
  const findings = [];
  for (const [schemaPath, examplePath] of pairs) {
    try {
      const schema = JSON.parse(readFileSync(resolve(root, schemaPath), 'utf8'));
      const value = JSON.parse(readFileSync(resolve(root, examplePath), 'utf8'));
      for (const error of inspectSchemaExample(schema, value)) {
        findings.push(`${examplePath}${error.instancePath}: ${error.message}`);
      }
    } catch (error) {
      findings.push(`${schemaPath}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return {
    schemaVersion: 'knowledge-contract-schema-fitness-report/v1',
    status: findings.length ? 'blocked' : 'accepted',
    acceptedAsEvidence: findings.length === 0,
    authorityEffect: 'none',
    pairCount: pairs.length,
    findings,
  };
}

if (require.main === module) {
  const report = inspectKnowledgeContractSchemas();
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.findings.length ? 1 : 0;
}

module.exports = { inspectKnowledgeContractSchemas, inspectSchemaExample };
