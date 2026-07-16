#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const projectRoot = resolve(new URL('../../..', import.meta.url).pathname);
const manifestPath = 'config/vercel/env.manifest.json';
const options = parseOptions(process.argv.slice(2));
const strict = Boolean(options.strict);
const outputJson = Boolean(options.json);
const manifest = readJson(manifestPath);
const variables = Array.isArray(manifest.variables) ? manifest.variables : [];
const targets = uniqueValues(variables.flatMap(variable => variable.targets ?? []));
const findings = [];

add('pass', 'vercel:manifest', `Loaded ${variables.length} Vercel env manifest variables.`);

const manifestValidation = spawnSync('node', ['config/ci/scripts/validate-vercel-env-manifest.mjs'], {
  cwd: projectRoot,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});
add(
  manifestValidation.status === 0 ? 'pass' : 'blocker',
  'vercel:manifest-boundary',
  manifestValidation.status === 0
    ? 'Vercel env manifest boundary validates.'
    : 'Vercel env manifest boundary validation failed.',
  [trim(manifestValidation.stderr) || trim(manifestValidation.stdout)],
);

if (manifestValidation.status !== 0) {
  finish();
}

const cliCheck = runVercel(['--version']);
if (cliCheck.status !== 0) {
  add(
    strict ? 'blocker' : 'warn',
    'vercel:cli',
    'Vercel CLI is not available. Install or authenticate Vercel CLI before running provider audit.',
    [trim(cliCheck.stderr) || trim(cliCheck.stdout)],
  );
  finish();
}

add('pass', 'vercel:cli', `Vercel CLI is available: ${trim(cliCheck.stdout) || trim(cliCheck.stderr)}`);

for (const target of targets) {
  const result = runVercel(['env', 'ls', target]);
  if (result.status !== 0) {
    add(
      strict ? 'blocker' : 'warn',
      `vercel:${target}:list`,
      `Could not list Vercel environment variables for ${target}.`,
      [trim(result.stderr) || trim(result.stdout)],
    );
    continue;
  }

  const output = `${result.stdout}\n${result.stderr}`;
  const expectedKeys = variables
    .filter(variable => variable.targets?.includes(target))
    .map(variable => variable.key);
  const missingKeys = expectedKeys.filter(key => !containsEnvKey(output, key));
  add(
    missingKeys.length === 0 ? 'pass' : (strict ? 'blocker' : 'warn'),
    `vercel:${target}:keys`,
    missingKeys.length === 0
      ? `All manifest keys are visible in Vercel ${target} env listing.`
      : `Vercel ${target} env listing is missing manifest keys: ${missingKeys.join(', ')}`,
  );
}

finish();

function add(status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence: evidence.filter(Boolean) });
}

function finish() {
  const blockers = findings.filter(finding => finding.status === 'blocker').length;
  const warnings = findings.filter(finding => finding.status === 'warn').length;
  const passes = findings.filter(finding => finding.status === 'pass').length;
  const summary = {
    schemaVersion: 'collab-vercel-env-audit/v1',
    ok: blockers === 0,
    blockers,
    warnings,
    passes,
    findings,
  };

  if (outputJson) {
    console.log(JSON.stringify(summary, null, 2));
    process.exit(blockers > 0 ? 1 : 0);
  }

  const rank = { blocker: 3, warn: 2, pass: 1 };
  for (const finding of findings.sort((a, b) => rank[b.status] - rank[a.status])) {
    console.log(`${finding.status.toUpperCase().padEnd(7)} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence) console.log(`        - ${evidence}`);
  }
  console.log(`[audit-vercel-env] passes=${passes} warnings=${warnings} blockers=${blockers}`);
  process.exit(blockers > 0 ? 1 : 0);
}

function runVercel(args) {
  return spawnSync('vercel', args, {
    cwd: projectRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 15000,
  });
}

function containsEnvKey(output, key) {
  return new RegExp(`(^|\\s)${escapeRegExp(key)}(\\s|$)`, 'm').test(output);
}

function parseOptions(args) {
  const parsed = {};
  for (const arg of args) {
    if (arg === '--strict') parsed.strict = true;
    if (arg === '--json') parsed.json = true;
  }
  return parsed;
}

function readJson(filePath) {
  const absolutePath = resolve(projectRoot, filePath);
  if (!existsSync(absolutePath)) {
    throw new Error(`Required JSON file is missing: ${filePath}`);
  }
  return JSON.parse(readFileSync(absolutePath, 'utf8'));
}

function uniqueValues(values) {
  return [...new Set(values)];
}

function trim(value) {
  return (value ?? '').trim();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
