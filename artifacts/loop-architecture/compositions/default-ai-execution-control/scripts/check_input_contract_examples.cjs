#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const ROOT = path.resolve(__dirname, '..');
const PAIRS = [
  {
    schema: 'schemas/prompt-work-request.v2.schema.json',
    example: 'examples/prompt-work-request.v2.example.json',
  },
  {
    schema: 'schemas/artifact-candidate-projection.v2.schema.json',
    example: 'examples/artifact-candidate-projection.v2.example.json',
  },
];

function readJson(ref) {
  return JSON.parse(fs.readFileSync(path.resolve(ROOT, ref), 'utf8'));
}

function semanticFindings(record, ref = '$') {
  const findings = [];

  if (
    record.kind === 'prompt-work-request/v2' &&
    record.objectiveRevision !== record.engineeringContext.engineeringObjective.objectiveRevision
  ) {
    findings.push(`${ref}: objective revisions must match`);
  }

  if (record.kind === 'artifact-candidate-projection/v2') {
    for (const [index, candidate] of record.candidates.entries()) {
      if (candidate.family !== 'knowledge') continue;
      const candidateRef = `${ref}.candidates[${index}]`;
      if (candidate.artifactKind !== 'knowledge')
        findings.push(`${candidateRef}: Knowledge candidate kind must normalize to knowledge`);
      if (candidate.qualification.state !== 'qualified') continue;

      const qualificationFacts = [
        [candidate.availability === 'available', 'must be available'],
        [candidate.observation.freshness === 'current', 'must be current'],
        [candidate.applicability.state === 'applicable', 'must be applicable'],
        [candidate.compatibility.state === 'compatible', 'must be compatible'],
        [candidate.knowledgeMetadata.sourceStatus === 'current', 'source status must be current'],
        [
          candidate.knowledgeMetadata.contentRevision === candidate.artifactRevision,
          'content revision must match the candidate artifact revision',
        ],
      ];
      for (const [valid, message] of qualificationFacts) {
        if (!valid) findings.push(`${candidateRef}: qualified Knowledge ${message}`);
      }
    }
  }

  return findings;
}

function validateInputContractExamples() {
  const findings = [];
  const ajv = new Ajv2020({ allErrors: true, strict: true });

  for (const pair of PAIRS) {
    const validate = ajv.compile(readJson(pair.schema));
    const example = readJson(pair.example);
    if (!validate(example)) {
      for (const error of validate.errors || []) {
        findings.push(`${pair.example}${error.instancePath}: ${error.message}`);
      }
    }

    findings.push(...semanticFindings(example, pair.example));
  }

  return findings;
}

function runCli() {
  const findings = validateInputContractExamples();
  process.stdout.write(
    `${JSON.stringify({ valid: findings.length === 0, findingCount: findings.length, findings }, null, 2)}\n`,
  );
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exitCode = runCli();

module.exports = { PAIRS, readJson, semanticFindings, validateInputContractExamples, runCli };
