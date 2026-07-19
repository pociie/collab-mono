#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const projectRoot = resolve(new URL('../..', import.meta.url).pathname);
const failures = [];

const committedEnvFiles = [
  'config/cicd/env/develop.env',
  'config/cicd/env/dapr-smoke.env',
];

const requiredPassThroughEnv = [
  'OPENAI_API_KEY',
  'NOTION_API_KEY',
  'NOTION_DOCUMENTS_DB_ID',
  'NOTION_WORKSPACE_DB_ID',
  'NOTION_TEAMS_DB_ID',
  'REDIS_PASSWORD',
  'EDGE_CONFIG',
  'TURBO_TOKEN',
  'TURBO_TEAM',
  'VERCEL_API_TOKEN',
  'VERCEL_EDGE_CONFIG_ID',
  'VERCEL_TEAM_ID',
  'WOODPECKER_HOST',
  'WOODPECKER_OPEN',
  'WOODPECKER_ADMIN',
  'WOODPECKER_GATEWAY_PUBLIC_HOST',
  'WOODPECKER_EDGE_CONFIG_ORIGIN_KEY',
  'WOODPECKER_TOKEN',
  'WOODPECKER_GITHUB_CLIENT',
  'WOODPECKER_GITHUB_SECRET',
  'WOODPECKER_AGENT_SECRET',
  'GITHUB_TOKEN',
  'GH_TOKEN',
  'GITHUB_AUTH_TOKEN',
];

const sensitiveNamePattern = /(?:TOKEN|SECRET|PASSWORD|API_KEY)$/;
const turboJson = readJson('turbo.json');
const globalEnv = turboJson.globalEnv ?? [];
const globalPassThroughEnv = turboJson.globalPassThroughEnv ?? [];
const committedEnvKeys = uniqueValues(committedEnvFiles.flatMap(filePath => envKeys(filePath)));

const duplicateGlobalEnv = globalEnv.filter((key, index) => globalEnv.indexOf(key) !== index);
if (duplicateGlobalEnv.length > 0) {
  failures.push(
    `turbo.json globalEnv has duplicate keys: ${uniqueValues(duplicateGlobalEnv).join(', ')}`,
  );
}

const sensitiveGlobalEnv = globalEnv.filter(key => sensitiveNamePattern.test(key));
if (sensitiveGlobalEnv.length > 0) {
  failures.push(
    `secret-like keys must not be listed in turbo.json globalEnv: ${sensitiveGlobalEnv.join(', ')}`,
  );
}

const committedSensitiveKeys = committedEnvKeys.filter(key => sensitiveNamePattern.test(key));
if (committedSensitiveKeys.length > 0) {
  failures.push(
    `committed CI env files must not declare secret-like keys: ${committedSensitiveKeys.join(', ')}`,
  );
}

const committedSharedKeys = committedEnvKeys.filter(key => !sensitiveNamePattern.test(key));
const missingGlobalEnv = committedSharedKeys.filter(key => !globalEnv.includes(key));
if (missingGlobalEnv.length > 0) {
  failures.push(
    `committed shared CI env keys must be listed in turbo.json globalEnv: ${missingGlobalEnv.join(', ')}`,
  );
}

const missingPassThroughEnv = requiredPassThroughEnv.filter(
  key => !globalPassThroughEnv.includes(key),
);
if (missingPassThroughEnv.length > 0) {
  failures.push(
    `secret/operator env keys must be listed in turbo.json globalPassThroughEnv: ${missingPassThroughEnv.join(', ')}`,
  );
}

if (globalPassThroughEnv.some(key => globalEnv.includes(key))) {
  failures.push('env keys must not appear in both turbo.json globalEnv and globalPassThroughEnv.');
}

if (failures.length > 0) {
  console.error('Environment secret boundary fitness failed.');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('Environment secret boundary fitness passed');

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
