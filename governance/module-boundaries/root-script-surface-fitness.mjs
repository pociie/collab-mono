#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const projectRoot = resolve('.');
const failures = [];

const allowedRootCiScripts = new Set(['ci:validate']);
const allowedRootDeployScripts = new Set(['deploy:validate']);
const allowedRootFitnessScripts = new Set([
  'fitness',
  'fitness:package-manifest',
  'fitness:script-surface',
]);

const allowedMakeTargets = new Set([
  'ci-validate',
  'ci-validate-strict',
  'ci-validate-woodpecker-checks',
  'deploy-validate-target',
  'ci-audit-turborepo',
  'ci-audit-turborepo-strict',
  'ci-turbo-remote-cache-verify',
  'ci-audit-coverage',
  'ci-audit-coverage-strict',
  'ci-audit-local-smoke',
  'ci-audit-local-smoke-strict',
  'ci-audit-dapr-chat-smoke',
  'ci-audit-dapr-chat-smoke-strict',
  'ci-main-local-smoke',
  'ci-dapr-chat-smoke',
  'ci-woodpecker-bootstrap',
  'ci-woodpecker-validate-env',
  'ci-woodpecker-validate-public-reachable',
  'ci-woodpecker-gateway-check',
  'ci-woodpecker-gateway-ensure',
  'ci-woodpecker-config',
  'ci-woodpecker-up',
  'ci-woodpecker-down',
  'ci-woodpecker-local-agent-up',
  'ci-woodpecker-local-agent-down',
  'vercel-env-validate',
  'vercel-env-audit',
]);

const forbiddenScriptNames = new Set([
  'ci:validate-woodpecker',
  'ci:validate-woodpecker:strict',
  'ci:validate-woodpecker-checks',
  'ci:audit-turborepo',
  'ci:audit-turborepo:strict',
  'ci:turbo:remote-cache:verify',
  'ci:audit-coverage',
  'ci:audit-coverage:strict',
  'ci:coverage',
  'ci:audit-local-smoke',
  'ci:audit-local-smoke:strict',
  'ci:audit-dapr-chat-smoke',
  'ci:audit-dapr-chat-smoke:strict',
  'ci:main-local-smoke',
  'ci:dapr-chat-smoke',
  'ci:woodpecker:secret',
  'ci:woodpecker:validate-env',
  'ci:woodpecker:validate-public-env',
  'ci:woodpecker:validate-public-reachable',
  'ci:woodpecker:describe-github-oauth',
  'ci:woodpecker:secrets:validate',
  'ci:woodpecker:secrets:sync',
  'ci:github:scorecard-token:preflight',
  'ci:woodpecker:bootstrap',
  'ci:woodpecker:verify-repo',
  'ci:woodpecker:verify-repo:strict',
  'ci:github:verify-woodpecker-status',
  'ci:github:verify-woodpecker-status:strict',
  'ci:woodpecker:tunnel:up',
  'ci:woodpecker:tunnel:down',
  'ci:woodpecker:gateway:update-origin',
  'ci:woodpecker:gateway:validate',
  'ci:woodpecker:config',
  'ci:woodpecker:up',
  'ci:woodpecker:down',
  'ci:woodpecker:local-agent',
  'ci:woodpecker:local-agent:up',
  'ci:woodpecker:local-agent:down',
  'ci:validate-plugin-runtime',
  'ci:validate-plugin-runtime:strict',
  'ci:audit-turborepo:remote-cache',
  'ci:audit-turborepo:remote-cache:live',
  'ci:turbo:remote-cache:verify:woodpecker',
  'ci:coverage:run',
  'ci:check-local-smoke-prerequisites',
  'ci:check-woodpecker-docker-prerequisites',
  'ci:check-dapr-chat-prerequisites',
  'ci:woodpecker:secrets:sync:vercel',
  'ci:woodpecker:tunnel:up:gateway',
  'ci:governance-policy:local',
  'ci:governance-policy:woodpecker',
  'ci:validate-governance-policy-tooling:woodpecker',
  'deploy:validate-target',
  'vercel:env:validate',
  'vercel:env:audit',
  'vercel:env:audit:strict',
  'vercel:env:run',
  'vercel:env:run:preview',
  'observer:visual-audit',
  'chat:cli',
  'smoke:mcp-chat',
]);

