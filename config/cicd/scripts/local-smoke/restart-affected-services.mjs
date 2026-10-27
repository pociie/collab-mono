#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { resolveAffectedServices } from './affected-services.mjs';
import {
  loadTarget,
  parseOptions,
  serviceById,
  servicePorts,
  targetProcessEnv,
} from './local-service-common.mjs';

const START_SERVICES_SCRIPT = 'config/cicd/scripts/local-smoke/start-local-services.mjs';
const STOP_SERVICES_SCRIPT = 'config/cicd/scripts/local-smoke/stop-local-services.mjs';
const WAIT_HTTP_SCRIPT = 'config/cicd/scripts/core/wait-on-http.mjs';
const WAIT_GRPC_SCRIPT = 'config/cicd/scripts/core/wait-on-grpc.mjs';

function log(message) {
  console.log(`[restart-affected-services] ${message}`);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env: options.env ?? process.env,
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    encoding: options.capture ? 'utf8' : undefined,
    shell: false,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = options.capture ? `: ${(result.stderr || result.stdout).trim()}` : '';
    throw new Error(`${command} ${args.join(' ')} failed with status ${result.status}${detail}`);
  }
  return options.capture ? result.stdout : '';
}

function collectChangedFiles(options) {
  const explicitPaths = commaSeparated(options.paths);
  if (explicitPaths.length > 0) return explicitPaths;

  if (typeof options.paths_file === 'string') {
    const pathsFile = path.resolve(process.cwd(), options.paths_file);
    if (!existsSync(pathsFile)) throw new Error(`Paths file not found: ${options.paths_file}`);
    return readFileSync(pathsFile, 'utf8')
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);
  }

  const base = options.base || 'HEAD';
  const range = options.head ? `${base}...${options.head}` : base;
  const output = run('git', ['diff', '--name-only', '--diff-filter=ACMRTUXB', range, '--'], {
    capture: true,
  });
  const changedFiles = output
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  if (options.include_untracked) {
    const untracked = run('git', ['ls-files', '--others', '--exclude-standard'], {
      capture: true,
    });
    changedFiles.push(
      ...untracked
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean),
    );
  }
  return changedFiles;
}

function commaSeparated(value) {
  if (typeof value !== 'string') return [];
  return [
    ...new Set(
      value
        .split(',')
        .map(item => item.trim())
        .filter(Boolean),
    ),
  ];
}

function healthProtocol(service) {
  return service.healthProtocol ?? (service.healthUrl?.startsWith('grpc://') ? 'grpc' : 'http');
}

function healthAddress(service) {
  if (service.grpcAddress) return service.grpcAddress;
  return service.healthUrl?.replace(/^grpc:\/\//, '');
}

function validateSelectedPorts(services) {
  const seen = new Map();
  for (const service of services) {
    for (const port of servicePorts(service)) {
      const owner = seen.get(port);
      if (owner && owner !== service.id) {
        throw new Error(`Selected services share port ${port}: ${owner}, ${service.id}`);
      }
      seen.set(port, service.id);
    }
  }
}

const options = parseOptions(process.argv.slice(2));
const target = await loadTarget(options.target || 'macbook-local');
const changedFiles = collectChangedFiles(options);
const plan = resolveAffectedServices({ changedFiles, target });
const serviceMap = serviceById(target);
const selectedServices = plan.serviceIds.map(serviceId => {
  const service = serviceMap.get(serviceId);
  if (!service) throw new Error(`Affected service is not declared by ${target.id}: ${serviceId}`);
  return service;
});

console.log(
  JSON.stringify(
    {
      targetId: target.id,
      mode: plan.mode,
      changedFiles: plan.changedFiles,
      changedPackages: plan.changedPackages,
      serviceIds: plan.serviceIds,
      reasons: plan.reasons,
      apply: Boolean(options.apply),
    },
    null,
    2,
  ),
);

if (!options.apply || plan.mode === 'none') {
  if (!options.apply) log('dry-run complete; pass --apply to execute the plan');
  else log('no runtime service restart is required');
  process.exit(0);
}

validateSelectedPorts(selectedServices);
const selectedPackages = [
  ...new Set(selectedServices.map(service => service.package).filter(Boolean)),
];
const runtimeEnv = await targetProcessEnv(target, process.env, undefined, plan.serviceIds);

if (!options.skip_build && selectedPackages.length > 0) {
  log(`building ${selectedPackages.join(', ')}`);
  run(
    'npx',
    [
      'turbo',
      'run',
      'build',
      '--concurrency=8',
      ...selectedPackages.map(name => `--filter=${name}`),
    ],
    { env: runtimeEnv },
  );
}

const serviceArgument = plan.serviceIds.join(',');
run('node', [START_SERVICES_SCRIPT, '--target', target.id, '--service', serviceArgument], {
  env: runtimeEnv,
});

try {
  for (const service of selectedServices) {
    if (healthProtocol(service) === 'grpc') {
      run(
        'node',
        [
          WAIT_GRPC_SCRIPT,
          '--name',
          service.id,
          '--address',
          healthAddress(service),
          '--timeout-ms',
          String(options.timeout_ms ?? 60000),
        ],
        { env: runtimeEnv },
      );
    } else {
      run(
        'node',
        [
          WAIT_HTTP_SCRIPT,
          '--name',
          service.id,
          '--url',
          service.healthUrl,
          '--expect-status',
          String(service.expectedStatus ?? 200),
          '--timeout-ms',
          String(options.timeout_ms ?? 60000),
        ],
        { env: runtimeEnv },
      );
    }
  }
} catch (error) {
  run('node', [STOP_SERVICES_SCRIPT, '--target', target.id, '--service', serviceArgument], {
    env: runtimeEnv,
  });
  throw error;
}

log(`restarted and verified ${plan.serviceIds.join(', ')}`);
