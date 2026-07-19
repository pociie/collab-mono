#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  collectCicdContractPaths,
  collectOptionalCicdLocalPaths,
} from '../../config/cicd/script-paths.mjs';
import { collectQualityContractPaths } from '../../config/quality/quality-paths.mjs';
import { collectWorkspaceContractPaths } from '../../config/workspace/workspace-paths.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];

assertNoConfigCiScriptsDirectory();
assertNoActiveConfigCiReferences();
assertRequiredGovernancePolicyToolingExists();
assertCicdContractPathsExist();
assertOptionalCicdLocalPathParentsExist();
assertQualityContractPathsExist();
assertWorkspaceContractPathsExist();

if (failures.length > 0) {
  console.error('Config script ownership fitness failed.');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('[config-script-ownership-fitness] ok');

function assertNoConfigCiScriptsDirectory() {
  const scriptsRoot = resolve(projectRoot, 'config/ci/scripts');
  if (existsSync(scriptsRoot)) {
    failures.push('config/ci/scripts must not exist after CI/CD ownership consolidation.');
  }
}

function assertNoActiveConfigCiReferences() {
  const activeSourceFiles = [
    'package.json',
    'config/cicd/script-paths.mjs',
    'config/vercel/env.manifest.json',
    'config/deploy/README.md',
    'config/deploy/targets/macbook-local.json',
    'config/cicd/woodpecker/README.md',
    'config/cicd/woodpecker/woodpecker.env.example',
    'governance/environment/env-secret-boundary-fitness.mjs',
    'governance/environment/vercel-env-ownership-fitness.mjs',
  ];

  for (const filePath of activeSourceFiles) {
    const absolutePath = resolve(projectRoot, filePath);
    if (!existsSync(absolutePath)) continue;
    const source = readFileSync(absolutePath, 'utf8');
    if (source.includes('config/ci/scripts')) {
      failures.push(`${filePath} must not reference config/ci/scripts.`);
    }
    if (source.includes('config/ci/env')) {
      failures.push(`${filePath} must not reference config/ci/env.`);
    }
    if (source.includes('config/ci/secrets')) {
      failures.push(`${filePath} must not reference config/ci/secrets.`);
    }
    if (source.includes('config/ci/woodpecker')) {
      failures.push(`${filePath} must not reference config/ci/woodpecker.`);
    }
  }
}

function assertRequiredGovernancePolicyToolingExists() {
  const requiredPaths = [
    'governance/ci/run-governance-policy-tooling.mjs',
    'governance/ci/validate-governance-policy-tooling.mjs',
    'governance/toolchain/install-governance-policy-tools.mjs',
    'governance/toolchain/governance-policy-tool-paths.mjs',
  ];

  for (const filePath of requiredPaths) {
    if (!existsSync(resolve(projectRoot, filePath))) {
      failures.push(`required governance policy tooling is missing: ${filePath}`);
    }
  }
}

function assertCicdContractPathsExist() {
  const seen = new Set();
  for (const filePath of collectCicdContractPaths()) {
    if (seen.has(filePath)) continue;
    seen.add(filePath);

    if (!existsSync(resolve(projectRoot, filePath))) {
      failures.push(`config/cicd/script-paths.mjs exports a missing path: ${filePath}`);
    }
  }

  if (seen.size === 0) {
    failures.push('config/cicd/script-paths.mjs must export at least one CI/CD path.');
  }
}

function assertOptionalCicdLocalPathParentsExist() {
  for (const filePath of collectOptionalCicdLocalPaths()) {
    const parentPath = dirname(resolve(projectRoot, filePath));
    if (!existsSync(parentPath)) {
      failures.push(`optional CI/CD local path parent is missing: ${filePath}`);
    }
  }
}

function assertQualityContractPathsExist() {
  const seen = new Set();
  for (const filePath of collectQualityContractPaths()) {
    if (seen.has(filePath)) continue;
    seen.add(filePath);

    if (!existsSync(resolve(projectRoot, filePath))) {
      failures.push(`config/quality/quality-paths.mjs exports a missing path: ${filePath}`);
    }
  }

  if (seen.size === 0) {
    failures.push('config/quality/quality-paths.mjs must export at least one quality path.');
  }
}

function assertWorkspaceContractPathsExist() {
  const seen = new Set();
  for (const filePath of collectWorkspaceContractPaths()) {
    if (seen.has(filePath)) continue;
    seen.add(filePath);

    if (!existsSync(resolve(projectRoot, filePath))) {
      failures.push(`config/workspace/workspace-paths.mjs exports a missing path: ${filePath}`);
    }
  }

  if (seen.size === 0) {
    failures.push('config/workspace/workspace-paths.mjs must export at least one workspace path.');
  }
}