const forbiddenReferencePatterns = [
  /plugin-settings/,
  /npm run ci:/,
  /npm run vercel:/,
  /npm run deploy:validate-target/,
  /npm run smoke:mcp-chat/,
  /npm run chat:cli/,
  /npm run observer:visual-audit/,
  /config\/ci\/scripts/,
  /config\/ci\/env/,
  /config\/ci\/secrets/,
  /config\/ci\/woodpecker/,
  /\bci:validate-woodpecker\b/,
  /\bci:coverage\b/,
  /\bci:woodpecker:/,
  /\bci:github:/,
  /\bvercel:env:/,
  /\bdeploy:validate-target\b/,
  /ci:audit-[a-z0-9-]+-smoke:report(?::strict)?/,
  /ci:cleanup-[a-z0-9-]+-smoke-conflicts(?::apply)?/,
  /ci:[a-z0-9-]+-smoke:validate-report/,
  /ci:main-local-deploy(?::report|:validate-report)?/,
  /ci:woodpecker:secrets:sync:vercel/,
  /ci:woodpecker:tunnel:up:gateway/,
  /ci:coverage:run/,
  /ci:audit-turborepo:remote-cache(?::live)?/,
  /ci:turbo:remote-cache:verify:woodpecker/,
  /ci:governance-policy:(?:local|woodpecker)/,
  /ci:validate-governance-policy-tooling:woodpecker/,
  /vercel:env:run:preview/,
];

const activeReferenceFiles = [
  'package.json',
  'Makefile',
  'config/cicd/README.md',
  'config/cicd/woodpecker/README.md',
  'config/deploy/README.md',
  'config/deploy/targets/macbook-local.json',
  ...filesUnder('.woodpecker', file => file.endsWith('.yml') || file.endsWith('.yaml')),
  ...filesUnder('docs/operations', file => file.endsWith('.md')),
];

const rootPackage = readJson('package.json');
const rootScripts = rootPackage.scripts ?? {};
const requiredPluginCatalogScripts = {
  'dev:plugin-catalog': 'turbo run dev --filter=@collab/app-plugin-catalog...',
  'build:plugin-catalog': 'turbo run build --filter=@collab/app-plugin-catalog...',
  'serve:plugin-catalog': 'turbo run serve --filter=@collab/app-plugin-catalog',
  'start:plugin-catalog': 'npm --workspace @collab/app-infra run start:plugin-catalog',
};
const requiredAdminBoardScripts = {
  'dev:admin': 'turbo run dev --filter=@collab/app-admin...',
  'dev:board': 'turbo run dev --filter=@collab/app-board...',
  'build:admin': 'turbo run build --filter=@collab/app-admin...',
  'build:board': 'turbo run build --filter=@collab/app-board...',
  'serve:admin': 'turbo run serve --filter=@collab/app-admin',
  'serve:board': 'turbo run serve --filter=@collab/app-board',
  'start:admin': 'npm --workspace @collab/app-infra run start:admin',
  'start:board': 'npm --workspace @collab/app-infra run start:board',
};
const requiredRuntimeStartDelegates = {
  'start:reporting': 'npm --workspace @collab/app-infra run start:reporting',
  'start:provenance': 'npm --workspace @collab/app-infra run start:provenance',
  'start:chat': 'npm --workspace @collab/app-infra run start:chat',
};
const forbiddenRuntimePackageAliases = new Set([
  'dev:team',
  'dev:workspace',
  'build:team',
  'build:workspace',
  'serve:team',
  'serve:workspace',
  'start:team',
  'start:workspace',
]);
const forbiddenGovernanceDetailAliases = new Set([
  'fitness:governance-catalog',
  'fitness:governance-inventory',
  'fitness:governance-profile',
  'fitness:governance-waivers',
  'fitness:governance-scorecard',
  'fitness:governance-completion',
]);

