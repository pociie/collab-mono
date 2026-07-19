#!/usr/bin/env node
import {
  isManagedTempProcess,
  killPid,
  loadTarget,
  parseOptions,
  portOwners,
  serviceById,
  servicePorts,
  sleep,
} from './local-service-common.mjs';

function log(message) {
  console.log(`[cleanup-local-smoke-port-conflicts] ${message}`);
}

function uniqueByPid(owners) {
  const seen = new Set();
  return owners.filter(owner => {
    if (seen.has(owner.pid)) return false;
    seen.add(owner.pid);
    return true;
  });
}

const options = parseOptions(process.argv.slice(2));
const target = await loadTarget(options.target || 'macbook-local');
const profileName = options.profile || 'web-only';
const apply = Boolean(options.apply);
const profile = target.profiles?.[profileName];

if (!Array.isArray(profile)) {
  throw new Error(`Unknown profile for target ${target.id}: ${profileName}`);
}

const services = serviceById(target);
const selectedServices = profile.map(serviceId => {
  const service = services.get(serviceId);
  if (!service) throw new Error(`Profile ${profileName} references unknown service: ${serviceId}`);
  return service;
});

const cleanupCandidates = [];
const blockers = [];

for (const service of selectedServices) {
  for (const port of servicePorts(service)) {
    const owners = uniqueByPid(portOwners(port));
    if (owners.length === 0) continue;

    for (const owner of owners) {
      const candidate = {
        serviceId: service.id,
        port,
        pid: owner.pid,
        command: owner.command,
        cwd: owner.cwd,
      };

      if (isManagedTempProcess(target, owner)) {
        cleanupCandidates.push(candidate);
      } else {
        blockers.push(candidate);
      }
    }
  }
}

if (cleanupCandidates.length === 0 && blockers.length === 0) {
  log(`no port conflicts found for ${target.id}/${profileName}`);
  process.exit(0);
}

for (const candidate of cleanupCandidates) {
  log(
    `${apply ? 'stopping' : 'dry-run'} managed temp process: service=${candidate.serviceId} port=${candidate.port} pid=${candidate.pid}`,
  );
  log(`cwd=${candidate.cwd}`);
  log(`command=${candidate.command}`);
  if (apply) killPid(candidate.pid, 'SIGTERM');
}

if (apply && cleanupCandidates.length > 0) {
  await sleep(Number(options.term_timeout_ms ?? 2500));
  for (const candidate of cleanupCandidates) {
    const remainingOwners = portOwners(candidate.port).filter(owner => owner.pid === candidate.pid);
    if (remainingOwners.length === 0) continue;
    log(
      `SIGKILL managed temp process: service=${candidate.serviceId} port=${candidate.port} pid=${candidate.pid}`,
    );
    killPid(candidate.pid, 'SIGKILL');
  }
}

for (const blocker of blockers) {
  log(
    `external blocker remains: service=${blocker.serviceId} port=${blocker.port} pid=${blocker.pid}`,
  );
  log(`cwd=${blocker.cwd}`);
  log(`command=${blocker.command}`);
}

if (blockers.length > 0) {
  process.exitCode = 1;
}
