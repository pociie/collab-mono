#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const projectRoot = resolve(new URL('../../..', import.meta.url).pathname);
const manifestPath = 'config/vercel/env.manifest.json';
const committedEnvFiles = [
  'config/ci/env/develop.env',
  'config/ci/env/dapr-smoke.env',
  'config/ci/github/env.develop.ci',
  'config/ci/github/env.dapr-smoke.ci',
];
const woodpeckerOnlyKeys = new Set([
  'WOODPECKER_AGENT_SECRET',
  'WOODPECKER_GITHUB_CLIENT',
  'WOODPECKER_GITHUB_SECRET',
  'WOODPECKER_TOKEN',
]);
const allowedOwners = new Set(['vercel']);
const allowedTargets = new Set(['preview', 'production', 'development']);
const failures = [];

const manifest = readJson(manifestPath);
const turboJson = readJson('turbo.json');
const variables = Array.isArray(manifest.variables) ? manifest.variables : [];
const globalEnv = turboJson.globalEnv ?? [];
const globalPassThroughEnv = turboJson.globalPassThroughEnv ?? [];
const committedEnvKeys = uniqueValues(
  committedEnvFiles.flatMap(filePath => envKeys(filePath)),
);

if (!manifest.project || typeof manifest.project !== 'string') {
  failures.push('config/vercel/env.manifest.json must declare a string project.');
}

if (!Array.isArray(manifest.variables) || manifest.variables.length === 0) {
  failures.push('config/vercel/env.manifest.json must declare at least one variable.');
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

  if (woodpeckerOnlyKeys.has(variable.key)) {
    failures.push(`${label} is Woodpecker-only and must not be managed by the Vercel manifest.`);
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