assertRootCiScriptAllowlist();
assertNoRootImplementationVariants();
assertMakefileSurface();
assertAdminBoardAliases();
assertPluginCatalogAliases();
assertRuntimeStartDelegates();
assertGovernanceDetailAliases();
assertActiveReferences();

if (failures.length > 0) {
  console.error('[root script surface] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('[root script surface] ok');

function assertRootCiScriptAllowlist() {
  for (const scriptName of Object.keys(rootScripts)) {
    if (scriptName.startsWith('ci:') && !allowedRootCiScripts.has(scriptName)) {
      failures.push(
        `package.json scripts.${scriptName}: root CI script is not in the public contract`,
      );
    }
    if (scriptName.startsWith('deploy:') && !allowedRootDeployScripts.has(scriptName)) {
      failures.push(
        `package.json scripts.${scriptName}: root deploy script is not in the public contract`,
      );
    }
    if (scriptName.startsWith('fitness') && !allowedRootFitnessScripts.has(scriptName)) {
      failures.push(
        `package.json scripts.${scriptName}: root fitness script is not in the public contract`,
      );
    }
    if (scriptName.startsWith('vercel:')) {
      failures.push(
        `package.json scripts.${scriptName}: Vercel provider detail command belongs to config/cicd`,
      );
    }
    if (forbiddenScriptNames.has(scriptName)) {
      failures.push(`package.json scripts.${scriptName}: stale or implementation-detail alias`);
    }
  }

  if (
    rootScripts['ci:validate'] !==
    'node config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs && node config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs'
  ) {
    failures.push('package.json scripts.ci:validate: must aggregate durable CI contract checks');
  }

  if (
    rootScripts['deploy:validate'] !==
    'node config/deploy/scripts/validate-target.mjs config/deploy/targets/macbook-local.json'
  ) {
    failures.push('package.json scripts.deploy:validate: must validate the default deploy target');
  }
}

function assertNoRootImplementationVariants() {
  for (const [scriptName, command] of Object.entries(rootScripts)) {
    if (scriptName.startsWith('ci:') && command.includes('--report-path')) {
      failures.push(
        `package.json scripts.${scriptName}: root CI scripts must not bake report paths`,
      );
    }
    if (
      scriptName.startsWith('ci:') &&
      command.includes('cleanup-local-smoke-port-conflicts.mjs')
    ) {
      failures.push(
        `package.json scripts.${scriptName}: cleanup profile variants belong to config/cicd`,
      );
    }
    if (scriptName.startsWith('start:') && command.includes('dapr run')) {
      failures.push(
        `package.json scripts.${scriptName}: Dapr command composition belongs to @collab/app-infra`,
      );
    }
  }
}

function assertMakefileSurface() {
  if (!existsSync(resolve(projectRoot, 'Makefile'))) return;

  const makefile = readFileSync(resolve(projectRoot, 'Makefile'), 'utf8');
  const targets = [...makefile.matchAll(/^([A-Za-z0-9_.:-]+):/gm)].map(match => match[1]);

  for (const target of targets) {
    if (
      (target.startsWith('ci-') || target.startsWith('vercel-env-')) &&
      !allowedMakeTargets.has(target)
    ) {
      failures.push(`Makefile target ${target}: CI/CD target is not a local ergonomic shortcut`);
    }
  }
}

function assertAdminBoardAliases() {
  for (const [scriptName, expectedCommand] of Object.entries(requiredAdminBoardScripts)) {
    if (rootScripts[scriptName] !== expectedCommand) {
      failures.push(`package.json scripts.${scriptName}: must target the admin/board app package`);
    }
  }

  for (const scriptName of forbiddenRuntimePackageAliases) {
    if (rootScripts[scriptName]) {
      failures.push(`package.json scripts.${scriptName}: use admin/board package alias naming`);
    }
  }

  for (const [scriptName, command] of Object.entries(rootScripts)) {
    if (command.includes('@collab/app-team-api') || command.includes('@collab/app-workspace-api')) {
      failures.push(
        `package.json scripts.${scriptName}: stale team-api/workspace-api package name`,
      );
    }
  }

  if (!existsSync(resolve(projectRoot, 'Makefile'))) return;

  const makefile = readFileSync(resolve(projectRoot, 'Makefile'), 'utf8');
  for (const target of ['start-admin', 'start-board']) {
    if (!makefile.includes(target)) {
      failures.push(`Makefile: ${target} target is required`);
    }
  }
  for (const staleTarget of ['start-team', 'start-workspace']) {
    if (makefile.includes(staleTarget)) {
      failures.push(`Makefile: ${staleTarget} target must be removed`);
    }
  }
}

function assertPluginCatalogAliases() {
  for (const [scriptName, expectedCommand] of Object.entries(requiredPluginCatalogScripts)) {
    if (rootScripts[scriptName] !== expectedCommand) {
      failures.push(`package.json scripts.${scriptName}: must target @collab/app-plugin-catalog`);
    }
  }

  for (const [scriptName, command] of Object.entries(rootScripts)) {
    if (scriptName.includes('plugin-settings') || command.includes('plugin-settings')) {
      failures.push(`package.json scripts.${scriptName}: plugin-settings alias must be removed`);
    }
  }

  if (!existsSync(resolve(projectRoot, 'Makefile'))) return;

  const makefile = readFileSync(resolve(projectRoot, 'Makefile'), 'utf8');
  if (!makefile.includes('start-plugin-catalog')) {
    failures.push('Makefile: start-plugin-catalog target is required');
  }
  if (makefile.includes('plugin-settings')) {
    failures.push('Makefile: plugin-settings alias must be removed');
  }
}

function assertRuntimeStartDelegates() {
  for (const [scriptName, expectedCommand] of Object.entries(requiredRuntimeStartDelegates)) {
    if (rootScripts[scriptName] !== expectedCommand) {
      failures.push(`package.json scripts.${scriptName}: must delegate runtime start to app-infra`);
    }
  }
}

function assertGovernanceDetailAliases() {
  for (const scriptName of forbiddenGovernanceDetailAliases) {
    if (rootScripts[scriptName]) {
      failures.push(
        `package.json scripts.${scriptName}: governance detail commands belong to governance/ci/run-governance-policy-tooling.mjs`,
      );
    }
  }
}

function assertActiveReferences() {
  for (const filePath of activeReferenceFiles) {
    const absolutePath = resolve(projectRoot, filePath);
    if (!existsSync(absolutePath)) continue;

    const source = readFileSync(absolutePath, 'utf8');
    for (const pattern of forbiddenReferencePatterns) {
      if (pattern.test(source)) {
        failures.push(`${filePath}: forbidden active command/path reference ${pattern}`);
      }
    }
  }
}

function readJson(filePath) {
  return JSON.parse(readFileSync(resolve(projectRoot, filePath), 'utf8'));
}

function filesUnder(rootPath, predicate) {
  const absoluteRoot = resolve(projectRoot, rootPath);
  if (!existsSync(absoluteRoot)) return [];

  return visit(absoluteRoot)
    .filter(predicate)
    .map(filePath => relative(projectRoot, filePath));
}

function visit(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const filePath = join(directory, entry.name);
    if (entry.isDirectory()) return visit(filePath);
    if (!entry.isFile()) return [];
    return [filePath];
  });
}
