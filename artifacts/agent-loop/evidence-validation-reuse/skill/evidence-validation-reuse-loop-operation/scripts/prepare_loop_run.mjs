#!/usr/bin/env node

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { resolveLoopProfile } from './resolve_loop_profile.mjs';

const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/;

function resolveInside(root, reference, label) {
  if (typeof reference !== 'string' || reference.length === 0 || path.isAbsolute(reference)) {
    throw new Error(`${label} must be a non-empty repository-relative path`);
  }
  const resolved = path.resolve(root, reference);
  const relative = path.relative(root, resolved);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new Error(`${label} escapes repository root: ${reference}`);
  }
  return resolved;
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    encoding: 'utf8',
    env: options.env ?? process.env,
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} failed (${result.status}): ${(result.stderr ?? '').trim()}`,
    );
  }
  return (result.stdout ?? '').trim();
}

async function writeFileAtomic(destination, content) {
  await fs.mkdir(path.dirname(destination), { recursive: true });
  const temporary = `${destination}.${process.pid}.tmp`;
  await fs.writeFile(temporary, content, { flag: 'wx' });
  await fs.rename(temporary, destination);
}

async function writeJson(destination, value) {
  await writeFileAtomic(destination, `${JSON.stringify(value, null, 2)}\n`);
}

export function deriveSourceRevision(repositoryRoot) {
  const head = run('git', ['rev-parse', 'HEAD'], { cwd: repositoryRoot, capture: true });
  const status = run('git', ['status', '--porcelain=v1', '--untracked-files=normal'], {
    cwd: repositoryRoot,
    capture: true,
  });
  if (!status) return head;
  const dirtyHash = createHash('sha256').update(status).digest('hex').slice(0, 16);
  return `${head}+worktree.${dirtyHash}`;
}

export function deriveRuntimeFingerprint(repositoryRoot) {
  const pythonVersion = run('python3', ['--version'], { cwd: repositoryRoot, capture: true });
  return {
    nodeVersion: process.version,
    pythonVersion,
    platform: process.platform,
    architecture: process.arch,
  };
}

function parseArguments(argv) {
  const args = { signals: [], changedPaths: [], phaseRef: 'loop-start' };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const value = argv[index + 1];
    if (argument === '--profile') args.profilePath = value;
    else if (argument === '--run-id') args.runId = value;
    else if (argument === '--phase') args.phaseRef = value;
    else if (argument === '--signal') args.signals.push(value);
    else if (argument === '--changed-path') args.changedPaths.push(value);
    else throw new Error(`unknown argument: ${argument}`);
    index += 1;
  }
  if (!args.profilePath) throw new Error('--profile is required');
  if (!args.runId || !SAFE_ID.test(args.runId))
    throw new Error('--run-id must be a stable safe id');
  if (args.changedPaths.length === 0) {
    throw new Error(
      'at least one explicit --changed-path is required for fail-closed impact planning',
    );
  }
  return args;
}

export async function prepareLoopRun(args) {
  const resolved = await resolveLoopProfile({
    profilePath: args.profilePath,
    phaseRef: args.phaseRef,
    signals: args.signals,
  });
  if (resolved.report.status !== 'ready') {
    throw new Error(`loop resolution blocked: ${resolved.report.issues.join('; ')}`);
  }
  const { profile, repositoryRoot } = resolved;
  const artifactRoot = resolveInside(repositoryRoot, profile.artifactRoot, 'artifactRoot');
  const cacheRoot = resolveInside(repositoryRoot, profile.cacheRoot, 'cacheRoot');
  const configPath = resolveInside(
    repositoryRoot,
    profile.evidenceSourceConfigRef,
    'evidenceSourceConfigRef',
  );
  const runRoot = path.join(artifactRoot, args.runId);
  const sharedSnapshot = path.join(artifactRoot, '_shared', 'evidence-snapshot.json');
  const resolutionPath = path.join(runRoot, '00-loop-resolution.json');
  const fingerprintPath = path.join(runRoot, '00-runtime-fingerprint.json');
  const changedPathsPath = path.join(runRoot, '00-changed-paths.json');
  const contextPath = path.join(runRoot, '00-run-context.md');
  const validationPlanPath = path.join(runRoot, '02-validation-plan.json');
  const sourceRevision = deriveSourceRevision(repositoryRoot);
  const runtimeFingerprint = deriveRuntimeFingerprint(repositoryRoot);

  try {
    await fs.access(runRoot);
    throw new Error(`run artifact already exists and will not be overwritten: ${runRoot}`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  await writeJson(resolutionPath, resolved.report);
  await writeJson(fingerprintPath, runtimeFingerprint);
  await writeJson(changedPathsPath, { changedPaths: [...new Set(args.changedPaths)].sort() });
  const context = `# Loop Run Context\n\n- plan: \`${profile.planRef}\`\n- run id: \`${args.runId}\`\n- phase: \`${args.phaseRef}\`\n- execution mode: \`${profile.executionPolicy.defaultMode}\`\n- source revision: \`${sourceRevision}\`\n- loop resolution: \`00-loop-resolution.json\`\n- evidence delta: \`01-evidence-delta.json\`\n- validation plan: \`02-validation-plan.json\`\n- runtime memory projection: \`${resolved.report.runtimeMemoryIntegration.status}\`\n\nThis preparation is report-only. It does not execute validations, spawn workers, call providers, or apply source changes.\n`;
  await writeFileAtomic(contextPath, context);

  const scriptRoot = path.dirname(fileURLToPath(import.meta.url));
  const buildScript = path.join(scriptRoot, 'build_shared_evidence.py');
  const plannerScript = path.join(scriptRoot, 'plan_validation_cache.py');
  const buildArgs = [
    buildScript,
    '--config',
    configPath,
    '--output-root',
    artifactRoot,
    '--run-id',
    args.runId,
    '--source-revision',
    sourceRevision,
  ];
  try {
    await fs.access(sharedSnapshot);
    buildArgs.push('--previous-snapshot', sharedSnapshot);
  } catch {
    // First baseline has no previous snapshot.
  }
  run('python3', buildArgs, { cwd: repositoryRoot });
  run(
    'python3',
    [
      plannerScript,
      '--scope-map',
      path.join(artifactRoot, '_shared', 'validation-scope-map.json'),
      '--workspace-root',
      repositoryRoot,
      '--cache-root',
      cacheRoot,
      '--changed-paths',
      changedPathsPath,
      '--runtime-fingerprint',
      fingerprintPath,
      '--output',
      validationPlanPath,
      '--source-revision',
      sourceRevision,
    ],
    { cwd: repositoryRoot },
  );

  return {
    status: 'prepared',
    reportOnly: true,
    artifactRoot,
    runRoot,
    sourceRevision,
    selectedLoopIds: resolved.report.selectedLoops.map(loop => loop.loopId),
    runtimeMemoryProjection: resolved.report.runtimeMemoryIntegration.status,
  };
}

async function main() {
  const result = await prepareLoopRun(parseArguments(process.argv.slice(2)));
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
