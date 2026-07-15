#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { loadTarget, parseOptions } from './local-service-common.mjs';

function checkCommand(command) {
  const result = spawnSync('sh', ['-lc', `command -v ${command}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0 ? result.stdout.trim() : null;
}

function run(command, args) {
  return spawnSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function fail(messages) {
  for (const message of messages) {
    console.error(`[check-local-prerequisites] ${message}`);
  }
  process.exit(1);
}

const options = parseOptions(process.argv.slice(2));
const profile = options.profile || 'local-smoke';
const targetId = options.target || 'macbook-local';
const failures = [];

const nodeMajor = Number(process.versions.node.split('.')[0]);
if (nodeMajor !== 22) {
  failures.push(`Node 22 is required; current Node is ${process.versions.node}.`);
}

for (const command of ['node', 'npm', 'lsof']) {
  if (!checkCommand(command)) {
    failures.push(`Required command not found on PATH: ${command}`);
  }
}

if (checkCommand('npm')) {
  const npmVersion = run('npm', ['--version']).stdout.trim();
  const npmMajor = Number(npmVersion.split('.')[0]);
  if (npmMajor !== 10) {
    failures.push(`npm 10 is required; current npm is ${npmVersion || '<unknown>'}.`);
  }
}

if (profile === 'woodpecker-docker') {
  if (!checkCommand('docker')) {
    failures.push('Docker CLI is required for the Woodpecker Docker backend.');
  } else {
    const dockerInfo = run('docker', ['info']);
    if (dockerInfo.status !== 0) {
      failures.push(
        'Docker daemon is not reachable. Start Docker Desktop or another Docker daemon.',
      );
    }
  }
}

if (profile === 'dapr-chat' && !checkCommand('dapr')) {
  failures.push('Dapr CLI is required for dapr-chat smoke.');
}

if (profile === 'dapr-chat') {
  const makeCheck = run('make', ['-n', 'build-dapr-local']);
  if (makeCheck.status !== 0) {
    failures.push('Make target build-dapr-local is required for dapr-chat smoke.');
  }
}

const nvmrcPath = path.resolve(process.cwd(), '.nvmrc');
if (!existsSync(nvmrcPath)) {
  failures.push('.nvmrc is missing; local agents need the same Node major as CI.');
}

try {
  await loadTarget(targetId);
} catch (error) {
  failures.push(error instanceof Error ? error.message : String(error));
}

if (failures.length > 0) {
  fail(failures);
}

console.log(`[check-local-prerequisites] ok: ${profile}/${targetId}`);
