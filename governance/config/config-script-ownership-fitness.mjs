#!/usr/bin/env node

import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  defineFileCompliance,
  evaluateFileCompliance,
} from '../../config/cicd/pipeline/file-compliance.mjs';
import { collectQualityContractPaths } from '../../config/quality/quality-paths.mjs';
import { collectWorkspaceContractPaths } from '../../config/workspace/workspace-paths.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const failures = [];

assertNoConfigCiScriptsDirectory();
assertNoActiveConfigCiReferences();
assertRequiredGovernancePolicyToolingExists();
assertCicdArchitectureCompliance();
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
    'config/cicd/scripts/core/verification.operation.yml',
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

function assertCicdArchitectureCompliance() {
  const compliance = defineFileCompliance({
    schemaVersion: 'collab-file-compliance/v1',
    id: 'cicd-architecture',
    requirements: [
      {
        kind: 'file_exists',
        id: 'operation-contract',
        path: 'config/cicd/operation-manifest.mjs',
        required: true,
      },
      {
        kind: 'file_exists',
        id: 'verification-declaration',
        path: 'config/cicd/scripts/core/verification.operation.yml',
        required: true,
      },
      {
        kind: 'file_exists',
        id: 'verification-entry',
        path: 'config/cicd/scripts/core/run-verification.mjs',
        required: true,
      },
      {
        kind: 'file_exists',
        id: 'pipeline-definition',
        path: 'config/cicd/pipeline/definition.mjs',
        required: true,
      },
      {
        kind: 'file_exists',
        id: 'pipeline-renderer',
        path: 'config/cicd/pipeline/render-woodpecker.mjs',
        required: true,
      },
      {
        kind: 'file_exists',
        id: 'execution-program',
        path: 'config/cicd/pipeline/execution-program.mjs',
        required: true,
      },
      {
        kind: 'file_exists',
        id: 'file-compliance',
        path: 'config/cicd/pipeline/file-compliance.mjs',
        required: true,
      },
      {
        kind: 'file_exists',
        id: 'required-checks',
        path: 'config/cicd/woodpecker/required-checks.json',
        required: true,
      },
      {
        kind: 'file_exists',
        id: 'required-checks-schema',
        path: 'config/cicd/woodpecker/required-checks.schema.json',
        required: true,
      },
    ],
  });
  for (const result of evaluateFileCompliance(compliance, {
    pathKind: filePath => {
      const absolutePath = resolve(projectRoot, filePath);
      if (!existsSync(absolutePath)) return 'missing';
      return statSync(absolutePath).isDirectory() ? 'directory' : 'file';
    },
    readText: filePath => readFileSync(resolve(projectRoot, filePath), 'utf8'),
  })) {
    if (!result.satisfied) {
      failures.push(result.reason ?? `CI/CD architecture requirement failed: ${result.id}`);
    }
  }
}

function assertOptionalCicdLocalPathParentsExist() {
  const filePath = 'config/cicd/woodpecker/woodpecker.env';
  const parentPath = dirname(resolve(projectRoot, filePath));
  if (!existsSync(parentPath)) {
    failures.push(`optional CI/CD local path parent is missing: ${filePath}`);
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
