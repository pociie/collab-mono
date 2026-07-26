#!/usr/bin/env node

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const projectRoot = resolve('.');
const profile = readJson('governance/profiles/project-profile.json');
const controlProfiles = readJson('governance/profiles/control-profiles.json').profiles;
const reportPath = resolve(projectRoot, '.tmp/governance/governance-profile-report.json');

const score = Object.values(profile.dimensions ?? {}).reduce(
  (sum, value) => sum + Number(value),
  0,
);
const computedSize = sizeFromScore(score);
const selectedSize = strongerSize(profile.baselineSize, computedSize);
const selectedProfile = controlProfiles[selectedSize];

const report = {
  ok: Boolean(selectedProfile),
  project: {
    id: profile.id,
    name: profile.name,
  },
  score,
  computedSize,
  baselineSize: profile.baselineSize,
  selectedSize,
  reasons: profile.reasons ?? [],
  selectedProfile,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

if (!selectedProfile) {
  console.error(`[governance profile] failed: no control profile for ${selectedSize}`);
  process.exitCode = 1;
} else {
  console.log(`[governance profile] ${profile.id}: ${selectedSize} (${score})`);
}

function readJson(path) {
  return JSON.parse(readFileSync(resolve(projectRoot, path), 'utf8'));
}

function sizeFromScore(score) {
  if (score >= 30) return 'L';
  if (score >= 22) return 'M';
  return 'S';
}

function strongerSize(left, right) {
  const order = ['S', 'M', 'L', 'XL'];
  return order.indexOf(left) > order.indexOf(right) ? left : right;
}
