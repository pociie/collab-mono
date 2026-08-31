#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ALGORITHM_REF = 'algorithm:working-tree-content-manifest-v1';
const ALGORITHM = {
  version: 1,
  pathEncoding: 'utf8-from-git-nul-delimited-output',
  pathOrder: 'unicode-code-point-ascending',
  entryFraming: 'canonical-json-array',
  contentRule: 'sha256-current-working-tree-bytes-or-explicit-deleted-marker',
  dirtyRule: 'sha256-git-status-porcelain-v1-z-bytes',
  changedPathRule: 'sha256-canonical-json-sorted-path-array',
  manifestRule: 'sha256-canonical-json-manifest-without-manifestDigest',
};

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map(key => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function git(repoRoot, args, encoding = null) {
  const result = spawnSync('git', ['-C', repoRoot, ...args], { encoding });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${String(result.stderr).trim()}`);
  }
  return result.stdout;
}

function nulPaths(buffer) {
  return buffer.toString('utf8').split('\0').filter(Boolean);
}

function parseArgs(argv) {
  const args = { repositoryRef: 'repository:unknown', worktreeRef: 'worktree:unknown' };
  for (let index = 0; index < argv.length; index += 1) {
    const key = argv[index];
    if (key === '--repo-root') args.repoRoot = argv[++index];
    else if (key === '--base-ref') args.baseRef = argv[++index];
    else if (key === '--repository-ref') args.repositoryRef = argv[++index];
    else if (key === '--worktree-ref') args.worktreeRef = argv[++index];
    else if (key === '--captured-at') args.capturedAt = argv[++index];
    else if (key === '--output') args.output = argv[++index];
    else if (key === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument: ${key}`);
  }
  if (!args.repoRoot || !args.baseRef) throw new Error('--repo-root and --base-ref are required');
  return args;
}

function capture(args) {
  const repoRoot = path.resolve(args.repoRoot);
  const tracked = nulPaths(git(repoRoot, ['diff', '--name-only', '-z', 'HEAD', '--']));
  const untracked = nulPaths(
    git(repoRoot, ['ls-files', '--others', '--exclude-standard', '-z', '--']),
  );
  const paths = [...new Set([...tracked, ...untracked])].sort();
  const entries = paths.map(relativePath => {
    const absolutePath = path.join(repoRoot, relativePath);
    if (!fs.existsSync(absolutePath)) {
      return { path: relativePath, kind: 'deleted', byteLength: 0, contentDigest: null };
    }
    const stat = fs.lstatSync(absolutePath);
    const bytes = stat.isSymbolicLink()
      ? Buffer.from(fs.readlinkSync(absolutePath), 'utf8')
      : fs.readFileSync(absolutePath);
    return {
      path: relativePath,
      kind: stat.isSymbolicLink() ? 'symlink' : 'file',
      mode: stat.mode & 0o777,
      byteLength: bytes.length,
      contentDigest: sha256(bytes),
    };
  });
  const dirtyBytes = git(repoRoot, ['status', '--porcelain=v1', '-z', '--untracked-files=all']);
  const headCommit = git(repoRoot, ['rev-parse', 'HEAD'], 'utf8').trim();
  const baseCommit = git(repoRoot, ['merge-base', 'HEAD', args.baseRef], 'utf8').trim();
  const manifest = {
    schemaVersion: 'engineering-candidate-content-manifest/v1',
    algorithmRef: ALGORITHM_REF,
    algorithmDigest: sha256(Buffer.from(canonical(ALGORITHM))),
    capturedAt: args.capturedAt || new Date().toISOString(),
    repositoryRef: args.repositoryRef,
    worktreeRef: args.worktreeRef,
    baseRef: args.baseRef,
    baseCommit,
    headCommit,
    changedPathCount: entries.length,
    markdownPathCount: entries.filter(item => item.path.endsWith('.md')).length,
    otherPathCount: entries.filter(item => !item.path.endsWith('.md')).length,
    dirtyManifestDigest: sha256(dirtyBytes),
    changedPathManifestDigest: sha256(Buffer.from(canonical(paths))),
    candidateContentDigest: sha256(Buffer.from(canonical(entries))),
    entries,
  };
  return { ...manifest, manifestDigest: sha256(Buffer.from(canonical(manifest))) };
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const output = `${JSON.stringify(capture(args), null, args.pretty ? 2 : 0)}\n`;
    if (args.output) fs.writeFileSync(args.output, output, { flag: 'wx' });
    else process.stdout.write(output);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();
module.exports = { ALGORITHM, ALGORITHM_REF, canonical, capture, sha256 };
