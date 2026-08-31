#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { governanceToolPathEnv } from '../toolchain/governance-policy-tool-paths.mjs';

const projectRoot = resolve('.');
const args = process.argv.slice(2);
const externalOpenSsfEvidencePath = process.env.CICD_OPENSSF_EVIDENCE_PATH?.trim();
const requireLiveOpenSsf =
  !externalOpenSsfEvidencePath &&
  (args.includes('--require-live-openssf') || process.env.GOVERNANCE_REQUIRE_LIVE_OPENSSF === '1');
const runOpenSsf =
  !externalOpenSsfEvidencePath &&
  (requireLiveOpenSsf || process.env.GOVERNANCE_RUN_OPENSSF === '1');
const requirePolicyCli =
  args.includes('--require-policy-cli') ||
  args.includes('--woodpecker') ||
  process.env.GOVERNANCE_REQUIRE_POLICY_CLI === '1';
const woodpecker = args.includes('--woodpecker');

if (externalOpenSsfEvidencePath) {
  console.log(
    `[governance policy tooling] reusing freshness-bound OpenSSF evidence: ${externalOpenSsfEvidencePath}`,
  );
}

const env = {
  ...process.env,
  PATH: governanceToolPathEnv(process.env.PATH),
  ...(requirePolicyCli ? { GOVERNANCE_REQUIRE_POLICY_CLI: '1' } : {}),
  ...(externalOpenSsfEvidencePath
    ? { GOVERNANCE_RUN_OPENSSF: '0' }
    : runOpenSsf
      ? { GOVERNANCE_RUN_OPENSSF: '1' }
      : {}),
  ...(woodpecker ? { GOVERNANCE_OPENSSF_RUN_CONTEXT: 'woodpecker' } : {}),
};

const validationArgs = [
  ...(woodpecker ? ['--woodpecker'] : []),
  ...(requirePolicyCli ? ['--require-policy-cli'] : []),
  ...(requireLiveOpenSsf ? ['--require-live-openssf'] : []),
];

const commands = [
  ['node', ['governance/toolchain/install-governance-policy-tools.mjs']],
  ['opa', ['test', '--fail-on-empty', 'governance/policy/opa']],
  ['node', ['governance/catalog/governance-rule-catalog-fitness.mjs']],
  ['node', ['governance/catalog/governance-constraint-inventory-fitness.mjs']],
  ['node', ['governance/profiles/governance-profile-report.mjs']],
  ['node', ['governance/process/governance-waiver-fitness.mjs']],
  ['node', ['governance/refactor-coupling/refactor-coupling-report.mjs']],
  ['node', ['governance/refactor-coupling/refactor-coupling-fitness.mjs']],
  ['node', ['governance/tools/dependency-cruiser/dependency-cruiser-config-fitness.mjs']],
  ['node', ['governance/tools/dependency-cruiser/dependency-cruiser-report.mjs']],
  ['node', ['governance/tools/dependency-cruiser/dependency-cruiser-layer-parity-report.mjs']],
  [
    'node',
    [
      'config/cicd/scripts/security-evidence/validate-github-scorecard-token.mjs',
      ...(!requireLiveOpenSsf ? ['--metadata-only'] : []),
    ],
  ],
  ['node', ['governance/tools/openssf-scorecard/openssf-scorecard-report.mjs']],
  ['node', ['governance/policy/opa/opa-governance-report.mjs']],
  ['node', ['governance/report/governance-completion-report.mjs']],
  ['node', ['governance/report/governance-scorecard-report.mjs']],
  ['node', ['governance/ci/validate-governance-policy-tooling.mjs', ...validationArgs]],
];

for (const [command, commandArgs] of commands) {
  console.log(`[governance policy tooling] ${command} ${commandArgs.join(' ')}`);
  const result = spawnSync(command, commandArgs, {
    cwd: projectRoot,
    env,
    stdio: 'inherit',
  });
  if (result.error) {
    console.error(`[governance policy tooling] command failed: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log('[governance policy tooling] completed');
