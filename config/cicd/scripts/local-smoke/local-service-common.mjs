import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';

const HOMEBREW_NODE22_BIN = '/opt/homebrew/opt/node@22/bin';

export function pathWithNode22(basePath) {
  if (!existsSync(`${HOMEBREW_NODE22_BIN}/node`)) return basePath;
  const parts = (basePath || '').split(':').filter(Boolean);
  if (parts.includes(HOMEBREW_NODE22_BIN)) return basePath;
  return [HOMEBREW_NODE22_BIN, ...parts].join(':');
}

export function parseOptions(argv) {
  const options = { positional: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('--')) {
      options.positional.push(arg);
      continue;
    }

    const [rawKey, rawValue] = arg.slice(2).split('=', 2);
    const key = rawKey.replaceAll('-', '_');
    if (rawValue !== undefined) {
      options[key] = rawValue;
      continue;
    }

    const next = argv[index + 1];
    if (next && !next.startsWith('--')) {
      options[key] = next;
      index += 1;
    } else {
      options[key] = true;
    }
  }
  return options;
}

export function repoPath(...segments) {
  return path.resolve(process.cwd(), ...segments);
}

export async function loadTarget(targetId = 'macbook-local') {
  const targetPath = repoPath('config', 'deploy', 'targets', `${targetId}.json`);
  if (!existsSync(targetPath)) {
    throw new Error(`Deployment target not found: ${targetPath}`);
  }
  const target = JSON.parse(await readFile(targetPath, 'utf8'));
  const workspaceRoot = path.resolve(process.cwd(), target.workspaceRoot ?? '.');
  return {
    ...target,
    targetPath,
    workspaceRoot,
    logsDirPath: path.resolve(workspaceRoot, target.logsDir),
    pidFilePath: path.resolve(workspaceRoot, target.pidFile),
  };
}

export async function readEnvFile(envFilePath) {
  if (!envFilePath) return {};
  const absoluteEnvFilePath = path.resolve(process.cwd(), envFilePath);
  if (!existsSync(absoluteEnvFilePath)) {
    throw new Error(`Environment file not found: ${envFilePath}`);
  }

  const content = await readFile(absoluteEnvFilePath, 'utf8');
  const env = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex < 0) continue;
    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1);
    if (key) env[key] = value;
  }
  return env;
}

export async function targetProcessEnv(
  target,
  baseEnv = process.env,
  profileName = undefined,
  serviceIdsOverride = undefined,
) {
  const targetEnv = await readEnvFile(target.envFile);
  const profileEnv = await readEnvFile(
    profileName ? target.profileEnvFiles?.[profileName] : undefined,
  );
  const serviceIds =
    serviceIdsOverride ?? (profileName ? (target.profiles?.[profileName] ?? []) : []);
  const env = withLocalSmokeReportingAuthority(
    withLocalSmokeInternalServiceIdentity(
      withLocalSmokeServiceIdentities(
        {
          ...targetEnv,
          ...profileEnv,
          ...baseEnv,
          CI: baseEnv.CI ?? '1',
        },
        serviceIds,
      ),
      serviceIds,
    ),
    serviceIds,
  );
  return {
    ...env,
    COLLAB_ROOT: env.COLLAB_ROOT ?? target.workspaceRoot,
    PATH: pathWithNode22(env.PATH),
  };
}

export function withLocalSmokeInternalServiceIdentity(
  env,
  serviceIds,
  tokenFactory = () => randomBytes(32).toString('base64url'),
) {
  if (!serviceIds.includes('team') || !serviceIds.includes('workspace')) return env;
  if (
    typeof env.COLLAB_INTERNAL_SERVICE_TOKEN === 'string' &&
    env.COLLAB_INTERNAL_SERVICE_TOKEN.length > 0
  ) {
    return env;
  }
  return { ...env, COLLAB_INTERNAL_SERVICE_TOKEN: tokenFactory() };
}

