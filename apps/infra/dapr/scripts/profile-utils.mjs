import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const INFRA_DIR = path.resolve(SCRIPT_DIR, '..');
export const REPO_ROOT = path.resolve(INFRA_DIR, '..', '..', '..');

export function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (!value.startsWith('--')) continue;
    const key = value.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }
    args[key] = next;
    index += 1;
  }
  return args;
}

export async function readProfile(profilePath = 'profiles/local-dev.json') {
  const resolved = path.resolve(INFRA_DIR, profilePath);
  const raw = await readFile(resolved, 'utf8');
  const profile = JSON.parse(raw);
  return normalizeProfile(profile, resolved);
}

export function findService(profile, serviceName) {
  const service = profile.services.find(candidate => candidate.name === serviceName);
  if (!service) {
    const names = profile.services.map(candidate => candidate.name).join(', ');
    throw new Error(`Unknown service "${serviceName}". Available services: ${names}`);
  }
  return service;
}

function normalizeProfile(profile, profileFile) {
  if (!Array.isArray(profile.services) || profile.services.length === 0) {
    throw new Error(`Profile ${profileFile} must declare at least one service.`);
  }

  const resourcesPath = path.resolve(
    REPO_ROOT,
    profile.resourcesPath ?? 'apps/infra/dapr/resources',
  );
  const envFile = profile.envFile ? path.resolve(REPO_ROOT, profile.envFile) : undefined;
  return {
    ...profile,
    profileFile,
    resourcesPath,
    envFile: envFile && existsSync(envFile) ? envFile : undefined,
    services: profile.services.map(service => ({
      appProtocol: 'http',
      cwd: REPO_ROOT,
      ...service,
    })),
  };
}
