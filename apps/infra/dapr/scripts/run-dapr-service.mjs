#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { findService, parseArgs, readProfile, REPO_ROOT } from './profile-utils.mjs';

const args = parseArgs(process.argv.slice(2));
const serviceName = String(args.service ?? '');
if (!serviceName) {
  throw new Error('Missing --service <name>.');
}

const profile = await readProfile(String(args.profile ?? 'profiles/local-dev.json'));
const service = findService(profile, serviceName);

if (!existsSync(profile.resourcesPath)) {
  throw new Error(`Dapr resources path does not exist: ${profile.resourcesPath}`);
}

const command = Array.isArray(service.command)
  ? service.command
  : String(service.command).split(' ').filter(Boolean);

if (command.length === 0) {
  throw new Error(`Service "${service.name}" must declare a command.`);
}

const daprArgs = [
  'run',
  '--app-id',
  service.appId,
  '--app-port',
  String(service.appPort),
  '--app-protocol',
  service.appProtocol ?? 'http',
  '--dapr-http-port',
  String(service.daprHttpPort),
  '--dapr-grpc-port',
  String(service.daprGrpcPort),
  '--resources-path',
  profile.resourcesPath,
];

daprArgs.push('--', ...command);

console.log(`[infra] starting ${service.name} with Dapr app-id=${service.appId}`);
console.log(`[infra] dapr ${daprArgs.join(' ')}`);

const child = spawn('dapr', daprArgs, {
  cwd: REPO_ROOT,
  stdio: 'inherit',
  env: {
    ...process.env,
    ...(profile.env ?? {}),
    ...(service.env ?? {}),
    [`${toEnvPrefix(service.name)}_PORT`]: String(service.appPort),
    [`${toEnvPrefix(service.name)}_DAPR_HTTP_PORT`]: String(service.daprHttpPort),
    [`${toEnvPrefix(service.name)}_DAPR_GRPC_PORT`]: String(service.daprGrpcPort),
    DAPR_HTTP_PORT: String(service.daprHttpPort),
    DAPR_GRPC_PORT: String(service.daprGrpcPort),
    DAPR_APP_ID: service.appId,
    ...(profile.envFile ? { COLLAB_ENV_FILE: profile.envFile } : {}),
  },
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});

function toEnvPrefix(serviceName) {
  return serviceName
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
}