export function withLocalSmokeServiceIdentities(
  env,
  serviceIds,
  tokenFactory = () => randomBytes(32).toString('base64url'),
) {
  if (!serviceIds.includes('chat')) return env;

  const keys = [
    'COLLAB_CHAT_SERVICE_IDENTITIES_JSON',
    'COLLAB_ADMIN_SERVICE_IDENTITIES_JSON',
    'COLLAB_BOARD_SERVICE_IDENTITIES_JSON',
  ];
  const configured = keys.filter(key => typeof env[key] === 'string' && env[key].length > 0);
  if (configured.length === keys.length) return env;
  if (configured.length > 0) {
    throw new Error('Local smoke service identities must be configured together.');
  }

  const admin = {
    serviceId: 'local-smoke-chat-admin',
    audience: 'admin',
    token: tokenFactory(),
    capabilities: ['team:read'],
  };
  const board = {
    serviceId: 'local-smoke-chat-board',
    audience: 'board',
    token: tokenFactory(),
    capabilities: ['workspace:read'],
  };
  return {
    ...env,
    COLLAB_CHAT_SERVICE_IDENTITIES_JSON: JSON.stringify([admin, board]),
    COLLAB_ADMIN_SERVICE_IDENTITIES_JSON: JSON.stringify([admin]),
    COLLAB_BOARD_SERVICE_IDENTITIES_JSON: JSON.stringify([board]),
  };
}

export function withLocalSmokeReportingAuthority(
  env,
  serviceIds,
  tokenFactory = () => randomBytes(32).toString('base64url'),
) {
  if (!serviceIds.includes('report')) return env;
  if (
    typeof env.COLLAB_REPORTING_SERVICE_IDENTITIES_JSON === 'string' &&
    env.COLLAB_REPORTING_SERVICE_IDENTITIES_JSON.length > 0
  ) {
    return env;
  }

  return {
    ...env,
    COLLAB_REPORTING_SERVICE_IDENTITIES_JSON: JSON.stringify([
      {
        serviceId: 'local-smoke-report-reader',
        token: tokenFactory(),
        capabilities: ['report:read'],
      },
    ]),
  };
}

export async function readMetadata(target) {
  if (!existsSync(target.pidFilePath)) return null;
  return JSON.parse(await readFile(target.pidFilePath, 'utf8'));
}

export async function writeMetadata(target, metadata) {
  await mkdir(path.dirname(target.pidFilePath), { recursive: true });
  await writeFile(target.pidFilePath, `${JSON.stringify(metadata, null, 2)}\n`);
}

export async function removeMetadata(target) {
  await rm(target.pidFilePath, { force: true });
}

