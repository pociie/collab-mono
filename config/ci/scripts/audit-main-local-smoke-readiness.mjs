#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import {
  describePortOwner,
  isPidRunning,
  isManagedTempProcess,
  isPortAvailableForService,
  loadTarget,
  parseOptions,
  portOwners,
  readEnvFile,
  readMetadata,
  serviceById,
  servicePorts,
  sleep,
} from './local-service-common.mjs';

const HOMEBREW_NODE22_BIN = '/opt/homebrew/opt/node@22/bin';

function pathWithNode22(basePath) {
  if (!existsSync(`${HOMEBREW_NODE22_BIN}/node`)) return basePath;
  const parts = (basePath || '').split(':').filter(Boolean);
  if (parts.includes(HOMEBREW_NODE22_BIN)) return basePath;
  return [HOMEBREW_NODE22_BIN, ...parts].join(':');
}

const localAgentPath = pathWithNode22(process.env.PATH || '');
const localAgentCommandEnv = {
  ...process.env,
  PATH: localAgentPath,
};

function commandPath(command, env = process.env) {
  const result = spawnSync('sh', ['-lc', `command -v ${command}`], {
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

function run(command, args, env = process.env) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function parseJsonOutput(result) {
  try {
    return JSON.parse(result.stdout);
  } catch {
    return null;
  }
}

function add(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence });
}

function statusRank(status) {
  if (status === 'blocker') return 3;
  if (status === 'warn') return 2;
  return 1;
}

function profileAuditScript(profileName) {
  return ({
    'web-only': 'ci:audit-local-smoke:report',
    'backend-lite': 'ci:audit-backend-lite-smoke:report',
    'components-lite': 'ci:audit-components-lite-smoke:report',
    'components-full': 'ci:audit-components-full-smoke:report',
    'components-grpc': 'ci:audit-components-grpc-smoke:report',
    'tools-ui': 'ci:audit-tools-ui-smoke:report',
    'runtime-full': 'ci:audit-runtime-full-smoke:report',
    'dapr-chat': 'ci:audit-dapr-chat-smoke:report',
  })[profileName] ?? 'ci:audit-local-smoke:report';
}

function renderFindings(findings) {
  const sorted = [...findings].sort((a, b) => statusRank(b.status) - statusRank(a.status));
  for (const finding of sorted) {
    const prefix = finding.status.toUpperCase().padEnd(7);
    console.log(`${prefix} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence ?? []) {
      console.log(`        - ${evidence}`);
    }
  }
}

function nextActionForFinding(finding) {
  if (finding.status !== 'blocker') return null;
  if (finding.id === 'runtime:node') {
    return 'Use Node 22 before starting Woodpecker local backend work. The repository `.nvmrc` is set to 22; switch with your local Node version manager, then rerun the audit.';
  }
  if (finding.id === 'runtime:npm') {
    return 'Use npm 10 before starting Woodpecker local backend work. Node 22 normally ships with npm 10; after switching Node, rerun the audit.';
  }
  if (finding.id === 'docker:cli') {
    return 'Install Docker Desktop or another Docker CLI provider, then rerun the audit.';
  }
  if (finding.id === 'docker:daemon') {
    return 'Start Docker Desktop or another Docker daemon, then run `npm run ci:woodpecker:config` and rerun the audit.';
  }
  if (finding.id === 'woodpecker:env') {
    return 'Copy `config/ci/woodpecker/woodpecker.env.example` to `config/ci/woodpecker/woodpecker.env`, fill GitHub credentials, add `WOODPECKER_AGENT_SECRET`, then run `npm run ci:woodpecker:validate-env`.';
  }
  if (finding.id === 'woodpecker:public-host') {
    return 'Set `WOODPECKER_HOST` to the public URL used by the GitHub OAuth callback, update the OAuth callback to `<WOODPECKER_HOST>/authorize`, then run `npm run ci:woodpecker:validate-public-reachable`.';
  }
  if (finding.id === 'woodpecker:local-agent-runtime') {
    return 'Start the host local backend agent with `npm run ci:woodpecker:local-agent:up`, then rerun the readiness audit.';
  }
  if (finding.id.startsWith('port:') && finding.evidence?.some(item => item.includes('.tmp/ci-local-deploy') || item.includes('.tmp/ci-local-smoke'))) {
    return `Run \`npm run ci:cleanup-local-smoke-conflicts:apply -- --profile ${profileName}\` to stop stale repo-local \`.tmp\` processes for this profile, then rerun the readiness audit. External process blockers still need manual handling.`;
  }
  if (finding.id.startsWith('port:')) {
    return `Stop or move the unmanaged process shown in the port evidence, then rerun \`npm run ${profileAuditScript(profileName)}\`. CI will only stop processes recorded in \`.tmp/ci-local-smoke/services.json\`.`;
  }
  if (finding.id.startsWith('file:')) {
    return `Create or restore the required file: ${finding.id.slice('file:'.length)}.`;
  }
  if (finding.id === 'deploy:target' || finding.id === 'deploy:target-load') {
    return 'Fix `config/deploy/targets/macbook-local.json`, then run `node config/deploy/scripts/validate-target.mjs config/deploy/targets/macbook-local.json`.';
  }
  return null;
}

function buildNextActions(findings) {
  return [
    ...new Set(findings.map(nextActionForFinding).filter(action => typeof action === 'string')),
  ];
}

async function textEquals(leftPath, rightPath) {
  if (!existsSync(leftPath) || !existsSync(rightPath)) return false;
  const [left, right] = await Promise.all([
    readFile(leftPath, 'utf8'),
    readFile(rightPath, 'utf8'),
  ]);
  return left === right;
}

async function isPortAvailableForAudit(port, host, attempts = 3) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    if (await isPortAvailableForService(port, host)) return true;
    if (attempt < attempts) await sleep(100);
  }
  return false;
}

