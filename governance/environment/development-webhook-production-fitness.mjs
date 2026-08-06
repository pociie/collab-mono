#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, relative, resolve } from 'node:path';

const projectRoot = resolve(new URL('../..', import.meta.url).pathname);
const failures = [];
const productionFiles = [
  ...productionDeployTargets(),
  ...namedProductionFiles(resolve(projectRoot, 'config/cicd/env')),
  ...configurationFiles(resolve(projectRoot, 'config/vercel')),
];

for (const file of productionFiles) {
  const text = readFileSync(file, 'utf8');
  const relativePath = relative(projectRoot, file);
  if (/COLLAB_DEV_SERVICE_WEBHOOKS\s*[=:]\s*["']?1\b/u.test(text)) {
    failures.push(`${relativePath} enables development service webhooks.`);
  }
  if (/COLLAB_TEAM_SETTINGS_TRANSPORT\s*[=:]\s*["']?development-webhook\b/u.test(text)) {
    failures.push(`${relativePath} selects the development webhook transport.`);
  }
  if (/COLLAB_DEV_(?:TEAM_SETTINGS_WEBHOOK_URL|SERVICE_WEBHOOK_SECRET)\b/u.test(text)) {
    failures.push(`${relativePath} declares development webhook endpoint or secret ownership.`);
  }
}

if (failures.length > 0) {
  console.error('Development webhook production fitness failed.');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('Development webhook production fitness passed');

function productionDeployTargets() {
  const targets = configurationFiles(resolve(projectRoot, 'config/deploy/targets')).filter(file =>
    file.endsWith('.json'),
  );
  return targets.filter(file => {
    const descriptor = JSON.parse(readFileSync(file, 'utf8'));
    return [descriptor.id, descriptor.environment]
      .filter(value => typeof value === 'string')
      .some(value => /(?:^|[-_])prod(?:uction)?(?:$|[-_])/iu.test(value));
  });
}

function namedProductionFiles(root) {
  return configurationFiles(root).filter(file =>
    /(?:^|[-_.])prod(?:uction)?(?:$|[-_.])/iu.test(basename(file)),
  );
}

function configurationFiles(root) {
  if (!existsSync(root)) return [];
  const files = [];
  const visit = current => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = resolve(current, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile() && /\.(?:env|json|ya?ml)$/u.test(entry.name)) files.push(path);
    }
  };
  visit(root);
  return files;
}
