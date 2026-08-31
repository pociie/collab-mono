#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { parseOptions } from '../local-smoke/local-service-common.mjs';

const DEFAULT_WOODPECKER_ENV = 'config/cicd/woodpecker/woodpecker.env';
const DEFAULT_COMPOSE_FILE = 'config/cicd/woodpecker/docker-compose.yml';
const VALIDATE_ENV_SCRIPT = 'config/cicd/scripts/woodpecker/validate-woodpecker-env.mjs';
const ALLOWED_ACTIONS = new Set(['config', 'up', 'down', 'ps', 'logs']);

function fail(message) {
  console.error(`[manage-woodpecker-docker] ${message}`);
  process.exit(1);
}

function commandExists(command) {
  const result = spawnSync('sh', ['-lc', `command -v ${command}`], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0;
}

function redactSecrets(text) {
  return text
    .replace(
      /^(\s*(?:WOODPECKER_(?:GITHUB_CLIENT|GITHUB_SECRET|AGENT_SECRET)|.*(?:SECRET|TOKEN|PASSWORD).*):\s*).+$/gim,
      '$1"<redacted>"',
    )
    .replace(
      /^(\s*(?:WOODPECKER_(?:GITHUB_CLIENT|GITHUB_SECRET|AGENT_SECRET)|.*(?:SECRET|TOKEN|PASSWORD).*)=).+$/gim,
      '$1<redacted>',
    );
}

const options = parseOptions(process.argv.slice(2));
const action = options.action || 'config';
const envFile = options.woodpecker_env || options.env_file || DEFAULT_WOODPECKER_ENV;
const composeFile = options.compose_file || DEFAULT_COMPOSE_FILE;

if (!ALLOWED_ACTIONS.has(action)) {
  fail(`Unsupported action: ${action}. Use one of ${[...ALLOWED_ACTIONS].join(', ')}.`);
}

if (!commandExists('docker')) {
  fail('Docker CLI is required.');
}

if (action === 'up') {
  const envValidation = spawnSync(
    process.execPath,
    [VALIDATE_ENV_SCRIPT, '--woodpecker-env', envFile],
    {
      cwd: process.cwd(),
      env: process.env,
      stdio: 'inherit',
      shell: false,
    },
  );
  if (envValidation.error) throw envValidation.error;
  if (envValidation.status !== 0) {
    process.exit(envValidation.status ?? 1);
  }
}

const args = ['compose', '-f', composeFile];
if (existsSync(envFile)) {
  args.push('--env-file', envFile);
}

if (action === 'up') {
  args.push('up', '-d');
} else if (action === 'down') {
  args.push('down');
} else {
  args.push(action);
}

const result = spawnSync('docker', args, {
  cwd: process.cwd(),
  env: process.env,
  encoding: 'utf8',
  stdio: action === 'config' || action === 'logs' ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  shell: false,
});

if (result.error) throw result.error;

if (action === 'config' || action === 'logs') {
  const stdout = redactSecrets(result.stdout ?? '');
  const stderr = redactSecrets(result.stderr ?? '');
  if (stdout) process.stdout.write(stdout);
  if (stderr) process.stderr.write(stderr);
}

process.exit(result.status ?? 0);
