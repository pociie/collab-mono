#!/usr/bin/env node

import {
  check,
  exists,
  filesUnder,
  moduleFile,
  modulePath,
  read,
} from '../../../../features/fitness/fitness-helpers.mjs';

const failures = [];
const root = modulePath('app-team-api');
const file = path => moduleFile('app-team-api', path);

const forbiddenAppOwnedFiles = [
  file('contracts/agent-settings.ts'),
  file('store/team-record.ts'),
  file('store/team-collab.ts'),
  file('store/team-contracts.ts'),
  file('store/team-obsidian.adapter.ts'),
  file('store/team-notion.adapter.ts'),
  file('store/obsidian-api-client.ts'),
  file('store/local-personal-settings.adapter.ts'),
  file('store/agent-runtime-profile-artifact.adapter.ts'),
];

for (const target of forbiddenAppOwnedFiles) {
  check(
    failures,
    !exists(target),
    'team-api must not own contract DTOs or storage adapter implementations',
    target,
  );
}

const controllerFiles = filesUnder(root)
  .filter(item => item.endsWith('.controller.ts'));

for (const target of controllerFiles) {
  const source = read(target);
  check(
    failures,
    !/TeamObsidianAdapter|TeamNotionAdapter|ObsidianApiClient|@notionhq\/client|from ['"]yaml['"]/.test(source),
    'team-api controllers call providers/use-cases instead of storage SDKs',
    target,
  );
}

const packageJson = read(file('package.json'));
check(
  failures,
  !/"@notionhq\/client"|"yaml"/.test(packageJson),
  'team-api package does not depend on storage SDKs owned by feature adapters',
  file('package.json'),
);

if (failures.length) {
  console.error(`Team API fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Team API fitness passed');
}