export function isPidRunning(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function processStartedAt(pid) {
  const result = spawnSync('ps', ['-p', String(pid), '-o', 'lstart='], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return result.status === 0 ? result.stdout.trim() : '';
}

export function isOwnedServiceProcess(target, service) {
  if (!isPidRunning(service?.pid)) return false;
  const cwdResult = spawnSync('lsof', ['-a', '-p', String(service.pid), '-d', 'cwd', '-Fn'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const cwd =
    cwdResult.status === 0
      ? cwdResult.stdout
          .split('\n')
          .find(line => line.startsWith('n'))
          ?.slice(1)
      : undefined;
  if (!cwd || path.resolve(cwd) !== path.resolve(target.workspaceRoot)) return false;

  const commandResult = spawnSync('ps', ['-p', String(service.pid), '-o', 'command='], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (commandResult.status !== 0) return false;
  const expectedExecutable = Array.isArray(service.command)
    ? path.basename(service.command[0] ?? '')
    : '';
  const actualExecutable = path.basename(commandResult.stdout.trim().split(/\s+/, 1)[0] ?? '');
  if (expectedExecutable.length === 0 || actualExecutable !== expectedExecutable) return false;

  const currentStartedAt = processStartedAt(service.pid);
  return (
    currentStartedAt.length > 0 &&
    (!service.processStartedAt || service.processStartedAt === currentStartedAt)
  );
}

export function killPid(pid, signal = 'SIGTERM') {
  try {
    process.kill(-pid, signal);
    return true;
  } catch {
    try {
      process.kill(pid, signal);
      return true;
    } catch {
      return false;
    }
  }
}

export function sleep(ms) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}

export function isPortAvailable(port, host = undefined) {
  return new Promise(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    if (host === undefined || host === null || host === '') {
      server.listen(port);
      return;
    }
    server.listen(port, host);
  });
}

export async function isPortAvailableForService(port, host = '127.0.0.1') {
  if (portOwners(port).length > 0) return false;
  if (!(await isPortAvailable(port, host))) return false;
  if (host !== undefined && host !== null && host !== '') {
    return isPortAvailable(port);
  }
  return true;
}

export function servicePorts(service) {
  const ports = Array.isArray(service.requiredPorts) ? service.requiredPorts : [service.port];
  return [...new Set(ports)];
}

export function serviceProcessEnv(runtimeEnv, service, target = undefined) {
  let env = runtimeEnv;
  if (typeof service.portEnv === 'string' && service.portEnv.length > 0) {
    env = {
      ...env,
      [service.portEnv]: String(service.port),
    };
  }

  if (service.id !== 'web') return env;

  return {
    ...env,
    COLLAB_CHAT_HTTP_ORIGIN: targetHttpServiceOrigin(target, 'chat'),
    COLLAB_REPORT_HTTP_ORIGIN: targetHttpServiceOrigin(target, 'report'),
    COLLAB_REPORT_RSC_ORIGIN: targetHttpServiceOrigin(target, 'report-rsc'),
  };
}

function targetHttpServiceOrigin(target, serviceId) {
  const targetService = target?.services?.find(candidate => candidate.id === serviceId);
  if (!targetService || typeof targetService.url !== 'string') {
    throw new Error(
      `Deployment target must define a ${serviceId} service URL before starting web.`,
    );
  }

  let serviceUrl;
  try {
    serviceUrl = new URL(targetService.url);
  } catch {
    throw new Error(`Deployment target ${serviceId} service URL is invalid: ${targetService.url}`);
  }
  if (serviceUrl.protocol !== 'http:' && serviceUrl.protocol !== 'https:') {
    throw new Error(
      `Deployment target ${serviceId} service URL must use HTTP(S): ${targetService.url}`,
    );
  }
  return serviceUrl.origin;
}

export function portOwners(port) {
  const result = spawnSync('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (result.error || result.status !== 0 || !result.stdout.trim()) {
    return [];
  }

  const ownerLines = result.stdout.trim().split('\n');
  return ownerLines
    .slice(1)
    .map(line => {
      const fields = line.trim().split(/\s+/);
      const pid = Number(fields[1]);
      if (!Number.isInteger(pid) || pid <= 0) return null;

      const psResult = spawnSync('ps', ['-p', String(pid), '-o', 'pid=,ppid=,command='], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const cwdResult = spawnSync('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const command = psResult.status === 0 ? psResult.stdout.trim() : '';
      const cwd =
        cwdResult.status === 0
          ? cwdResult.stdout
              .split('\n')
              .find(cwdLine => cwdLine.startsWith('n'))
              ?.slice(1)
          : '';

      return {
        pid,
        lsofLine: line,
        command,
        cwd: cwd ?? '',
      };
    })
    .filter(Boolean);
}

export function isManagedTempProcess(target, owner) {
  if (!owner?.cwd) return false;
  const cwd = path.resolve(owner.cwd);
  const managedRoots = [
    path.resolve(target.workspaceRoot, '.tmp', 'ci-local-deploy'),
    path.resolve(target.workspaceRoot, '.tmp', 'ci-local-smoke'),
  ];
  return managedRoots.some(root => cwd === root || cwd.startsWith(`${root}${path.sep}`));
}

export function describePortOwner(port) {
  const result = spawnSync('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (result.error || result.status !== 0 || !result.stdout.trim()) {
    return `port ${port} is already in use`;
  }

  const ownerLines = result.stdout.trim().split('\n').slice(0, 4);
  const processEvidence = portOwners(port).flatMap(owner => {
    return [
      owner.command ? `process ${owner.command}` : null,
      owner.cwd ? `cwd ${owner.pid} ${owner.cwd}` : null,
    ].filter(Boolean);
  });

  return [...ownerLines, ...processEvidence].join('\n');
}

export function serviceById(target) {
  return new Map(target.services.map(service => [service.id, service]));
}

export function parseServiceSelection(value) {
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

export function expandServiceSelection(target, serviceIds) {
  const selected = new Set(serviceIds);
  let changed = true;
  while (changed) {
    changed = false;
    for (const group of target.restartGroups ?? []) {
      if (!group.services.some(serviceId => selected.has(serviceId))) continue;
      for (const serviceId of group.services) {
        if (selected.has(serviceId)) continue;
        selected.add(serviceId);
        changed = true;
      }
    }
  }
  return target.services.map(service => service.id).filter(serviceId => selected.has(serviceId));
}
