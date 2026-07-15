#!/usr/bin/env node
import {
  isPidRunning,
  killPid,
  loadTarget,
  parseOptions,
  readMetadata,
  removeMetadata,
  sleep,
} from './local-service-common.mjs';

function log(message) {
  console.log(`[stop-local-services] ${message}`);
}

const options = parseOptions(process.argv.slice(2));
const target = await loadTarget(options.target || 'macbook-local');
const metadata = await readMetadata(target);

if (!metadata?.services?.length) {
  log(`no owned services found for ${target.id}`);
  process.exit(0);
}

const runningServices = metadata.services.filter(service => isPidRunning(service.pid));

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

await removeMetadata(target);

for (const service of metadata.services) {
  if (service.logPath) log(`log: ${service.id} ${service.logPath}`);
}

log(`stopped owned services for ${target.id}`);
