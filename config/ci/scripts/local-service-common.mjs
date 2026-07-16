import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';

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

export async function targetProcessEnv(target, baseEnv = process.env, profileName = undefined) {
  const targetEnv = await readEnvFile(target.envFile);
  const profileEnv = await readEnvFile(
    profileName ? target.profileEnvFiles?.[profileName] : undefined,
  );
  return {
    ...targetEnv,
    ...profileEnv,
    ...baseEnv,
    CI: baseEnv.CI ?? '1',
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

export function isPortAvailable(port, host = '127.0.0.1') {
  return new Promise(resolve => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, host);
  });
}

export function describePortOwner(port) {
  const result = spawnSync('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  if (result.error || result.status !== 0 || !result.stdout.trim()) {
    return `port ${port} is already in use`;
  }

  return result.stdout.trim().split('\n').slice(0, 4).join('\n');
}

export function serviceById(target) {
  return new Map(target.services.map(service => [service.id, service]));
}
