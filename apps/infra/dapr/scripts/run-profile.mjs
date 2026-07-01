#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { parseArgs, readProfile, REPO_ROOT } from './profile-utils.mjs';

const args = parseArgs(process.argv.slice(2));
const profilePath = String(args.profile ?? 'profiles/local-dev.json');
const profile = await readProfile(profilePath);
const requested = args.services
  ? String(args.services)
      .split(',')
      .map(name => name.trim())
      .filter(Boolean)
  : profile.services.map(service => service.name);
const children = new Map();

function startService(serviceName) {
  const child = spawn(
    process.execPath,
    [
      'apps/infra/dapr/scripts/run-dapr-service.mjs',
      '--profile',
      profilePath,
      '--service',
      serviceName,
    ],
    {
      cwd: REPO_ROOT,
      stdio: 'inherit',
      env: process.env,
    },
  );
  children.set(serviceName, child);
  child.on('exit', (code, signal) => {
    children.delete(serviceName);
    if (shuttingDown) return;
    console.error(`[infra] ${serviceName} exited with ${signal ?? code}`);
    shutdown(code ?? 1);
  });
}

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children.values()) {
    child.kill('SIGTERM');
  }
  setTimeout(() => process.exit(exitCode), 250).unref();
}

process.on('SIGINT', () => shutdown(130));
process.on('SIGTERM', () => shutdown(143));

for (const serviceName of requested) {
  startService(serviceName);
}

console.log(`[infra] running profile ${profilePath}: ${requested.join(', ')}`);
