#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256Bytes } from './content_integrity.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.resolve(here, '..');

function filesUnder(directory, relative = '') {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const childRelative = path.posix.join(relative, entry.name);
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...filesUnder(absolute, childRelative));
    else if (entry.isFile()) files.push(childRelative);
    else throw new Error(`unsupported candidate entry: ${childRelative}`);
  }
  return files;
}

export function freezeCandidate(root = packageRoot) {
  const files = filesUnder(root)
    .sort((left, right) => left.localeCompare(right, 'en'))
    .map(relativePath => ({
      path: relativePath,
      digest: sha256Bytes(fs.readFileSync(path.join(root, relativePath))),
    }));
  const manifestBytes = Buffer.from(
    files.map(item => `${item.digest}  ${item.path}\n`).join(''),
    'utf8',
  );
  return {
    kind: 'reusable-artifact-candidate-freeze/v1',
    algorithm: 'sha256(sorted UTF-8 "<file-sha256><two spaces><relative-posix-path><LF>")',
    packageRef: 'artifacts/agent-loop/work/job-listing-research-report-production',
    fileCount: files.length,
    files,
    digest: sha256Bytes(manifestBytes),
    authorityEffect: 'none',
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) console.log(JSON.stringify(freezeCandidate(), null, 2));
