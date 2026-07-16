#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { parseOptions, readEnvFile } from './local-service-common.mjs';

function add(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence });
}

function render(findings) {
  const rank = { blocker: 3, warn: 2, pass: 1 };
  for (const finding of [...findings].sort((a, b) => rank[b.status] - rank[a.status])) {
    console.log(`${finding.status.toUpperCase().padEnd(7)} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence) {
      console.log(`        - ${evidence}`);
    }
  }
}

function run(command, args) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function commandOutput(command, args) {
  const result = run(command, args);
  return result.status === 0 ? result.stdout.trim() : '';
}

function normalizeBaseUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    url.hash = '';
    url.search = '';
    url.pathname = url.pathname.replace(/\/+$/, '');
    return url.toString().replace(/\/$/, '');
  } catch {
    return '';
  }
}

function deriveRepoFullName() {
  const remote = run('git', ['remote', 'get-url', 'origin']);
  if (remote.status !== 0) return '';
  const value = remote.stdout.trim();
  const match = value.match(/github\.com[:/](?<owner>[^/]+)\/(?<repo>[^/.]+)(?:\.git)?$/);
  if (!match?.groups) return '';
  return `${match.groups.owner}/${match.groups.repo}`;
}

async function readText(filePath) {
  return existsSync(filePath) ? readFile(filePath, 'utf8') : '';
}

function hasTurboCommand(text) {
  return (
    /\b(?:npx\s+)?turbo\s+run\s+/.test(text) ||
    /['"]npx['"]\s*,\s*\[\s*['"]turbo['"]\s*,\s*['"]run['"]/.test(text) ||
    /['"]turbo['"]\s*,\s*\[\s*['"]run['"]/.test(text)
  );
}

function maskedPresence(value) {
  return value?.trim() ? '<set>' : '<empty>';
}

function envKeysFromText(text) {
  return text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#') && line.includes('='))
    .map(line => line.slice(0, line.indexOf('=')).trim())
    .filter(Boolean);
}

function uniqueValues(values) {
  return [...new Set(values)];
}

const options = parseOptions(process.argv.slice(2));
const outputJson = Boolean(options.json);
const strict = Boolean(options.strict);
const requireRemoteCache = Boolean(options.require_remote_cache);
const envFile =
  options.woodpecker_env || options.env_file || 'config/ci/woodpecker/woodpecker.env';
const findings = [];
const repoFullName = options.repo || deriveRepoFullName();

const packageJson = JSON.parse(await readText('package.json'));
const turboJsonText = await readText('turbo.json');
const turboJson = turboJsonText ? JSON.parse(turboJsonText) : null;
const githubWorkflowPath = '.github/workflows/ci.yml';
const githubWorkflowExists = existsSync(githubWorkflowPath);
const githubWorkflow = await readText(githubWorkflowPath);
const woodpeckerCiWorkflowPaths = [
  '.woodpecker/ci-quality.yml',
  '.woodpecker/ci-fitness.yml',
  '.woodpecker/ci-typecheck.yml',
  '.woodpecker/ci-test.yml',
  '.woodpecker/ci-coverage.yml',
  '.woodpecker/ci-build.yml',
];
const woodpeckerCi = (await Promise.all(woodpeckerCiWorkflowPaths.map(readText))).join('\n');
const woodpeckerSmoke = await readText('.woodpecker/main-local-smoke.yml');
const runQuality = await readText('config/ci/scripts/run-quality.mjs');
const runTypecheck = await readText('config/ci/scripts/run-typecheck.mjs');
const runTest = await readText('config/ci/scripts/run-test.mjs');
const runBuild = await readText('config/ci/scripts/run-build.mjs');
const ciEnvTexts = await Promise.all([
  readText('config/ci/env/develop.env'),
  readText('config/ci/env/dapr-smoke.env'),
]);
const woodpeckerEnv = existsSync(envFile) ? await readEnvFile(envFile) : {};
const woodpeckerServer = normalizeBaseUrl(
  process.env.WOODPECKER_SERVER || woodpeckerEnv.WOODPECKER_HOST,
);
const woodpeckerToken = process.env.WOODPECKER_TOKEN || woodpeckerEnv.WOODPECKER_TOKEN || '';

const turboVersion = commandOutput('npx', ['turbo', '--version']);
add(
  findings,
  turboVersion ? 'pass' : 'blocker',
  'turbo:binary',
  turboVersion ? `Turborepo CLI is available: ${turboVersion}` : 'Turborepo CLI is not available.',
);

add(
  findings,
  packageJson.devDependencies?.turbo ? 'pass' : 'blocker',
  'turbo:dependency',
  packageJson.devDependencies?.turbo
    ? `package.json declares turbo: ${packageJson.devDependencies.turbo}`
    : 'package.json does not declare turbo.',
);

const requiredTasks = ['build', 'test', 'lint', 'fitness'];
const missingTasks = requiredTasks.filter(task => !turboJson?.tasks?.[task]);
add(
  findings,
  missingTasks.length === 0 ? 'pass' : 'blocker',
  'turbo:tasks',
  missingTasks.length === 0
    ? `turbo.json defines required CI tasks: ${requiredTasks.join(', ')}`
    : `turbo.json is missing CI tasks: ${missingTasks.join(', ')}`,
);

const globalEnv = turboJson?.globalEnv ?? [];
const globalPassThroughEnv = turboJson?.globalPassThroughEnv ?? [];
const duplicateGlobalEnv = globalEnv.filter((key, index) => globalEnv.indexOf(key) !== index);
const sensitiveNamePattern = /(?:TOKEN|SECRET|PASSWORD|API_KEY)$/;
const sensitiveGlobalEnv = globalEnv.filter(key => sensitiveNamePattern.test(key));
const committedCiEnvKeys = uniqueValues(ciEnvTexts.flatMap(envKeysFromText));
const committedSensitiveKeys = committedCiEnvKeys.filter(key => sensitiveNamePattern.test(key));
const committedSharedKeys = committedCiEnvKeys.filter(key => !sensitiveNamePattern.test(key));
const missingSharedGlobalEnv = committedSharedKeys.filter(key => !globalEnv.includes(key));
const requiredPassThroughEnv = [
  'OPENAI_API_KEY',
  'NOTION_API_KEY',
  'NOTION_DOCUMENTS_DB_ID',
  'NOTION_WORKSPACE_DB_ID',
  'NOTION_TEAMS_DB_ID',
  'REDIS_PASSWORD',
  'TURBO_TOKEN',
  'TURBO_TEAM',
  'WOODPECKER_TOKEN',
  'GITHUB_TOKEN',
  'GH_TOKEN',
];
const missingPassThroughEnv = requiredPassThroughEnv.filter(
  key => !globalPassThroughEnv.includes(key),
);

add(
  findings,
  duplicateGlobalEnv.length === 0 ? 'pass' : 'blocker',
  'turbo:global-env-unique',
  duplicateGlobalEnv.length === 0
    ? 'turbo.json globalEnv has no duplicate keys.'
    : `turbo.json globalEnv has duplicate keys: ${uniqueValues(duplicateGlobalEnv).join(', ')}`,
);

add(
  findings,
  sensitiveGlobalEnv.length === 0 ? 'pass' : 'blocker',
  'turbo:global-env-non-secret',
  sensitiveGlobalEnv.length === 0
    ? 'turbo.json globalEnv contains only shared non-secret runtime keys.'
    : `Secret-like keys must not be in globalEnv: ${sensitiveGlobalEnv.join(', ')}`,
);

add(
  findings,
  missingSharedGlobalEnv.length === 0 ? 'pass' : 'blocker',
  'turbo:shared-ci-env-global',
  missingSharedGlobalEnv.length === 0
    ? 'Committed shared CI env keys are represented in turbo.json globalEnv.'
    : `Committed shared CI env keys are missing from globalEnv: ${missingSharedGlobalEnv.join(', ')}`,
);

add(
  findings,
  committedSensitiveKeys.length === 0 ? 'pass' : 'blocker',
  'turbo:committed-ci-env-non-secret',
  committedSensitiveKeys.length === 0
    ? 'Committed CI env files do not declare secret-like keys.'
    : `Secret-like keys must move out of committed CI env files: ${committedSensitiveKeys.join(', ')}`,
);

add(
  findings,
  missingPassThroughEnv.length === 0 ? 'pass' : 'blocker',
  'turbo:secret-env-passthrough',
  missingPassThroughEnv.length === 0
    ? 'Secret and operator token env keys are declared in globalPassThroughEnv.'
    : `Secret/operator env keys are missing from globalPassThroughEnv: ${missingPassThroughEnv.join(', ')}`,
);

const turboBackedCiScriptEvidence = [
  ['test', runTest],
  ['build', runBuild],
];
const nonTurboScripts = turboBackedCiScriptEvidence
  .filter(([, text]) => !hasTurboCommand(text))
  .map(([name]) => name);
add(
  findings,
  nonTurboScripts.length === 0 ? 'pass' : 'blocker',
  'turbo:ci-scripts',
  nonTurboScripts.length === 0
    ? 'CI wrapper scripts call `turbo run` for cache-backed test and build tasks.'
    : `CI wrapper scripts do not consistently call turbo for cache-backed tasks: ${nonTurboScripts.join(', ')}`,
);

add(
  findings,
  woodpeckerCi.includes('node config/ci/scripts/run-quality.mjs') &&
    woodpeckerCi.includes('node config/ci/scripts/run-typecheck.mjs') &&
    woodpeckerCi.includes('node config/ci/scripts/run-test.mjs') &&
    woodpeckerCi.includes('node config/ci/scripts/run-build.mjs')
    ? 'pass'
    : 'blocker',
  'turbo:woodpecker-ci',
  'Woodpecker CI delegates quality/typecheck/test/build to repository scripts that run Turborepo.',
);

add(
  findings,
  woodpeckerSmoke.includes('node config/ci/scripts/run-main-local-smoke.mjs')
    ? 'pass'
    : 'blocker',
  'turbo:woodpecker-smoke',
  woodpeckerSmoke.includes('node config/ci/scripts/run-main-local-smoke.mjs')
    ? 'main-local-smoke delegates to run-main-local-smoke, which runs npm test/build scripts through Turborepo.'
    : 'main-local-smoke does not delegate to run-main-local-smoke.',
);

add(
  findings,
  !githubWorkflowExists ||
    (githubWorkflow.includes('TURBO_TOKEN') && githubWorkflow.includes('TURBO_TEAM'))
    ? 'pass'
    : 'warn',
  'turbo:github-actions-env',
  !githubWorkflowExists
    ? 'GitHub Actions workflow is absent; Turborepo Remote Cache is owned by Woodpecker and local env configuration.'
    : githubWorkflow.includes('TURBO_TOKEN') && githubWorkflow.includes('TURBO_TEAM')
      ? 'GitHub Actions migration workflow exposes TURBO_TOKEN and TURBO_TEAM to turbo commands.'
      : 'GitHub Actions workflow does not expose TURBO_TOKEN/TURBO_TEAM.',
);

const runtimeTurboToken = process.env.TURBO_TOKEN;
const runtimeTurboTeam = process.env.TURBO_TEAM;
const envTurboToken = woodpeckerEnv.TURBO_TOKEN;
const envTurboTeam = woodpeckerEnv.TURBO_TEAM;
const localTurboConfigExists = existsSync('.turbo/config.json');
const remoteCacheConfigured =
  (runtimeTurboToken && runtimeTurboTeam) ||
  (envTurboToken && envTurboTeam) ||
  localTurboConfigExists;

add(
  findings,
  remoteCacheConfigured ? 'pass' : requireRemoteCache ? 'blocker' : 'warn',
  'turbo:remote-cache-config',
  remoteCacheConfigured
    ? 'Remote Cache credentials or local link metadata are present.'
    : requireRemoteCache
      ? 'Remote Cache is required for this audit, but credentials or local link metadata are not present.'
      : 'Remote Cache is not proven configured in the current shell or Woodpecker env file.',
  [
    `shell TURBO_TOKEN=${maskedPresence(runtimeTurboToken)}`,
    `shell TURBO_TEAM=${maskedPresence(runtimeTurboTeam)}`,
    `${envFile} TURBO_TOKEN=${maskedPresence(envTurboToken)}`,
    `${envFile} TURBO_TEAM=${maskedPresence(envTurboTeam)}`,
    `.turbo/config.json=${localTurboConfigExists ? 'present' : 'missing'}`,
  ],
);

add(
  findings,
  envTurboToken && envTurboTeam ? 'pass' : requireRemoteCache ? 'blocker' : 'warn',
  'turbo:woodpecker-local-agent-env',
  envTurboToken && envTurboTeam
    ? 'Woodpecker local backend agent can inherit TURBO_TOKEN/TURBO_TEAM from the shared env file.'
    : requireRemoteCache
      ? 'Remote Cache is required, but the shared Woodpecker env file does not prove local-agent cache credentials.'
      : 'Woodpecker local backend agent is not proven to receive TURBO_TOKEN/TURBO_TEAM from the shared env file.',
);

add(
  findings,
  woodpeckerCi.includes('TURBO_TOKEN') || woodpeckerCi.includes('from_secret')
    ? 'pass'
    : 'warn',
  'turbo:woodpecker-docker-secrets',
  woodpeckerCi.includes('TURBO_TOKEN') || woodpeckerCi.includes('from_secret')
    ? 'Woodpecker Docker backend pipeline appears to declare Remote Cache secret injection.'
    : 'Woodpecker Docker backend pipeline does not yet declare TURBO_TOKEN/TURBO_TEAM secret injection.',
);

if (!woodpeckerToken) {
  add(
    findings,
    requireRemoteCache ? 'blocker' : 'warn',
    'turbo:woodpecker-remote-cache-secrets',
    requireRemoteCache
      ? 'Remote Cache is required, but Woodpecker repository secrets cannot be verified because WOODPECKER_TOKEN is not set.'
      : 'Woodpecker repository Remote Cache secrets cannot be verified because WOODPECKER_TOKEN is not set.',
    [
      'After repository activation, run with WOODPECKER_TOKEN to verify turbo_token and turbo_team are registered.',
    ],
  );
} else if (!woodpeckerServer || !repoFullName) {
  add(
    findings,
    requireRemoteCache ? 'blocker' : 'warn',
    'turbo:woodpecker-remote-cache-secrets',
    requireRemoteCache
      ? 'Remote Cache is required, but Woodpecker secrets cannot be verified because server or repo name is missing.'
      : 'Woodpecker Remote Cache secrets cannot be verified because server or repo name is missing.',
    [`server=${woodpeckerServer || '<missing>'}`, `repo=${repoFullName || '<missing>'}`],
  );
} else {
  const secretList = run('woodpecker-cli', [
    '--server',
    woodpeckerServer,
    '--token',
    woodpeckerToken,
    'repo',
    'secret',
    'ls',
    repoFullName,
    '--format',
    '{{ .Name }} {{ list .Events }}\n',
  ]);
  const secretOutput = secretList.stdout.trim();
  const secretNames = new Set(
    secretOutput
      .split(/\r?\n/)
      .map(line => line.trim().split(/\s+/, 1)[0])
      .filter(Boolean),
  );
  const missing = ['turbo_token', 'turbo_team'].filter(name => !secretNames.has(name));
  const secretsVerified = secretList.status === 0 && missing.length === 0;
  add(
    findings,
    secretsVerified ? 'pass' : requireRemoteCache ? 'blocker' : 'warn',
    'turbo:woodpecker-remote-cache-secrets',
    secretsVerified
      ? 'Woodpecker repository has Remote Cache secrets registered.'
      : requireRemoteCache
        ? 'Remote Cache is required, but Woodpecker repository Remote Cache secrets are missing or could not be read.'
        : 'Woodpecker repository Remote Cache secrets are missing or could not be read.',
    secretList.status === 0
      ? [`missing=${missing.length ? missing.join(', ') : '<none>'}`]
      : [secretList.stderr.trim() || secretList.stdout.trim() || `exit code ${secretList.status}`],
  );
}

const summary = {
  schemaVersion: 'collab-turborepo-ci-audit/v1',
  ok: !findings.some(finding => finding.status === 'blocker'),
  blockers: findings.filter(finding => finding.status === 'blocker').length,
  warnings: findings.filter(finding => finding.status === 'warn').length,
  passes: findings.filter(finding => finding.status === 'pass').length,
  findings,
};

if (outputJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(
    `[audit-turborepo-ci] passes=${summary.passes} warnings=${summary.warnings} blockers=${summary.blockers}`,
  );
  render(findings);
}

if (strict && !summary.ok) {
  process.exit(1);
}
