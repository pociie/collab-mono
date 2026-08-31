#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');

const packageRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(__dirname, '../../../../..');
const schema = JSON.parse(
  fs.readFileSync(path.join(packageRoot, 'schemas/readiness-review.schema.json'), 'utf8'),
);
const minimalSchema = JSON.parse(
  fs.readFileSync(path.join(packageRoot, 'schemas/minimal-phase-entry.schema.json'), 'utf8'),
);
const fixturePath = path.join(packageRoot, 'schemas/fixtures/readiness-review-v2.valid.json');
const minimalFixturePath = path.join(
  packageRoot,
  'schemas/fixtures/minimal-phase-entry-v1.valid.json',
);
const vocabularyPath = path.join(
  repositoryRoot,
  'artifacts/agent-loop/work/issue-worktree-orchestration/harness-phase/vocabularies/phase-communication-policy-vocabulary.json',
);
const vocabulary = JSON.parse(fs.readFileSync(vocabularyPath, 'utf8'));
const methodIds = new Set(vocabulary.communicationMethods.map(({ id }) => id));
const validateSchema = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
const validateMinimalSchema = new Ajv2020({ allErrors: true, strict: false }).compile(
  minimalSchema,
);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function validateDocument(document, label) {
  const issues = [];
  const validator =
    document.contractVersion === 'minimal-phase-entry/v1' ? validateMinimalSchema : validateSchema;
  if (!validator(document)) {
    issues.push(
      ...validator.errors.map(error => `${label}${error.instancePath}: ${error.message}`),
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
const minimalFixture = readJson(minimalFixturePath);
issues.push(...validateDocument(minimalFixture, 'minimal positive fixture'));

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

const humanInputBypass = structuredClone(minimalFixture);
humanInputBypass.authority.status = 'human_input_required';
humanInputBypass.humanDecision = {
  status: 'required',
  requestRef: 'request:human-decision',
  missingDecision: 'Choose the compatibility behavior.',
  whyRequired: 'The choice changes user-visible behavior.',
  recommendedChoice: 'Preserve compatibility.',
  resumeAction: 'Resume the same phase after the response.',
};
if (validateMinimalSchema(humanInputBypass)) {
  issues.push(
    'negative fixture: minimal phase entry allowed execution while human input is required',
  );
}

const repeatedDeclaredSuccessorAudit = structuredClone(minimalFixture);
repeatedDeclaredSuccessorAudit.budgets.successorAudits = 1;
repeatedDeclaredSuccessorAudit.successor.maxAudits = 1;
if (validateMinimalSchema(repeatedDeclaredSuccessorAudit)) {
  issues.push('negative fixture: minimal phase entry allowed audit for a declared successor');
}

for (const argument of process.argv.slice(2)) {
  const filePath = path.resolve(process.cwd(), argument);
  issues.push(...validateDocument(readJson(filePath), argument));
}

const result = {
  ok: issues.length === 0,
  schema: schema.$id,
  contractVersions: [fixture.contractVersion, minimalFixture.contractVersion],
  canonicalCommunicationMethods: methodIds.size,
  checkedDocuments: 2 + process.argv.slice(2).length,
  issues,
};

process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
process.exitCode = result.ok ? 0 : 1;
