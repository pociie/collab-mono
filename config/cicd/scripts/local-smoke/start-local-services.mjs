#!/usr/bin/env node
import { closeSync, openSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import {
  describePortOwner,
  expandServiceSelection,
  isPidRunning,
  isPortAvailableForService,
  loadTarget,
  parseOptions,
  parseServiceSelection,
  processStartedAt,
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

async function stopOwnedServices(target, serviceIds) {
  const metadata = await readMetadata(target);
  if (!metadata?.services?.length) return;

  const result = spawnSync(
    process.execPath,
    [
      'config/cicd/scripts/local-smoke/stop-local-services.mjs',
      '--target',
      target.id,
      '--if-owned',
      ...(serviceIds.length > 0 ? ['--service', serviceIds.join(',')] : []),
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
  const requestedServiceIds = parseServiceSelection(options.service);

  if (requestedServiceIds.length === 0 && !Array.isArray(profile)) {
    throw new Error(`Unknown profile for target ${target.id}: ${profileName}`);
  }

  if (requestedServiceIds.length === 0 && profile.length === 0) {
    if (smokeCommands.length === 0) {
      throw new Error(`Profile has no services or smoke commands: ${target.id}/${profileName}`);
    }
    log(`profile ${target.id}/${profileName} has no local services; command-only smoke will run`);
    return;
  }

  if (target.conflictPolicy !== 'stop-then-restart') {
    throw new Error(`Unsupported conflictPolicy for local smoke: ${target.conflictPolicy}`);
  }

  const services = serviceById(target);
  for (const serviceId of requestedServiceIds) {
    if (!services.has(serviceId)) {
      throw new Error(`Unknown service for target ${target.id}: ${serviceId}`);
    }
  }
  const selectedServiceIds =
    requestedServiceIds.length > 0 ? expandServiceSelection(target, requestedServiceIds) : profile;
  const selectedServices = selectedServiceIds.map(serviceId => {
    const service = services.get(serviceId);
    if (!service) throw new Error(`Unknown service for target ${target.id}: ${serviceId}`);
    return service;
  });

  await stopOwnedServices(target, selectedServiceIds);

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
  const runtimeEnv = await targetProcessEnv(
    target,
    process.env,
    requestedServiceIds.length > 0 ? undefined : profileName,
    selectedServiceIds,
  );
  const existingMetadata = await readMetadata(target);

  const startedServices = [];
  for (const service of selectedServices) {
    const [command, ...args] = service.command;
    const logPath = path.join(target.logsDirPath, `${service.id}.log`);
    const logFd = openSync(logPath, 'a');
    log(`starting ${service.id}: ${service.command.join(' ')}`);
    const child = spawn(command, args, {
      cwd: target.workspaceRoot,
      env: serviceProcessEnv(runtimeEnv, service, target),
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
      processStartedAt: processStartedAt(child.pid),
    });
  }

  const retainedServices = (existingMetadata?.services ?? []).filter(service =>
    isPidRunning(service.pid),
  );
  await writeMetadata(target, {
    schemaVersion: 'collab-local-smoke-services/v1',
    targetId: target.id,
    profile: requestedServiceIds.length > 0 ? 'incremental' : profileName,
    startedAt: new Date().toISOString(),
    services: [...retainedServices, ...startedServices],
  });

  log(
    `started ${startedServices.length} service(s) for ${target.id}/${requestedServiceIds.length > 0 ? 'incremental' : profileName}`,
  );
}

main().catch(error => {
  console.error(`[start-local-services] ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