const options = parseOptions(process.argv.slice(2));
const targetId = options.target || 'macbook-local';
const profileName = options.profile || 'web-only';
const strict = Boolean(options.strict);
const outputJson = Boolean(options.json);
const reportPath = options.report_path;
const findings = [];

for (const requiredPath of [
  '.woodpecker/ci-loop-architecture.yml',
  '.woodpecker/ci-quality.yml',
  '.woodpecker/ci-fitness.yml',
  '.woodpecker/ci-typecheck.yml',
  '.woodpecker/ci-test.yml',
  '.woodpecker/ci-coverage.yml',
  '.woodpecker/ci-build.yml',
  '.woodpecker/main-local-smoke.yml',
  '.woodpecker/runtime-component-readiness.yml',
  'config/ci/woodpecker/docker-compose.yml',
  'config/ci/scripts/run-main-local-smoke.mjs',
  'config/ci/scripts/deploy-local-runtime.mjs',
  'config/ci/scripts/validate-local-deploy-report.mjs',
  'config/ci/scripts/start-local-services.mjs',
  'config/ci/scripts/stop-local-services.mjs',
  'config/ci/scripts/wait-on-http.mjs',
  'config/ci/scripts/wait-on-grpc.mjs',
  'config/ci/scripts/run-smoke-command.mjs',
  'config/ci/scripts/assert-http-response.mjs',
  'config/ci/scripts/validate-woodpecker-env.mjs',
  'config/ci/scripts/validate-woodpecker-required-checks.mjs',
  'config/ci/scripts/audit-turborepo-ci.mjs',
  'config/ci/scripts/verify-woodpecker-repository.mjs',
  'config/ci/scripts/verify-github-woodpecker-status.mjs',
  'config/ci/scripts/verify-cicd-cutover-readiness.mjs',
  'config/ci/woodpecker/required-checks.json',
  `config/deploy/targets/${targetId}.json`,
]) {
  add(
    findings,
    existsSync(requiredPath) ? 'pass' : 'blocker',
    `file:${requiredPath}`,
    existsSync(requiredPath) ? 'required file exists' : 'required file is missing',
    [requiredPath],
  );
}

const nodePath = commandPath('node', localAgentCommandEnv);
const nodeVersion = nodePath
  ? run('node', ['--version'], localAgentCommandEnv).stdout.trim().replace(/^v/, '')
  : process.versions.node;
const nodeMajor = Number(nodeVersion.split('.')[0]);
add(
  findings,
  nodeMajor === 22 ? 'pass' : 'blocker',
  'runtime:node',
  nodeMajor === 22
    ? `Node major is 22 for local backend agent commands (${nodeVersion})`
    : `Node 22 is required for the local backend agent; resolved Node is ${nodeVersion}`,
  nodePath ? [nodePath] : [],
);

for (const command of ['node', 'npm', 'lsof']) {
  const found = commandPath(command, command === 'lsof' ? process.env : localAgentCommandEnv);
  add(
    findings,
    found ? 'pass' : 'blocker',
    `command:${command}`,
    found ? `command is available at ${found}` : `required command is missing: ${command}`,
  );
}

