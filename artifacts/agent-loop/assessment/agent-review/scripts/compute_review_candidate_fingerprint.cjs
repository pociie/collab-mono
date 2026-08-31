#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function comparePaths(left, right) {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function fingerprintEntries(entries) {
  const normalized = entries
    .map(entry => {
      if (!entry.path || /[\r\n]/u.test(entry.path)) {
        throw new Error('v1 fingerprint paths must be non-empty and newline-free');
      }
      return { path: entry.path, contentDigest: sha256(entry.content) };
    })
    .sort((left, right) => comparePaths(left.path, right.path));
  const manifest = normalized.map(entry => `${entry.contentDigest}  ${entry.path}\n`).join('');
  return {
    manifestAlgorithm: 'sorted-sha256-content-two-space-path-lf/v1',
    changedPathCount: normalized.length,
    fingerprint: `sha256:${sha256(manifest)}`,
  };
}

function nulSeparatedPaths(buffer) {
  return buffer.toString('utf8').split('\0').filter(Boolean);
}

class GitReviewCandidateFingerprint {
  constructor(repositoryPath = process.cwd()) {
    this.repositoryPath = repositoryPath;
  }

  git(args, encoding = null) {
    return execFileSync('git', args, {
      cwd: this.repositoryPath,
      encoding,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }

  resolveCommit(ref) {
    return this.git(['rev-parse', '--verify', `${ref}^{commit}`], 'utf8').trim();
  }

  compute(baseRef, candidateRef) {
    const baseCommit = this.resolveCommit(baseRef);
    const candidateCommit = this.resolveCommit(candidateRef);
    const deletedPaths = nulSeparatedPaths(
      this.git(['diff', '--name-only', '-z', '--diff-filter=D', baseCommit, candidateCommit]),
    );
    if (deletedPaths.length > 0) {
      throw new Error(
        'v1 fingerprint refuses deleted paths; select and review a versioned deletion-aware recipe',
      );
    }
    const paths = nulSeparatedPaths(
      this.git(['diff', '--name-only', '-z', '--diff-filter=ACMRT', baseCommit, candidateCommit]),
    );
    const result = fingerprintEntries(
      paths.map(path => ({
        path,
        content: this.git(['show', `${candidateCommit}:${path}`]),
      })),
    );
    return { baseCommit, candidateCommit, ...result };
  }
}

function valueAfter(args, flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
}

function main(argv = process.argv.slice(2)) {
  const baseRef = valueAfter(argv, '--base');
  const candidateRef = valueAfter(argv, '--candidate');
  const pretty = argv.includes('--pretty');
  if (!baseRef || !candidateRef) {
    process.stderr.write(
      'usage: compute_review_candidate_fingerprint.cjs --base <ref> --candidate <ref> [--pretty]\n',
    );
    return 2;
  }
  try {
    const result = new GitReviewCandidateFingerprint().compute(baseRef, candidateRef);
    process.stdout.write(`${JSON.stringify(result, null, pretty ? 2 : 0)}\n`);
    return 0;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 1;
  }
}

if (require.main === module) process.exitCode = main();

module.exports = {
  GitReviewCandidateFingerprint,
  fingerprintEntries,
  main,
};
