#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve('.');
const planPath = 'docs/plan/module-responsibility-naming-refactor.md';

const listDirs = path => {
  const absolute = join(root, path);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .filter(name => !name.startsWith('.') && !['dist', 'node_modules'].includes(name));
};

const deprecatedDuplicates = new Set(['plugin-catalog', 'provenance']);

const groups = {
  coreDomains: listDirs('apps/components/core-domain'),
  genericSubDomains: listDirs('apps/components/generic-sub-domain'),
  supportingDomains: listDirs('apps/components/supporting-domain'),
  webApps: listDirs('apps/web'),
  tools: listDirs('apps/tools'),
};

const locationsByName = new Map();
for (const [group, names] of Object.entries(groups)) {
  for (const name of names) {
    const locations = locationsByName.get(name) ?? [];
    locations.push(group);
    locationsByName.set(name, locations);
  }
}

const duplicates = [...locationsByName.entries()]
  .filter(([, locations]) => locations.length > 1)
  .map(([name, locations]) => ({ name, locations }));

const unexpected = duplicates.filter(({ name }) => !deprecatedDuplicates.has(name));
const plan = existsSync(join(root, planPath)) ? readFileSync(join(root, planPath), 'utf8') : '';
const undocumented = duplicates.filter(({ name }) => !plan.includes(name));

if (!existsSync(join(root, planPath))) {
  console.error(`Module naming plan is missing: ${planPath}`);
  process.exit(1);
}

if (unexpected.length || undocumented.length) {
  console.error('Module naming fitness failed');
  unexpected.forEach(({ name, locations }) => {
    console.error(`- unexpected duplicate basename "${name}" across: ${locations.join(', ')}`);
  });
  undocumented.forEach(({ name, locations }) => {
    console.error(
      `- duplicate basename "${name}" is not documented in ${planPath}: ${locations.join(', ')}`,
    );
  });
  process.exit(1);
}

const duplicateSummary = duplicates
  .map(({ name, locations }) => `${name}(${locations.join('/')})`)
  .join(', ');

console.log(
  duplicateSummary
    ? `Module naming fitness passed with documented duplicates: ${duplicateSummary}`
    : 'Module naming fitness passed',
);