const npmPath = commandPath('npm', localAgentCommandEnv);
if (npmPath) {
  const npmVersion = run('npm', ['--version'], localAgentCommandEnv).stdout.trim();
  const npmMajor = Number(npmVersion.split('.')[0]);
  add(
    findings,
    npmMajor === 10 ? 'pass' : 'blocker',
    'runtime:npm',
    npmMajor === 10
      ? `npm major is 10 (${npmVersion})`
      : `npm 10 is required for the local backend agent; current npm is ${npmVersion || '<unknown>'}`,
    [npmPath],
  );
}

if (profileName === 'dapr-chat') {
  const daprPath = commandPath('dapr');
  add(
    findings,
    daprPath ? 'pass' : 'blocker',
    'command:dapr',
    daprPath ? `command is available at ${daprPath}` : 'Dapr CLI is required for dapr-chat smoke.',
  );
}

const dockerPath = commandPath('docker');
if (!dockerPath) {
  add(findings, 'blocker', 'docker:cli', 'Docker CLI is required for Woodpecker Docker backend.');
} else {
  const dockerInfo = run('docker', ['info']);
  add(
    findings,
    dockerInfo.status === 0 ? 'pass' : 'blocker',
    'docker:daemon',
    dockerInfo.status === 0
      ? 'Docker daemon is reachable.'
      : 'Docker daemon is not reachable. Start Docker Desktop or another Docker daemon.',
    [dockerPath],
  );
}

for (const command of ['woodpecker-cli', 'woodpecker-agent']) {
  const found = commandPath(command);
  add(
    findings,
    found ? 'pass' : 'warn',
    `woodpecker:${command}`,
    found ? `${command} is available at ${found}` : `${command} is not installed on PATH.`,
  );
}

add(
  findings,
  existsSync('config/ci/woodpecker/docker-compose.yml') ? 'pass' : 'blocker',
  'woodpecker:server-runtime',
  existsSync('config/ci/woodpecker/docker-compose.yml')
    ? 'Woodpecker server is provided by Docker compose.'
    : 'Woodpecker server runtime configuration is missing.',
  ['config/ci/woodpecker/docker-compose.yml'],
);

const workflows = run('node', ['config/ci/scripts/validate-woodpecker-workflows.mjs']);
add(
  findings,
  workflows.status === 0 ? 'pass' : 'blocker',
  'woodpecker:workflow-contract',
  workflows.status === 0
    ? 'Woodpecker workflow contract validates.'
    : 'Woodpecker workflow contract validation failed.',
  [workflows.stderr.trim() || workflows.stdout.trim()].filter(Boolean),
);

const requiredChecks = run('node', [
  'config/ci/scripts/validate-woodpecker-required-checks.mjs',
]);
add(
  findings,
  requiredChecks.status === 0 ? 'pass' : 'blocker',
  'woodpecker:required-check-contract',
  requiredChecks.status === 0
    ? 'Woodpecker required check contract validates.'
    : 'Woodpecker required check contract validation failed.',
  [requiredChecks.stderr.trim() || requiredChecks.stdout.trim()].filter(Boolean),
);

const turborepoAudit = run('node', ['config/ci/scripts/audit-turborepo-ci.mjs', '--json']);
const turborepoAuditOutput = turborepoAudit.stdout.trim() || turborepoAudit.stderr.trim();
const turborepoAuditSummary = parseJsonOutput(turborepoAudit);
const turborepoFindings = turborepoAuditSummary?.findings ?? [];
const remoteCacheSecretFindings = turborepoFindings.filter(
  finding => finding.id === 'turbo:woodpecker-remote-cache-secrets',
);
const turborepoWiringBlockers = turborepoFindings.filter(
  finding =>
    finding.status === 'blocker' && finding.id !== 'turbo:woodpecker-remote-cache-secrets',
);
add(
  findings,
  turborepoAudit.status === 0 && turborepoWiringBlockers.length === 0 ? 'pass' : 'blocker',
  'turbo:ci-wiring',
  turborepoAudit.status === 0 && turborepoWiringBlockers.length === 0
    ? 'Turborepo CI wiring validates; Remote Cache readiness is reported separately by the Turborepo audit.'
    : 'Turborepo CI wiring audit failed.',
  turborepoWiringBlockers.length > 0
    ? turborepoWiringBlockers.map(finding => `${finding.id}: ${finding.message}`)
    : turborepoAuditSummary
      ? [
          `passes=${turborepoAuditSummary.passes}`,
          `warnings=${turborepoAuditSummary.warnings}`,
          `provider-blockers=${remoteCacheSecretFindings.filter(finding => finding.status === 'blocker').length}`,
        ]
      : turborepoAuditOutput
        ? [turborepoAuditOutput.split('\n')[0]]
        : [],
);

