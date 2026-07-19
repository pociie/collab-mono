#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions } from '../local-smoke/local-service-common.mjs';
import {
  addFinding,
  commandPath,
  defaultEnvFile,
  defaultManifestPath,
  deriveRepoFullName,
  loadOperatorEnv,
  projectRoot,
  readManifest,
  redact,
  renderFindings,
  resolveWoodpeckerServer,
  runWoodpecker,
  secretNamesFromListOutput,
  sourceEnvNames,
  sourceValue,
  summarize,
} from './woodpecker-secret-common.mjs';

function woodpeckerWorkflowFiles() {
  const dir = path.resolve(projectRoot, '.woodpecker');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter(fileName => fileName.endsWith('.yml') || fileName.endsWith('.yaml'))
    .map(fileName => path.join('.woodpecker', fileName));
}

function usedSecretsByWorkflow() {
  const usages = new Map();
  for (const filePath of woodpeckerWorkflowFiles()) {
    const text = readFileSync(path.resolve(projectRoot, filePath), 'utf8');
    for (const match of text.matchAll(/from_secret:\s*([A-Za-z0-9_-]+)/g)) {
      const name = match[1];
      const files = usages.get(name) ?? new Set();
      files.add(filePath);
      usages.set(name, files);
    }
  }
  return usages;
}

function isAbsolutePath(value) {
  return typeof value === 'string' && path.isAbsolute(value);
}

async function finish({ findings, outputJson, reportPath, manifestPath, envSource, repoFullName }) {
  const summary = summarize({
    schemaVersion: 'collab-woodpecker-repository-secrets-validation/v1',
    findings,
    extra: {
      manifestPath,
      envSource,
      repoFullName,
    },
  });

  if (reportPath) {
    const absoluteReportPath = path.resolve(projectRoot, reportPath);
    await mkdir(path.dirname(absoluteReportPath), { recursive: true });
    await writeFile(absoluteReportPath, `${JSON.stringify(summary, null, 2)}\n`);
  }

  if (outputJson) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    if (reportPath) console.log(`[validate-woodpecker-repository-secrets] report=${reportPath}`);
    renderFindings(findings);
    console.log(
      `[validate-woodpecker-repository-secrets] passes=${summary.passes} warnings=${summary.warnings} blockers=${summary.blockers}`,
    );
  }

  process.exit(summary.blockers > 0 ? 1 : 0);
}

const options = parseOptions(process.argv.slice(2));
const strictProvider = Boolean(options.strict || options.require_provider);
const outputJson = Boolean(options.json);
const reportPath = options.report_path;
const manifestPath = options.manifest || defaultManifestPath;
const envFile = options.woodpecker_env || options.env_file || defaultEnvFile;
const manifest = readManifest(manifestPath);
const { env, envSource } = await loadOperatorEnv(envFile);
const repoFullName = options.repo || manifest.repo || deriveRepoFullName();
const sourceMode = manifest.sourceMode || 'local-operator-env';
const server = resolveWoodpeckerServer(env);
const token = env.WOODPECKER_TOKEN || '';
const findings = [];
const manifestSecrets = new Map(manifest.secrets.map(secret => [secret.name, secret]));
const usedSecrets = usedSecretsByWorkflow();

addFinding(
  findings,
  manifest.schemaVersion === 'collab-woodpecker-repository-secrets/v1' ? 'pass' : 'blocker',
  'woodpecker-secrets:manifest-schema',
  manifest.schemaVersion === 'collab-woodpecker-repository-secrets/v1'
    ? 'Woodpecker repository secret manifest schema version is supported.'
    : 'Woodpecker repository secret manifest schema version is missing or unsupported.',
  [`schemaVersion=${manifest.schemaVersion ?? '<missing>'}`],
);

addFinding(
  findings,
  repoFullName ? 'pass' : 'blocker',
  'woodpecker-secrets:repo',
  repoFullName
    ? `Repository full name resolved: ${repoFullName}`
    : 'Repository full name is missing.',
);

addFinding(
  findings,
  manifest.secrets.length > 0 ? 'pass' : 'blocker',
  'woodpecker-secrets:manifest-entries',
  manifest.secrets.length > 0
    ? `Manifest declares ${manifest.secrets.length} repository secret(s).`
    : 'Manifest must declare at least one repository secret.',
);

addFinding(
  findings,
  ['local-operator-env', 'vercel-runtime'].includes(sourceMode) ? 'pass' : 'blocker',
  'woodpecker-secrets:source-mode',
  ['local-operator-env', 'vercel-runtime'].includes(sourceMode)
    ? `Repository secret source mode is supported: ${sourceMode}`
    : `Repository secret source mode is unsupported: ${sourceMode}`,
);

for (const [name, files] of usedSecrets.entries()) {
  addFinding(
    findings,
    manifestSecrets.has(name) ? 'pass' : 'blocker',
    `woodpecker-secrets:manifest-covers:${name}`,
    manifestSecrets.has(name)
      ? `from_secret ${name} is covered by the manifest.`
      : `from_secret ${name} is used by workflows but missing from the manifest.`,
    [...files],
  );
}

