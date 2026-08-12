#!/usr/bin/env node

import { positiveIntegerFromEnvironment, runCompose, runDocker } from './compose-utils.mjs';

const volumeName = process.env.POSTGRES_VOLUME_NAME ?? 'collab_postgresql_data';
const expectedArguments = ['--confirm-disposable-volume', volumeName];
const suppliedArguments = process.argv.slice(2);

if (!/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(volumeName)) {
  throw new Error('POSTGRES_VOLUME_NAME contains unsupported characters');
}

if (
  suppliedArguments.length !== expectedArguments.length ||
  suppliedArguments.some((value, index) => value !== expectedArguments[index])
) {
  throw new Error(
    `Reset deletes only the named disposable volume. Re-run with: --confirm-disposable-volume ${volumeName}`,
  );
}

const timeout = positiveIntegerFromEnvironment('POSTGRES_STOP_TIMEOUT_SECONDS', 10, 120);

runCompose(['down', '--remove-orphans', '--timeout', timeout]);

const matchingVolumes = runDocker(['volume', 'ls', '--quiet', '--filter', `name=${volumeName}`], {
  capture: true,
})
  .split('\n')
  .filter(Boolean);

if (!matchingVolumes.includes(volumeName)) {
  console.log(`PostgreSQL volume ${volumeName} does not exist; nothing to reset.`);
  process.exit(0);
}

runDocker(['volume', 'rm', volumeName]);
console.log(`Deleted disposable PostgreSQL volume ${volumeName}.`);