for (const finding of remoteCacheSecretFindings) {
  if (finding.status === 'blocker') {
    add(
      findings,
      'warn',
      'turbo:woodpecker-remote-cache-secrets',
      'Woodpecker Remote Cache repository secret verification is not proven yet; this is a cutover blocker but not a local smoke runtime blocker.',
      finding.evidence ?? [],
    );
  }
}

const woodpeckerEnv = run('node', ['config/ci/scripts/validate-woodpecker-env.mjs']);
const woodpeckerEnvOutput = woodpeckerEnv.status === 0
  ? '[validate-woodpecker-env] ok'
  : (woodpeckerEnv.stderr.trim() || woodpeckerEnv.stdout.trim());
add(
  findings,
  woodpeckerEnv.status === 0 ? 'pass' : 'blocker',
  'woodpecker:env',
  woodpeckerEnv.status === 0
    ? 'Woodpecker local env file validates.'
    : 'Woodpecker local env file is missing or incomplete.',
  [woodpeckerEnvOutput].filter(Boolean),
);

if (existsSync('config/ci/woodpecker/woodpecker.env')) {
  const woodpeckerEnvValues = await readEnvFile('config/ci/woodpecker/woodpecker.env');
  const woodpeckerHost = woodpeckerEnvValues.WOODPECKER_HOST ?? '';
  const publicHostValidation = run('node', [
    'config/ci/scripts/validate-woodpecker-env.mjs',
    '--require-public-host',
    '--check-reachable',
  ]);
  add(
    findings,
    publicHostValidation.status === 0 ? 'pass' : 'blocker',
    'woodpecker:public-host',
    publicHostValidation.status === 0
      ? 'WOODPECKER_HOST is public and responds for GitHub callback/webhook use.'
      : 'WOODPECKER_HOST must be a public, reachable URL for GitHub callback/webhook use.',
    woodpeckerHost ? [woodpeckerHost] : [],
  );
}

if (existsSync('.tmp/ci-woodpecker/local-agent.json')) {
  const localAgentMetadata = JSON.parse(
    await readFile('.tmp/ci-woodpecker/local-agent.json', 'utf8'),
  );
  add(
    findings,
    isPidRunning(localAgentMetadata.pid) ? 'pass' : 'blocker',
    'woodpecker:local-agent-runtime',
    isPidRunning(localAgentMetadata.pid)
      ? 'Woodpecker host local backend agent is running.'
      : 'Woodpecker host local backend agent metadata exists, but the process is not running.',
    [
      `pid=${localAgentMetadata.pid}`,
      `server=${localAgentMetadata.server}`,
      `labels=${localAgentMetadata.filterLabels}`,
    ],
  );
} else {
  add(
    findings,
    'blocker',
    'woodpecker:local-agent-runtime',
    'Woodpecker host local backend agent is not running. Start it with `npm run ci:woodpecker:local-agent:up`.',
  );
}

const targetValidation = run('node', [
  'config/deploy/scripts/validate-target.mjs',
  `config/deploy/targets/${targetId}.json`,
]);
add(
  findings,
  targetValidation.status === 0 ? 'pass' : 'blocker',
  'deploy:target',
  targetValidation.status === 0
    ? `deployment target validates: ${targetId}`
    : `deployment target validation failed: ${targetId}`,
  [targetValidation.stderr.trim() || targetValidation.stdout.trim()].filter(Boolean),
);

let target = null;
try {
  target = await loadTarget(targetId);
} catch (error) {
  add(
    findings,
    'blocker',
    'deploy:target-load',
    error instanceof Error ? error.message : String(error),
  );
}

