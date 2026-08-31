#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { verificationCommand } from '../core/verification-operation.mjs';
import {
  loadTarget,
  parseOptions,
  servicePorts,
  targetProcessEnv,
} from './local-service-common.mjs';

const CHECK_PREREQUISITES_SCRIPT = 'config/cicd/scripts/local-smoke/check-local-prerequisites.mjs';
const VALIDATE_TARGET_SCRIPT = 'config/deploy/scripts/validate-target.mjs';
const STOP_SERVICES_SCRIPT = 'config/cicd/scripts/local-smoke/stop-local-services.mjs';
const START_SERVICES_SCRIPT = 'config/cicd/scripts/local-smoke/start-local-services.mjs';
const WAIT_HTTP_SCRIPT = 'config/cicd/scripts/core/wait-on-http.mjs';
const WAIT_GRPC_SCRIPT = 'config/cicd/scripts/core/wait-on-grpc.mjs';
const RUN_SMOKE_COMMAND_SCRIPT = 'config/cicd/scripts/local-smoke/run-smoke-command.mjs';

function deployTargetPath(targetId) {
  return `config/deploy/targets/${targetId}.json`;
}

function nowIso() {
  return new Date().toISOString();
}

function stepName(command, args) {
  return [command, ...args].join(' ');
}

function serviceHealthProtocol(service) {
  return service.healthProtocol ?? (service.healthUrl?.startsWith('grpc://') ? 'grpc' : 'http');
}

function serviceHealthAddress(service) {
  if (service.grpcAddress) return service.grpcAddress;
  if (service.healthUrl?.startsWith('grpc://')) return service.healthUrl.slice('grpc://'.length);
  return service.healthUrl;
}

