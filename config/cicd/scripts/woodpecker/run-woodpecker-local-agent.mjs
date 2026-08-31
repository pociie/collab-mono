#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, openSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions, readEnvFile } from '../local-smoke/local-service-common.mjs';

const HOMEBREW_NODE22_BIN = '/opt/homebrew/opt/node@22/bin';
const METADATA_PATH = '.tmp/ci-woodpecker/local-agent.json';
const LOG_PATH = '.tmp/ci-woodpecker/local-agent.log';
const AGENT_CONFIG_PATH = '.tmp/ci-woodpecker/local-agent.conf';
const DEFAULT_WOODPECKER_ENV = 'config/cicd/woodpecker/woodpecker.env';

function commandPath(command) {
  const result = spawnSync('sh', ['-lc', `command -v ${command}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

function pathWithNode22(basePath) {
  if (!existsSync(`${HOMEBREW_NODE22_BIN}/node`)) return basePath;
  const parts = (basePath || '').split(':').filter(Boolean);
  if (parts.includes(HOMEBREW_NODE22_BIN)) return basePath;
  return [HOMEBREW_NODE22_BIN, ...parts].join(':');
}

function fail(message) {
  console.error(`[run-woodpecker-local-agent] ${message}`);
  process.exit(1);
}

function isPidRunning(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function readMetadata() {
  if (!existsSync(METADATA_PATH)) return null;
  return JSON.parse(await readFile(METADATA_PATH, 'utf8'));
}

const options = parseOptions(process.argv.slice(2));
const agentPath = commandPath('woodpecker-agent');
const envFile = options.woodpecker_env || options.env_file || DEFAULT_WOODPECKER_ENV;
const fileEnv = existsSync(envFile) ? await readEnvFile(envFile) : {};
const env = {
  ...fileEnv,
  ...process.env,
  PATH: pathWithNode22(process.env.PATH || fileEnv.PATH || ''),
  WOODPECKER_SERVER:
    process.env.WOODPECKER_SERVER ||
    options.server ||
    fileEnv.WOODPECKER_SERVER ||
    'localhost:9000',
  WOODPECKER_BACKEND: 'local',
  WOODPECKER_FILTER_LABELS:
    process.env.WOODPECKER_FILTER_LABELS || options.labels || 'backend=local',
  WOODPECKER_AGENT_CONFIG_FILE:
    process.env.WOODPECKER_AGENT_CONFIG_FILE ||
    options.agent_config ||
    fileEnv.WOODPECKER_AGENT_CONFIG_FILE ||
    AGENT_CONFIG_PATH,
};

if (!agentPath) {
  fail('woodpecker-agent is not installed on PATH.');
}

if (!env.WOODPECKER_AGENT_SECRET) {
  fail(
    'WOODPECKER_AGENT_SECRET is required. Generate one with node config/cicd/scripts/woodpecker/generate-woodpecker-agent-secret.mjs.',
  );
}

if (options.dry_run) {
  console.log('[run-woodpecker-local-agent] dry run ok');
  console.log(`agent=${agentPath}`);
  console.log(`envFile=${existsSync(envFile) ? envFile : '<not found; using shell env>'}`);
  console.log(`WOODPECKER_SERVER=${env.WOODPECKER_SERVER}`);
  console.log(`WOODPECKER_BACKEND=${env.WOODPECKER_BACKEND}`);
  console.log(`WOODPECKER_FILTER_LABELS=${env.WOODPECKER_FILTER_LABELS}`);
  console.log(`WOODPECKER_AGENT_CONFIG_FILE=${env.WOODPECKER_AGENT_CONFIG_FILE}`);
  console.log(`PATH=${env.PATH}`);
  process.exit(0);
}

await mkdir(path.dirname(METADATA_PATH), { recursive: true });

if (options.daemon) {
  const existing = await readMetadata();
  if (existing?.pid && isPidRunning(existing.pid)) {
    console.log('[run-woodpecker-local-agent] existing local agent is running');
    console.log(`pid=${existing.pid}`);
    console.log(`log=${existing.logPath}`);
    process.exit(0);
  }

  const logFd = openSync(LOG_PATH, 'a');
  const child = spawn(agentPath, [], {
    cwd: process.cwd(),
    env,
    detached: true,
    stdio: ['ignore', logFd, logFd],
    shell: false,
  });
  child.unref();
  closeSync(logFd);

  await writeFile(
    METADATA_PATH,
    `${JSON.stringify(
      {
        schemaVersion: 'collab-woodpecker-local-agent/v1',
        pid: child.pid,
        agent: agentPath,
        server: env.WOODPECKER_SERVER,
        backend: env.WOODPECKER_BACKEND,
        filterLabels: env.WOODPECKER_FILTER_LABELS,
        logPath: LOG_PATH,
        startedAt: new Date().toISOString(),
      },
      null,
      2,
    )}\n`,
  );

  console.log('[run-woodpecker-local-agent] local agent started');
  console.log(`pid=${child.pid}`);
  console.log(`server=${env.WOODPECKER_SERVER}`);
  console.log(`labels=${env.WOODPECKER_FILTER_LABELS}`);
  console.log(`log=${LOG_PATH}`);
  process.exit(0);
}

const result = spawnSync(agentPath, [], {
  cwd: process.cwd(),
  env,
  stdio: 'inherit',
  shell: false,
});

if (result.error) throw result.error;
process.exit(result.status ?? 0);
