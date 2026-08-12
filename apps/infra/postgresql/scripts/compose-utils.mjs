import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptsDirectory = dirname(fileURLToPath(import.meta.url));

export const postgresqlDirectory = resolve(scriptsDirectory, '..');
export const composeFile = resolve(postgresqlDirectory, 'docker-compose.yml');

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: postgresqlDirectory,
    env: process.env,
    encoding: 'utf8',
    stdio: options.capture ? 'pipe' : 'inherit',
  });

  if (result.error) {
    if (result.error.code === 'ENOENT') {
      throw new Error(`Required command is not installed or not on PATH: ${command}`);
    }

    throw result.error;
  }

  if (result.status !== 0) {
    if (options.capture && result.stderr) {
      process.stderr.write(result.stderr);
    }

    throw new Error(`${command} exited with status ${result.status ?? 'unknown'}`);
  }

  return options.capture ? result.stdout.trim() : '';
}

export function runCompose(args, options) {
  return run(
    'docker',
    ['compose', '--project-directory', postgresqlDirectory, '--file', composeFile, ...args],
    options,
  );
}

export function runDocker(args, options) {
  return run('docker', args, options);
}

export function positiveIntegerFromEnvironment(name, fallback, maximum) {
  const rawValue = process.env[name] ?? String(fallback);

  if (!/^\d+$/.test(rawValue)) {
    throw new Error(`${name} must be a positive integer`);
  }

  const value = Number(rawValue);

  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw new Error(`${name} must be between 1 and ${maximum}`);
  }

  return String(value);
}
