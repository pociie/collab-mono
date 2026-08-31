#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { ciPipeline } from '../../pipeline/definition.mjs';
import { renderWoodpeckerPipeline } from '../../pipeline/render-woodpecker.mjs';

const expected = renderWoodpeckerPipeline(ciPipeline);
const check = process.argv.includes('--check');
const write = process.argv.includes('--write');

if (check === write) {
  console.error('Use exactly one of --check or --write.');
  process.exit(2);
}

if (write) {
  writeFileSync(ciPipeline.workflowPath, expected);
  console.log(`[generate-woodpecker-pipeline] wrote ${ciPipeline.workflowPath}`);
  process.exit(0);
}

const actual = readFileSync(ciPipeline.workflowPath, 'utf8');
if (actual !== expected) {
  console.error(
    `[generate-woodpecker-pipeline] ${ciPipeline.workflowPath} differs from config/cicd/pipeline/definition.mjs; run with --write.`,
  );
  process.exit(1);
}

console.log('[generate-woodpecker-pipeline] ok');