if (target) {
  add(
    findings,
    target.envFile && existsSync(target.envFile) ? 'pass' : 'blocker',
    'deploy:env-file',
    target.envFile
      ? `target envFile is available: ${target.envFile}`
      : 'target envFile is missing; local smoke should use provider-neutral defaults.',
    target.envFile ? [target.envFile] : [],
  );
  const metadata = await readMetadata(target);
  const ownedServices = new Map(
    (metadata?.services ?? [])
      .filter(service => isPidRunning(service.pid))
      .map(service => [service.id, service]),
  );
  const services = serviceById(target);
  const profile = target.profiles?.[profileName] ?? [];
  const smokeCommands = target.profileSmokeCommands?.[profileName] ?? [];
  const profileEnvFile = target.profileEnvFiles?.[profileName];
  if (profileEnvFile) {
    add(
      findings,
      existsSync(profileEnvFile) ? 'pass' : 'blocker',
      `profile-env:${profileName}`,
      existsSync(profileEnvFile)
        ? `profile env file is available: ${profileEnvFile}`
        : `profile env file is missing: ${profileEnvFile}`,
      [profileEnvFile],
    );
  }
  add(
    findings,
    'pass',
    `profile-smoke:${profileName}`,
    smokeCommands.length > 0
      ? `profile has ${smokeCommands.length} smoke command(s)`
      : 'profile has no smoke commands; readiness relies on health checks only',
  );
  if (profile.length === 0) {
    add(
      findings,
      smokeCommands.length > 0 ? 'pass' : 'blocker',
      `profile:${profileName}`,
      smokeCommands.length > 0
        ? `deployment target defines command-only profile: ${profileName}`
        : `deployment target does not define services or smoke commands for profile: ${profileName}`,
    );
  }
  for (const serviceId of profile) {
    const service = services.get(serviceId);
    if (!service) {
      add(
        findings,
        'blocker',
        `port:${serviceId}`,
        `profile references unknown service: ${serviceId}`,
      );
      continue;
    }
    for (const port of servicePorts(service)) {
      const available = await isPortAvailableForAudit(port, target.host);
      if (available) {
        add(findings, 'pass', `port:${port}`, `required port is available for ${service.id}`);
        continue;
      }
      const owner = describePortOwner(port);
      const owners = portOwners(port);
      const owned = [...ownedPids].some(pid => owner.includes(String(pid)));
      const cleanupCandidate = owners.length > 0 && owners.every(portOwner => (
        isManagedTempProcess(target, portOwner)
      ));
      add(
        findings,
        owned ? 'warn' : 'blocker',
        `port:${port}`,
        owned
          ? `required port is occupied by an owned local-smoke process for ${service.id}`
          : cleanupCandidate
            ? `required port is occupied by a stale repo-local temp process for ${service.id}`
          : `required port is occupied by an unmanaged process for ${service.id}`,
        [owner],
      );
    }
  }
}

const envPairs = [
  ['config/ci/github/env.develop.ci', 'config/ci/env/develop.env'],
  ['config/ci/github/env.dapr-smoke.ci', 'config/ci/env/dapr-smoke.env'],
];

for (const [compatPath, neutralPath] of envPairs) {
  const equal = await textEquals(compatPath, neutralPath);
  add(
    findings,
    equal ? 'pass' : 'warn',
    `env:${neutralPath}`,
    equal
      ? `${neutralPath} matches ${compatPath}`
      : `${neutralPath} differs from compatibility env ${compatPath}`,
  );
}

const githubActionsMigration = run('node', [
  'config/ci/scripts/audit-github-actions-migration.mjs',
  '--json',
]);
try {
  const migrationSummary = JSON.parse(githubActionsMigration.stdout);
  for (const finding of migrationSummary.findings ?? []) {
    add(
      findings,
      finding.status,
      finding.id,
      finding.message,
      finding.evidence ?? [],
    );
  }
} catch {
  add(
    findings,
    'warn',
    'github-actions:migration',
    'GitHub Actions migration audit did not emit valid JSON.',
    [githubActionsMigration.stderr.trim() || githubActionsMigration.stdout.trim()],
  );
}

const summary = {
  schemaVersion: 'collab-main-local-smoke-readiness/v1',
  ok: !findings.some(finding => finding.status === 'blocker'),
  blockers: findings.filter(finding => finding.status === 'blocker').length,
  warnings: findings.filter(finding => finding.status === 'warn').length,
  passes: findings.filter(finding => finding.status === 'pass').length,
  targetId,
  profile: profileName,
  findings,
  nextActions: buildNextActions(findings),
};

if (reportPath) {
  const absoluteReportPath = path.resolve(process.cwd(), reportPath);
  await mkdir(path.dirname(absoluteReportPath), { recursive: true });
  await writeFile(absoluteReportPath, `${JSON.stringify(summary, null, 2)}\n`);
}

if (outputJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(
    `[audit-main-local-smoke-readiness] passes=${summary.passes} warnings=${summary.warnings} blockers=${summary.blockers}`,
  );
  if (reportPath) {
    console.log(`[audit-main-local-smoke-readiness] report=${reportPath}`);
  }
  renderFindings(findings);
  if (summary.nextActions.length > 0) {
    console.log('NEXT ACTIONS');
    for (const action of summary.nextActions) {
      console.log(`        - ${action}`);
    }
  }
}

if (strict && !summary.ok) {
  process.exit(1);
}
