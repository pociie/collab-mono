#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { cicdScripts } from '../../script-paths.mjs';
import {
  defaultManifestPath,
  linkedVercelProjectExists,
  projectRoot,
  readVercelManifest,
  resolveVercelProject,
  runVercel,
  withVercelProject,
} from './vercel-cli-common.mjs';

const options = parseOptions(process.argv.slice(2));
const strict = Boolean(options.strict);
const outputJson = Boolean(options.json);
const manifest = readVercelManifest();
const project = resolveVercelProject(options, manifest);
const variables = Array.isArray(manifest.variables) ? manifest.variables : [];
const targets = uniqueValues(variables.flatMap(variable => variable.targets ?? []));
const findings = [];

add('pass', 'vercel:manifest', `Loaded ${variables.length} Vercel env manifest variables.`);

const manifestValidation = spawnSync('node', [cicdScripts.vercel.validateEnvManifest], {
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

if (!project) {
  add(
    strict ? 'blocker' : 'warn',
    'vercel:project-target',
    `Vercel project is not declared. Set ${defaultManifestPath} project or pass --project <name>.`,
  );
  finish();
}

add(
  'pass',
  'vercel:project-target',
  linkedVercelProjectExists()
    ? `Using linked Vercel project target with manifest fallback: ${project}.`
    : `Using explicit Vercel project target from manifest/options: ${project}.`,
  [`.vercel/project.json=${linkedVercelProjectExists() ? 'present' : 'missing'}`],
);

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

add(
  'pass',
  'vercel:cli',
  `Vercel CLI is available: ${trim(cliCheck.stdout) || trim(cliCheck.stderr)}`,
);

for (const target of targets) {
  const result = runVercel(withVercelProject(['env', 'ls', target], project));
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
    missingKeys.length === 0 ? 'pass' : strict ? 'blocker' : 'warn',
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

function containsEnvKey(output, key) {
  return new RegExp(`(^|\\s)${escapeRegExp(key)}(\\s|$)`, 'm').test(output);
}

function parseOptions(args) {
  const parsed = {};
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === '--strict') parsed.strict = true;
    if (arg === '--json') parsed.json = true;
    if ((arg === '--project' || arg === '-p') && args[index + 1]) {
      parsed.project = args[index + 1];
      index += 1;
    }
    if (arg.startsWith('--project=')) {
      parsed.project = arg.slice('--project='.length);
    }
  }
  return parsed;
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
