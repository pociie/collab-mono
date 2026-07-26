import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cicdManifests } from '../../script-paths.mjs';

export const projectRoot = resolve(new URL('../../../..', import.meta.url).pathname);
export const defaultManifestPath = cicdManifests.vercelEnv;

export function readVercelManifest(manifestPath = defaultManifestPath) {
  const absolutePath = resolve(projectRoot, manifestPath);
  if (!existsSync(absolutePath)) {
    throw new Error(`Required Vercel env manifest is missing: ${manifestPath}`);
  }
  return JSON.parse(readFileSync(absolutePath, 'utf8'));
}

export function resolveVercelProject(options = {}, manifest = readVercelManifest()) {
  return options.project || process.env.VERCEL_PROJECT || manifest.project || '';
}

export function linkedVercelProjectExists() {
  return existsSync(resolve(projectRoot, '.vercel/project.json'));
}

export function withVercelProject(args, project) {
  if (!project || args.includes('--project')) return args;
  const separatorIndex = args.indexOf('--');
  const projectArgs = ['--project', project];
  if (separatorIndex < 0) return [...args, ...projectArgs];
  return [...args.slice(0, separatorIndex), ...projectArgs, ...args.slice(separatorIndex)];
}

export function runVercel(args, options = {}) {
  const commandOptions = {
    cwd: projectRoot,
    encoding: options.encoding ?? 'utf8',
    env: options.env ?? process.env,
    input: options.input,
    stdio:
      options.stdio ??
      (options.input === undefined ? ['ignore', 'pipe', 'pipe'] : ['pipe', 'pipe', 'pipe']),
    timeout: options.timeout ?? 30000,
  };
  const direct = spawnSync('vercel', args, commandOptions);
  if (direct.error?.code !== 'ENOENT') {
    return {
      ...direct,
      command: ['vercel', ...args].join(' '),
      via: 'vercel',
    };
  }

  const fallbackArgs = ['exec', '--yes', 'vercel@latest', '--', ...args];
  const fallback = spawnSync('npm', fallbackArgs, commandOptions);
  return {
    ...fallback,
    command: ['npm', ...fallbackArgs].join(' '),
    via: 'npm-exec-vercel',
  };
}

export function vercelCommandForDisplay(args) {
  return ['npm', 'exec', '--yes', 'vercel@latest', '--', ...args]
    .map(part => shellQuote(part))
    .join(' ');
}

function shellQuote(value) {
  if (/^[A-Za-z0-9_./:@=-]+$/.test(value)) return value;
  return `'${value.replaceAll("'", "'\\''")}'`;
}
