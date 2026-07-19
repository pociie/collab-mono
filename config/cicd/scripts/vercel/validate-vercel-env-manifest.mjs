#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cicdManifests } from '../../script-paths.mjs';

const projectRoot = resolve(new URL('../../../..', import.meta.url).pathname);
const manifestPath = cicdManifests.vercelEnv;
const committedEnvFiles = [cicdManifests.cicdDevelopEnv, cicdManifests.cicdDaprSmokeEnv];
const gatewayRuntimeKeys = new Set([
  'EDGE_CONFIG',
  'WOODPECKER_GATEWAY_PUBLIC_HOST',
  'WOODPECKER_EDGE_CONFIG_ORIGIN_KEY',
]);
const woodpeckerSecretSourceKeys = new Set([
  'GITHUB_TOKEN',
  'TURBO_TOKEN',
  'TURBO_TEAM',
  'COLLAB_LOCAL_DEPLOY_ROOT',
]);
const woodpeckerSecretOperatorKeys = new Set([
  'WOODPECKER_TOKEN',
  'WOODPECKER_SECRET_SYNC_TOKEN',
  'CRON_SECRET',
]);
const allowedOwners = new Set(['vercel']);
const allowedPurposes = new Set([
  'gateway-runtime',
  'woodpecker-secret-source',
  'woodpecker-secret-operator',
]);
const allowedTargets = new Set(['preview', 'production']);
const allowedGatewayConsumerPrefixes = ['apps/infra/woodpecker-gateway/', 'config/cicd/'];
const allowedWoodpeckerSecretConsumerPrefixes = [
  'apps/infra/woodpecker-gateway/',
  'config/cicd/',
  '.woodpecker/',
];
const failures = [];

const manifest = readJson(manifestPath);
const turboJson = readJson('turbo.json');
const variables = Array.isArray(manifest.variables) ? manifest.variables : [];
const globalEnv = turboJson.globalEnv ?? [];
const globalPassThroughEnv = turboJson.globalPassThroughEnv ?? [];
const committedEnvKeys = uniqueValues(committedEnvFiles.flatMap(filePath => envKeys(filePath)));

if (!manifest.project || typeof manifest.project !== 'string') {
  failures.push(`${manifestPath} must declare a string project.`);
}

if (!Array.isArray(manifest.variables) || manifest.variables.length === 0) {
  failures.push(`${manifestPath} must declare at least one variable.`);
}

const seenKeys = new Set();
for (const [index, variable] of variables.entries()) {
  const label = variable?.key || `variables[${index}]`;
  if (!variable || typeof variable !== 'object') {
    failures.push(`Vercel manifest variable at index ${index} must be an object.`);
    continue;
  }

  if (!/^[A-Z][A-Z0-9_]*$/.test(variable.key ?? '')) {
    failures.push(`${label} must use an uppercase env key.`);
  }

  if (seenKeys.has(variable.key)) {
    failures.push(`${label} is duplicated in the Vercel env manifest.`);
  }
  seenKeys.add(variable.key);

  if (!allowedOwners.has(variable.owner)) {
    failures.push(`${label} must use owner "vercel".`);
  }

  if (!allowedPurposes.has(variable.purpose)) {
    failures.push(`${label} declares unsupported purpose: ${variable.purpose}`);
  }

  if (variable.purpose === 'gateway-runtime' && !gatewayRuntimeKeys.has(variable.key)) {
    failures.push(`${label} is not an allowed Vercel gateway runtime key.`);
  }

  if (
    variable.purpose === 'woodpecker-secret-source' &&
    !woodpeckerSecretSourceKeys.has(variable.key)
  ) {
    failures.push(`${label} is not an allowed Woodpecker repository secret source key.`);
  }

  if (
    variable.purpose === 'woodpecker-secret-operator' &&
    !woodpeckerSecretOperatorKeys.has(variable.key)
  ) {
    failures.push(`${label} is not an allowed Woodpecker secret operator key.`);
  }

  if (!Array.isArray(variable.targets) || variable.targets.length === 0) {
    failures.push(`${label} must declare one or more Vercel targets.`);
  } else {
    for (const target of variable.targets) {
      if (!allowedTargets.has(target)) {
        failures.push(`${label} declares unsupported Vercel target: ${target}`);
      }
    }
  }

  if (variable.targets?.includes('production') || variable.targets?.includes('preview')) {
    if (variable.sensitive !== true) {
      failures.push(`${label} must be sensitive for production or preview targets.`);
    }
  }

  if (!Array.isArray(variable.consumers) || variable.consumers.length === 0) {
    failures.push(`${label} must declare at least one consumer path.`);
  } else {
    const allowedPrefixes =
      variable.purpose === 'gateway-runtime'
        ? allowedGatewayConsumerPrefixes
        : allowedWoodpeckerSecretConsumerPrefixes;
    const invalidConsumers = variable.consumers.filter(
      consumer => !allowedPrefixes.some(prefix => consumer.startsWith(prefix)),
    );
    if (invalidConsumers.length > 0) {
      failures.push(
        `${label} has consumers outside the allowed ${variable.purpose} paths: ${invalidConsumers.join(', ')}`,
      );
    }
  }

  if (committedEnvKeys.includes(variable.key)) {
    failures.push(`${label} must not be declared in committed CI env defaults.`);
  }

  if (globalEnv.includes(variable.key)) {
    failures.push(`${label} must not be listed in turbo.json globalEnv.`);
  }

  if (!globalPassThroughEnv.includes(variable.key)) {
    failures.push(`${label} must be listed in turbo.json globalPassThroughEnv.`);
  }
}

if (failures.length > 0) {
  console.error('Vercel env manifest validation failed.');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Vercel env manifest validation passed: ${variables.length} variables`);

function readJson(filePath) {
  const absolutePath = resolve(projectRoot, filePath);
  if (!existsSync(absolutePath)) {
    throw new Error(`Required JSON file is missing: ${filePath}`);
  }
  return JSON.parse(readFileSync(absolutePath, 'utf8'));
}

function envKeys(filePath) {
  const absolutePath = resolve(projectRoot, filePath);
  if (!existsSync(absolutePath)) {
    failures.push(`required committed env file is missing: ${filePath}`);
    return [];
  }
  return readFileSync(absolutePath, 'utf8')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#') && line.includes('='))
    .map(line => line.slice(0, line.indexOf('=')).trim())
    .filter(Boolean);
}

function uniqueValues(values) {
  return [...new Set(values)];
}
