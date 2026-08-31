#!/usr/bin/env node
import { mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { ciPipeline } from '../../pipeline/definition.mjs';

for (const generatedPath of [
  ciPipeline.evidenceDirectory,
  ciPipeline.policyInputPath,
  ciPipeline.policyReportPath,
  ciPipeline.governancePolicyReportPath,
  ciPipeline.openSsfReportPath,
]) {
  rmSync(generatedPath, { recursive: true, force: true });
}

mkdirSync(ciPipeline.evidenceDirectory, { recursive: true });
mkdirSync(dirname(ciPipeline.policyInputPath), { recursive: true });
console.log('[prepare-pipeline] cleared generated CI evidence for this run');