function run(command, args, options = {}) {
  const startedAt = nowIso();
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? process.cwd(),
    env: options.env ?? process.env,
    stdio: 'inherit',
    shell: false,
  });
  const finishedAt = nowIso();
  const step = {
    name: options.name ?? stepName(command, args),
    command: [command, ...args],
    status: result.status ?? (result.error ? 1 : 0),
    startedAt,
    finishedAt,
  };
  options.steps?.push(step);

  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed with status ${result.status ?? 1}`);
  }
  return step;
}

function runVerification(action, options = {}) {
  const [command, ...args] = verificationCommand(action);
  return run(command, args, options);
}

async function writeReport(reportPath, summary) {
  if (!reportPath) return;
  const absoluteReportPath = path.resolve(process.cwd(), reportPath);
  await mkdir(path.dirname(absoluteReportPath), { recursive: true });
  await writeFile(absoluteReportPath, `${JSON.stringify(summary, null, 2)}\n`);
}

const options = parseOptions(process.argv.slice(2));
const targetId = options.target || 'macbook-local';
const profile = options.profile || 'web-only';
const mode = options.mode || 'smoke-transient';
const reportPath = options.report_path;
const target = await loadTarget(targetId);
const runtimeEnv = await targetProcessEnv(target, process.env, profile);
const serviceIds = target.profiles?.[profile] ?? [];
const services = target.services.filter(service => serviceIds.includes(service.id));
const smokeCommands = target.profileSmokeCommands?.[profile] ?? [];
const startedAt = nowIso();
const steps = [];
const cleanupSteps = [];
const summary = {
  schemaVersion: 'collab-main-local-smoke-run/v1',
  ok: false,
  targetId,
  profile,
  mode,
  startedAt,
  finishedAt: null,
  services: services.map(service => ({
    id: service.id,
    port: service.port,
    requiredPorts: servicePorts(service),
    healthUrl: service.healthUrl,
    expectedStatus: service.expectedStatus ?? 200,
    healthProtocol: serviceHealthProtocol(service),
    grpcAddress: service.grpcAddress,
    logPath: `${target.logsDir}/${service.id}.log`,
  })),
  smokeCommands,
  logsDir: target.logsDir,
  pidFile: target.pidFile,
  steps,
  cleanupSteps,
  serviceState: 'not-started',
  error: null,
};

if (!['smoke-transient', 'deploy-local'].includes(mode)) {
  console.error(`[run-main-local-smoke] unknown mode: ${mode}`);
  process.exit(1);
}

if (services.length === 0 && smokeCommands.length === 0) {
  console.error(
    `[run-main-local-smoke] profile has no services or smoke commands: ${targetId}/${profile}`,
  );
  process.exit(1);
}

let exitCode = 0;

try {
  run(
    'node',
    [
      CHECK_PREREQUISITES_SCRIPT,
      '--profile',
      profile === 'dapr-chat' ? 'dapr-chat' : 'local-smoke',
      '--target',
      targetId,
    ],
    { env: runtimeEnv, name: 'check-local-prerequisites', steps },
  );
  run('node', [VALIDATE_TARGET_SCRIPT, deployTargetPath(targetId)], {
    env: runtimeEnv,
    name: 'validate-target',
    steps,
  });
  runVerification('build', {
    env: runtimeEnv,
    name: 'build',
    steps,
  });
  run('node', [STOP_SERVICES_SCRIPT, '--target', targetId, '--if-owned'], {
    env: runtimeEnv,
    name: 'stop-previous-owned-services',
    steps,
  });

  if (services.length > 0) {
    run('node', [START_SERVICES_SCRIPT, '--target', targetId, '--profile', profile], {
      env: runtimeEnv,
      name: 'start-local-services',
      steps,
    });
    summary.serviceState = 'started';

    for (const service of services) {
      const protocol = serviceHealthProtocol(service);
      if (protocol === 'grpc') {
        run(
          'node',
          [
            WAIT_GRPC_SCRIPT,
            '--name',
            service.id,
            '--address',
            serviceHealthAddress(service),
            '--timeout-ms',
            String(options.timeout_ms ?? 60000),
          ],
          { env: runtimeEnv, name: `wait-on-grpc:${service.id}`, steps },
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
          { env: runtimeEnv, name: `wait-on-http:${service.id}`, steps },
        );
      }
    }
  }

  for (const smokeCommand of smokeCommands) {
    run('node', [RUN_SMOKE_COMMAND_SCRIPT, '--', ...smokeCommand], {
      env: runtimeEnv,
      name: `smoke:${smokeCommand.join(' ')}`,
      steps,
    });
  }
  summary.ok = true;
  if (mode === 'deploy-local' && services.length > 0) {
    summary.serviceState = 'running';
  }
} catch (error) {
  exitCode = 1;
  summary.error = error instanceof Error ? error.message : String(error);
  console.error(`[run-main-local-smoke] ${error instanceof Error ? error.message : String(error)}`);
} finally {
  if (mode === 'deploy-local' && summary.ok) {
    cleanupSteps.push({
      name: 'keep-local-services-running',
      command: [],
      status: 0,
      finishedAt: nowIso(),
    });
  } else {
    const stopResult = spawnSync('node', [STOP_SERVICES_SCRIPT, '--target', targetId], {
      cwd: process.cwd(),
      env: runtimeEnv,
      stdio: 'inherit',
      shell: false,
    });
    cleanupSteps.push({
      name: 'cleanup-stop-local-services',
      command: ['node', STOP_SERVICES_SCRIPT, '--target', targetId],
      status: stopResult.status ?? (stopResult.error ? 1 : 0),
      finishedAt: nowIso(),
    });
    if (stopResult.error || stopResult.status !== 0) {
      exitCode = 1;
      summary.ok = false;
      summary.error = summary.error ?? 'cleanup failed';
      console.error('[run-main-local-smoke] cleanup failed');
    }
    if (summary.serviceState === 'started') {
      summary.serviceState = 'stopped';
    }
  }
  summary.finishedAt = nowIso();
  await writeReport(reportPath, summary);
  if (reportPath) {
    console.log(`[run-main-local-smoke] report=${reportPath}`);
  }
}

process.exit(exitCode);
