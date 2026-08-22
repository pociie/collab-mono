#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  REPOSITORY_ROOT,
  CANDIDATE_PATH,
  PROPERTY_PATH,
  buildArtifacts,
  sha,
  canonical,
} = require('./operation_order_lifecycle_model.cjs');

async function main() {
  const check = process.argv.includes('--check');
  const printBinding = process.argv.includes('--print-candidate-binding');
  const artifacts = await buildArtifacts();
  const outputs = [
    [CANDIDATE_PATH, artifacts.candidateText],
    [PROPERTY_PATH, artifacts.semanticsText],
  ];

  let drift = false;
  for (const [relativePath, expected] of outputs) {
    const target = path.join(REPOSITORY_ROOT, relativePath);
    if (check) {
      const actual = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
      if (actual !== expected) {
        drift = true;
        process.stderr.write(`generation_drift: ${relativePath}\n`);
      }
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, expected);
    }
  }

  if (printBinding) {
    process.stdout.write(
      `${JSON.stringify(
        {
          candidateRef: artifacts.candidate.candidateRef,
          candidateDigest: artifacts.candidate.integrity.digest,
          candidateRawDigest: sha(artifacts.candidateText),
          candidateBytes: Buffer.byteLength(artifacts.candidateText),
          propertySemanticsDigest: sha(canonical(artifacts.semantics)),
          propertySemanticsRawDigest: sha(artifacts.semanticsText),
          propertyCount: artifacts.semantics.propertyGroups.reduce(
            (sum, group) => sum + group.propertyPointers.length,
            0,
          ),
          propertySemanticDefinitionCount: artifacts.semantics.semanticDefinitions.length,
          propertySemanticsBytes: Buffer.byteLength(artifacts.semanticsText),
          findingCount: artifacts.candidate.findings.length,
          authorityEffect: 'none',
        },
        null,
        2,
      )}\n`,
    );
  }

  if (drift) process.exitCode = 1;
}

main().catch(error => {
  process.stderr.write(`generation_failure: ${error.message}\n`);
  process.exitCode = 2;
});
