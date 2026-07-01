#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process';

const profile = process.env.DAPR_PROFILE ?? 'profiles/local-dev.json';
const startupTimeoutMs = Number(process.env.DAPR_SMOKE_STARTUP_TIMEOUT_MS ?? 90000);
const pollIntervalMs = Number(process.env.DAPR_SMOKE_POLL_INTERVAL_MS ?? 3000);
let healthy = false;

checkDaprCli();
run('make', ['build-dapr-local']);

const profileProcess = spawn('npm', ['--workspace', '@collab/app-infra', 'run', 'dev:local'], {
  cwd: process.cwd(),
  env: process.env,
  stdio: 'inherit',
});

let stopped = false;
const stop = code => {
  if (stopped) return;
  stopped = true;
  if (!profileProcess.killed) {
    profileProcess.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 250).unref();
};

profileProcess.on('exit', code => {
  if (stopped) return;
  console.error(`[ci:dapr-smoke] local Dapr profile exited early with code ${code}`);
  stop(code ?? 1);
});

process.on('SIGINT', () => stop(130));
process.on('SIGTERM', () => stop(143));

const deadline = Date.now() + startupTimeoutMs;
while (Date.now() < deadline) {
  const result = spawnSync(
    'npm',
    [
      '--workspace',
      '@collab/app-infra',
      'run',
      'health:dapr',
      '--',
      '--profile',
      profile,
      '--timeoutMs',
      '5000',
    ],
    {
      cwd: process.cwd(),
      env: process.env,
      stdio: 'inherit',
      shell: false,
    },
  );

  if (result.status === 0) {
    console.log('[ci:dapr-smoke] Dapr local profile is healthy.');
    healthy = true;
    stop(0);
    break;
  }

  await sleep(pollIntervalMs);
}

if (!healthy) {
  console.error('[ci:dapr-smoke] Timed out waiting for Dapr local profile health.');
  stop(1);
}

function checkDaprCli() {
  const result = spawnSync('dapr', ['--version'], {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'inherit',
    shell: false,
  });

  if (result.status !== 0) {
    console.error('[ci:dapr-smoke] Dapr CLI is required.');
    process.exit(result.status ?? 1);
  }
}

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'inherit',
    shell: false,
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
