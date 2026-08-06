#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');

const packageRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(__dirname, '../../../../..');
const schema = JSON.parse(
  fs.readFileSync(path.join(packageRoot, 'schemas/readiness-review.schema.json'), 'utf8'),
);
const fixturePath = path.join(packageRoot, 'schemas/fixtures/readiness-review-v2.valid.json');
const vocabularyPath = path.join(
  repositoryRoot,
  'artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-communication-policy-vocabulary.json',
);
const vocabulary = JSON.parse(fs.readFileSync(vocabularyPath, 'utf8'));
const methodIds = new Set(vocabulary.communicationMethods.map(({ id }) => id));
const validateSchema = new Ajv2020({ allErrors: true, strict: false }).compile(schema);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function validateDocument(document, label) {
  const issues = [];
  if (!validateSchema(document)) {
    issues.push(
      ...validateSchema.errors.map(error => `${label}${error.instancePath}: ${error.message}`),
    );
  }

  for (const policy of document.communicationPolicies ?? []) {
    if (!methodIds.has(policy.methodRef)) {
      issues.push(`${label}: unknown communication methodRef ${JSON.stringify(policy.methodRef)}`);
    }
  }
  return issues;
}

const fixture = readJson(fixturePath);
const issues = validateDocument(fixture, 'positive fixture');

const missingCollaborationGroups = structuredClone(fixture);
delete missingCollaborationGroups.communicationPolicies;
delete missingCollaborationGroups.handoffPolicies;
delete missingCollaborationGroups.checkpointPolicy;
if (validateSchema(missingCollaborationGroups)) {
  issues.push('negative fixture: readiness v2 accepted missing collaboration groups');
}

const unknownMethod = structuredClone(fixture);
unknownMethod.communicationPolicies[0].methodRef = 'unknown_method';
if (validateDocument(unknownMethod, 'negative method fixture').length === 0) {
  issues.push('negative fixture: readiness v2 accepted an unknown communication method');
}

for (const argument of process.argv.slice(2)) {
  const filePath = path.resolve(process.cwd(), argument);
  issues.push(...validateDocument(readJson(filePath), argument));
}

const result = {
  ok: issues.length === 0,
  schema: schema.$id,
  contractVersion: fixture.contractVersion,
  canonicalCommunicationMethods: methodIds.size,
  checkedDocuments: 1 + process.argv.slice(2).length,
  issues,
};

process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
process.exitCode = result.ok ? 0 : 1;
