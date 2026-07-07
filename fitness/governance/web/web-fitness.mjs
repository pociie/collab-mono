#!/usr/bin/env node

import { readFileSync } from 'node:fs';

const failures = [];

const read = path => readFileSync(path, 'utf8');

const check = (condition, rule, detail) => {
  if (!condition) failures.push({ rule, detail });
};

const storagePanelPath = 'apps/web/react/src/pages/preset/panels/storage/StoragePanel.tsx';
const storagePanel = read(storagePanelPath);
const storageStatusResourcePath = 'apps/web/react/src/application/resources/storage-status-resource.ts';
const storageStatusResource = read(storageStatusResourcePath);

check(
  /StorageTestResultDto/.test(storagePanel),
  'React storage test flow consumes the contract StorageTestResultDto',
  storagePanelPath,
);

check(
  !/LegacyStorageTestResponse|foundDbId|notionTypeOptions|missingProperties|teamCount|documentCount/.test(storagePanel),
  'React storage panel must not interpret legacy storage test response fields',
  storagePanelPath,
);

check(
  /StorageEndpointStatusDto/.test(storageStatusResource) &&
    !/RawStorageStatus|obsidianConfigured|notionConfigured|teamCount|documentCount/.test(storageStatusResource),
  'React storage status resource consumes endpoint status contract DTOs',
  storageStatusResourcePath,
);

if (failures.length) {
  console.error(`Web fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Web fitness passed');
}
