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
const root = modulePath('app-workspace-api');
const file = path => moduleFile('app-workspace-api', path);

const forbiddenAppOwnedFiles = [
  file('store/collab-doc.ts'),
  file('store/workspace-projection.ts'),
  file('store/workspace-obsidian.adapter.ts'),
  file('store/workspace-notion.adapter.ts'),
  file('store/obsidian-api-client.ts'),
];

for (const target of forbiddenAppOwnedFiles) {
  check(
    failures,
    !exists(target),
    'workspace-api must not own storage schemas, projections, or concrete storage SDK adapters',
    target,
  );
}

const packageJson = read(file('package.json'));
check(
  failures,
  !/"@notionhq\/client"|"yaml"/.test(packageJson),
  'workspace-api package does not depend on storage SDKs owned by feature adapters',
  file('package.json'),
);
check(
  failures,
  /"@nestjs\/cqrs"/.test(packageJson),
  'workspace-api uses NestJS CQRS for HTTP command/query dispatch',
  file('package.json'),
);

const controllerFiles = filesUnder(root).filter(item => item.endsWith('.controller.ts'));
for (const target of controllerFiles) {
  const source = read(target);
  check(
    failures,
    !/WorkspaceObsidianAdapter|WorkspaceNotionAdapter|ObsidianApiClient|@notionhq\/client|from ['"]yaml['"]/.test(source),
    'workspace-api controllers do not import storage SDK adapters directly',
    target,
  );
}

for (const target of [
  file('workspace.controller.ts'),
  file('admin.controller.ts'),
]) {
  const source = read(target);
  check(
    failures,
    source.includes('@nestjs/cqrs') &&
      !/WorkspaceReadRepository|MissionOverlayService|WorkspaceStorageConfigService|PreparedGraphService/.test(source),
    'workspace HTTP controllers dispatch through CommandBus/QueryBus instead of app services',
    target,
  );
}

if (failures.length) {
  console.error(`Workspace API fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Workspace API fitness passed');
}