for (const secret of manifest.secrets) {
  const names = sourceEnvNames(secret);
  addFinding(
    findings,
    /^[a-z][a-z0-9_]*$/.test(secret.name ?? '') ? 'pass' : 'blocker',
    `woodpecker-secrets:name:${secret.name ?? '<missing>'}`,
    /^[a-z][a-z0-9_]*$/.test(secret.name ?? '')
      ? `Secret name is valid: ${secret.name}`
      : 'Secret names must use lowercase snake_case.',
  );

  addFinding(
    findings,
    names.length > 0 ? 'pass' : 'blocker',
    `woodpecker-secrets:source:${secret.name}`,
    names.length > 0
      ? `Source env key(s) declared for ${secret.name}: ${names.join(', ')}`
      : `Source env key is missing for ${secret.name}.`,
  );

  const source = sourceValue(secret, env);
  if (secret.required) {
    if (source.value) {
      addFinding(
        findings,
        'pass',
        `woodpecker-secrets:source-value:${secret.name}`,
        `Source value for ${secret.name} is available from ${source.key}.`,
        [`value=${redact(source.value)}`],
      );
    } else if (sourceMode === 'vercel-runtime') {
      addFinding(
        findings,
        'pass',
        `woodpecker-secrets:source-runtime:${secret.name}`,
        `${secret.name} source value is expected from Vercel runtime env, not local operator env.`,
        [`sourceEnv=${names.join(', ')}`],
      );
    } else {
      addFinding(
        findings,
        'blocker',
        `woodpecker-secrets:source-value:${secret.name}`,
        `Source value for ${secret.name} is missing from ${names.join(', ')}.`,
        [`value=${redact(source.value)}`],
      );
    }
  }

  if (secret.validation === 'absolute-path' && source.value) {
    addFinding(
      findings,
      isAbsolutePath(source.value) ? 'pass' : 'blocker',
      `woodpecker-secrets:absolute-path:${secret.name}`,
      isAbsolutePath(source.value)
        ? `${secret.name} source value is an absolute path.`
        : `${secret.name} source value must be an absolute path.`,
    );
  }
}

const cliPath = commandPath('woodpecker-cli');
addFinding(
  findings,
  cliPath ? 'pass' : 'blocker',
  'woodpecker-secrets:cli',
  cliPath ? `woodpecker-cli is available at ${cliPath}` : 'woodpecker-cli is not installed.',
);

addFinding(
  findings,
  server ? 'pass' : 'blocker',
  'woodpecker-secrets:server',
  server ? `Woodpecker server is configured: ${server}` : 'Woodpecker server URL is missing.',
);

if (!token) {
  addFinding(
    findings,
    sourceMode === 'vercel-runtime' ? 'warn' : strictProvider ? 'blocker' : 'warn',
    'woodpecker-secrets:operator-token',
    sourceMode === 'vercel-runtime'
      ? 'WOODPECKER_TOKEN is expected from Vercel runtime env, so local provider repository secrets cannot be verified here.'
      : 'WOODPECKER_TOKEN is not set, so provider repository secrets cannot be verified.',
    [
      sourceMode === 'vercel-runtime'
        ? 'Run `node config/cicd/scripts/woodpecker-secrets/trigger-vercel-woodpecker-secret-sync.mjs --dry-run` from an environment that has WOODPECKER_SECRET_SYNC_TOKEN, or wait for the Vercel Cron sync.'
        : `Set WOODPECKER_TOKEN in ${defaultEnvFile} or inject it through a local secret manager.`,
    ],
  );
  await finish({ findings, outputJson, reportPath, manifestPath, envSource, repoFullName });
}

if (server && repoFullName && cliPath && token) {
  const list = runWoodpecker([
    '--server',
    server,
    '--token',
    token,
    'repo',
    'secret',
    'ls',
    repoFullName,
    '--format',
    '{{ .Name }}\n',
  ]);

  if (list.status !== 0) {
    const evidence = list.stderr.trim() || list.stdout.trim() || `exit code ${list.status}`;
    addFinding(
      findings,
      'blocker',
      evidence.includes('client error 401')
        ? 'woodpecker-secrets:operator-token-invalid'
        : 'woodpecker-secrets:list',
      evidence.includes('client error 401')
        ? 'Woodpecker repository secret listing failed because WOODPECKER_TOKEN was rejected.'
        : 'Woodpecker repository secret listing failed.',
      [evidence],
    );
  } else {
    const existingNames = secretNamesFromListOutput(list.stdout);
    for (const secret of manifest.secrets.filter(entry => entry.required)) {
      addFinding(
        findings,
        existingNames.has(secret.name) ? 'pass' : 'blocker',
        `woodpecker-secrets:provider:${secret.name}`,
        existingNames.has(secret.name)
          ? `Woodpecker repository secret exists: ${secret.name}`
          : `Woodpecker repository secret is missing: ${secret.name}`,
      );
    }
  }
}

await finish({ findings, outputJson, reportPath, manifestPath, envSource, repoFullName });
