#!/usr/bin/env node
import { closeSync, openSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import {
  describePortOwner,
  isPortAvailableForService,
  loadTarget,
  parseOptions,
  readMetadata,
  serviceById,
  serviceProcessEnv,
  servicePorts,
  targetProcessEnv,
  writeMetadata,
} from './local-service-common.mjs';

function log(message) {
  console.log(`[start-local-services] ${message}`);
}

async function stopOwnedServices(target) {
  const metadata = await readMetadata(target);
  if (!metadata?.services?.length) return;

  const result = spawnSync(
    process.execPath,
    [
      'config/cicd/scripts/local-smoke/stop-local-services.mjs',
      '--target',
      target.id,
      '--if-owned',
    ],
    {
      cwd: process.cwd(),
      env: process.env,
      stdio: 'inherit',
    },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Failed to stop previously owned services for ${target.id}.`);
  }
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  const target = await loadTarget(options.target || 'macbook-local');
  const profileName = options.profile || 'web-only';
  const profile = target.profiles?.[profileName];
  const smokeCommands = target.profileSmokeCommands?.[profileName] ?? [];

  if (!Array.isArray(profile)) {
    throw new Error(`Unknown profile for target ${target.id}: ${profileName}`);
  }

  if (profile.length === 0) {
    if (smokeCommands.length === 0) {
      throw new Error(`Profile has no services or smoke commands: ${target.id}/${profileName}`);
    }
    log(`profile ${target.id}/${profileName} has no local services; command-only smoke will run`);
    return;
  }

  if (target.conflictPolicy !== 'stop-then-restart') {
    throw new Error(`Unsupported conflictPolicy for local smoke: ${target.conflictPolicy}`);
  }

  await stopOwnedServices(target);

  const services = serviceById(target);
  const selectedServices = profile.map(serviceId => {
    const service = services.get(serviceId);
    if (!service)
      throw new Error(`Profile ${profileName} references unknown service: ${serviceId}`);
    return service;
  });

  for (const service of selectedServices) {
    for (const port of servicePorts(service)) {
      const available = await isPortAvailableForService(port, target.host);
      if (available) continue;
      const owner = describePortOwner(port);
      if (options.force_stop_unmanaged) {
        throw new Error(
          `--force-stop-unmanaged is not implemented. Refusing unmanaged conflict:\n${owner}`,
        );
      }
      throw new Error(
        `Refusing to start ${service.id}; required port ${port} is occupied by an unmanaged process:\n${owner}`,
      );
    }
  }

  await mkdir(target.logsDirPath, { recursive: true });
  const runtimeEnv = await targetProcessEnv(target, process.env, profileName);

  const startedServices = [];
  for (const service of selectedServices) {
    const [command, ...args] = service.command;
    const logPath = path.join(target.logsDirPath, `${service.id}.log`);
    const logFd = openSync(logPath, 'a');
    log(`starting ${service.id}: ${service.command.join(' ')}`);
    const child = spawn(command, args, {
      cwd: target.workspaceRoot,
      env: serviceProcessEnv(runtimeEnv, service),
      detached: true,
      stdio: ['ignore', logFd, logFd],
    });
    child.unref();
    closeSync(logFd);

    startedServices.push({
      id: service.id,
      pid: child.pid,
      command: service.command,
      port: service.port,
      requiredPorts: servicePorts(service),
      healthUrl: service.healthUrl,
      envFile: target.envFile,
      logPath,
      startedAt: new Date().toISOString(),
    });
  }

  await writeMetadata(target, {
    schemaVersion: 'collab-local-smoke-services/v1',
    targetId: target.id,
    profile: profileName,
    startedAt: new Date().toISOString(),
    services: startedServices,
  });

  log(`started ${startedServices.length} service(s) for ${target.id}/${profileName}`);
}

main().catch(error => {
  console.error(`[start-local-services] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
