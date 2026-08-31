#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const prettier = require('prettier');
const { buildAssessment } = require('./knowledge_context_adoption_assessment_model.cjs');

const packageRoot = path.resolve(__dirname, '..');
const outputPath = path.join(
  packageRoot,
  'examples/knowledge-context-adoption-assessment.phase-40.candidate.json',
);
async function main() {
  const config = (await prettier.resolveConfig(outputPath)) || {};
  const content = await prettier.format(JSON.stringify(buildAssessment()), {
    ...config,
    filepath: outputPath,
  });
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(outputPath) || fs.readFileSync(outputPath, 'utf8') !== content) {
      console.error(
        'generated output stale: examples/knowledge-context-adoption-assessment.phase-40.candidate.json',
      );
      process.exitCode = 1;
    } else console.log('knowledge context adoption assessment generated-source parity: passed');
  } else {
    fs.writeFileSync(outputPath, content);
    console.log('wrote examples/knowledge-context-adoption-assessment.phase-40.candidate.json');
  }
}

if (require.main === module)
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
