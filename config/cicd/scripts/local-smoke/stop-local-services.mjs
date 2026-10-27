#!/usr/bin/env node
import {
  isOwnedServiceProcess,
  isPidRunning,
  killPid,
  loadTarget,
  parseOptions,
  parseServiceSelection,
  readMetadata,
  removeMetadata,
  sleep,
  writeMetadata,
} from './local-service-common.mjs';

function log(message) {
  console.log(`[stop-local-services] ${message}`);
}

const options = parseOptions(process.argv.slice(2));
const target = await loadTarget(options.target || 'macbook-local');
const metadata = await readMetadata(target);
const requestedServiceIds = parseServiceSelection(options.service);

if (!metadata?.services?.length) {
  log(`no owned services found for ${target.id}`);
  process.exit(0);
}

const selectedServices =
  requestedServiceIds.length > 0
    ? metadata.services.filter(service => requestedServiceIds.includes(service.id))
    : metadata.services;
const selectedIds = new Set(selectedServices.map(service => service.id));
const runningServices = selectedServices.filter(service => isPidRunning(service.pid));

for (const service of runningServices) {
  if (isOwnedServiceProcess(target, service)) continue;
  throw new Error(
    `Refusing to stop ${service.id}; pid=${service.pid} no longer matches the recorded workspace and command.`,
  );
}

for (const service of runningServices) {
  log(`SIGTERM ${service.id} pid=${service.pid}`);
  killPid(service.pid, 'SIGTERM');
}

await sleep(Number(options.term_timeout_ms ?? 2500));

for (const service of runningServices) {
  if (isPidRunning(service.pid)) {
    log(`SIGKILL ${service.id} pid=${service.pid}`);
    killPid(service.pid, 'SIGKILL');
  }
}

const remainingServices = metadata.services.filter(service => !selectedIds.has(service.id));
if (remainingServices.length > 0) {
  await writeMetadata(target, { ...metadata, services: remainingServices });
} else {
  await removeMetadata(target);
}

for (const service of selectedServices) {
  if (service.logPath) log(`log: ${service.id} ${service.logPath}`);
}

log(
  `stopped ${selectedServices.length} owned service(s) for ${target.id}; ${remainingServices.length} remain`,
);
