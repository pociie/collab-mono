#!/usr/bin/env node

import {
  check,
  checkRequiredFiles,
  exists,
  filesUnder,
  moduleFile,
  read,
  sourceFilesUnder,
} from './fitness-helpers.mjs';

const failures = [];
const file = path => moduleFile('feature-team-collaboration', path);

checkRequiredFiles(failures, [
  file('README.md'),
  file('index.ts'),
  file('inbound.ts'),
  file('read-model.ts'),
  file('composition/index.ts'),
  file('domain/team/team.ts'),
  file('domain/project/project.ts'),
  file('domain/harness/harness-config.ts'),
]);

const forbiddenRootEntries = [
  'commands.ts',
  'contracts.ts',
  'engine.ts',
  'react.ts',
  'runtime.ts',
  'server.ts',
  'testing.ts',
];
forbiddenRootEntries.forEach(entry => {
  check(
    failures,
    !exists(file(entry)),
    'team root exposes only index/inbound/read-model/composition entry files',
    file(entry),
  );
});

sourceFilesUnder(moduleFile('feature-team-collaboration', '.')).forEach(sourceFile => {
  check(
    failures,
    !/from ['"]\.\.\/(?:commands|contracts|engine|react|runtime|server|testing)\.js['"]/.test(read(sourceFile)),
    'team source does not import removed legacy root entries',
    sourceFile,
  );
});

const packageJson = JSON.parse(read(file('package.json')));
const exportKeys = Object.keys(packageJson.exports ?? {});
const publicExports = packageJson.collab?.moduleBoundary?.publicExports ?? [];
const allowedExports = new Set(publicExports);
sourceFilesUnder(moduleFile('app-team-api', '.')).forEach(sourceFile => {
  check(
    failures,
    !/@collab\/feature-team-collaboration\/(?!inbound|read-model|composition)/.test(read(sourceFile)),
    'team-api consumes team feature only through public inbound/read-model/composition subpaths',
    sourceFile,
  );
});
check(
  failures,
  !exists(file('fitness')) && packageJson.scripts?.fitness === undefined,
  'team boundary fitness is owned by root core/fitness, not the feature module',
  file('package.json'),
);
check(
  failures,
  publicExports.length > 0 &&
    exportKeys.every(key => allowedExports.has(key)) &&
    exportKeys.length === allowedExports.size,
  'team package exports match package.json collab.moduleBoundary.publicExports',
  exportKeys.join(', '),
);
check(
  failures,
  !exists(file('tsconfig.core.json')) &&
    !exists(file('tsconfig.runtime.json')) &&
    !/typecheck:(?:core|runtime|pipelines)|tsconfig\.(?:core|runtime)\.json/.test(JSON.stringify(packageJson.scripts ?? {})),
  'team uses tsconfig.json only; module boundary metadata lives in package.json',
  file('package.json'),
);
check(
  failures,
  !/write-feature-contracts|dist\/contracts|contracts\.js/.test(packageJson.scripts?.build ?? ''),
  'team build does not generate contract artifacts outside public entries',
  packageJson.scripts?.build ?? '',
);
const tsconfig = JSON.parse(read(file('tsconfig.json')));
check(
  failures,
  tsconfig.compilerOptions?.noEmit === true &&
    tsconfig.compilerOptions?.composite !== true &&
    tsconfig.compilerOptions?.incremental !== true,
  'team default tsconfig does not emit internal implementation artifacts or build info',
  file('tsconfig.json'),
);

sourceFilesUnder(file('domain')).forEach(file => {
  check(
    failures,
    !/adapters[/']|application[/']|@collab\/feature-|\bReact\b/.test(read(file)),
    'team domain stays dependency-light',
    file,
  );
});

sourceFilesUnder(file('domain')).forEach(domainFile => {
  check(
    failures,
    !/\/domain\/[^/]+\.ts$/.test(domainFile),
    'team domain files live under explicit aggregate context directories',
    domainFile,
  );
});

sourceFilesUnder(moduleFile('feature-team-collaboration', '.')).forEach(sourceFile => {
  check(
    failures,
    !/domain\/index\.js/.test(read(sourceFile)),
    'team internal modules import explicit aggregate context files instead of domain barrel',
    sourceFile,
  );
});

sourceFilesUnder(file('application')).forEach(file => {
  check(
    failures,
    !/adapters[/']/.test(read(file)),
    'team application stays adapter-independent',
    file,
  );
});

check(
  failures,
  sourceFilesUnder(file('application/use-cases')).every(source =>
    /\/application\/use-cases\/[^/]+\/[^/]+\.ts$/.test(source)
  ),
  'team application use-cases are grouped by requirement directories',
  sourceFilesUnder(file('application/use-cases')).join(', '),
);

sourceFilesUnder(file('domain')).forEach(file => {
  check(
    failures,
    !/@collab\/team-contracts|@nestjs|@notionhq\/client|from ['"]yaml['"]|@dapr\/dapr/.test(read(file)),
    'team domain stays free of transport contracts and runtime SDKs',
    file,
  );
});

sourceFilesUnder(file('application')).forEach(file => {
  check(
    failures,
    !/@collab\/team-contracts|@nestjs|@notionhq\/client|from ['"]yaml['"]|@dapr\/dapr/.test(read(file)),
    'team application stays free of transport contracts and runtime SDKs',
    file,
  );
});

sourceFilesUnder(moduleFile('feature-team-collaboration', '.'))
  .filter(file => !file.includes('/dist/'))
  .forEach(file => {
    const source = read(file);
    if (!/@notionhq\/client|from ['"]yaml['"]/.test(source)) return;
    check(
      failures,
      file.includes('/adapters/outbound/'),
      'team storage SDK imports stay in outbound adapters or server entry',
      file,
    );
  });

const rootIndex = read(file('index.ts'));
check(
  failures,
  /TEAM_COLLABORATION_FEATURE_ID/.test(rootIndex) &&
    /TeamCollaborationInbound/.test(rootIndex) &&
    /TeamCollaborationReadModel/.test(rootIndex) &&
    /TeamCollaborationComposition/.test(rootIndex) &&
    !/domain\/|application\/|adapters\/|server\.js|engine\.js|export \* from|export type \{/.test(rootIndex),
  'team root index is a thin facade over explicit public entries only',
  file('index.ts'),
);

const inboundEntry = read(file('inbound.ts'));
const inboundLines = inboundEntry.trim().split(/\n+/).filter(Boolean);
check(
  failures,
  inboundLines.length > 0 &&
    inboundLines.every(line =>
      /^export type \* from ['"]\.\/application\/ports\/inbound\/[a-z0-9-]+\.js['"];?$/.test(line)
    ),
  'team inbound is a type-only facade over application inbound ports',
  file('inbound.ts'),
);

const teamNotionAdapter = read(file('adapters/outbound/notion/team-notion.adapter.ts'));
check(
  failures,
  !/['"](Title|Type|Category|Source|SyncedAt)['"]/.test(teamNotionAdapter),
  'team Notion schema does not require or read removed legacy properties',
  file('adapters/outbound/notion/team-notion.adapter.ts'),
);
check(
  failures,
  !/selectName\(props,\s*['"](Category|Type)['"]\)/.test(teamNotionAdapter),
  'team Notion reader does not use Category/Type fallback',
  file('adapters/outbound/notion/team-notion.adapter.ts'),
);

const readModel = read(file('read-model.ts'));
check(
  failures,
  !/from ['"]\.\/(?:adapters|application)\//.test(readModel) &&
    !/export (?:type )?\* from ['"]\.\/domain\/[^/]+\/(?!index\.js['"])/.test(readModel) &&
    !/export (?:type )?\{[^}]*\} from ['"]\.\/domain\/[^/]+\/(?!index\.js['"])/.test(readModel),
  'team read-model is a stable facade over domain concept read contracts',
  file('read-model.ts'),
);
check(
  failures,
  /projectTeamNavigation/.test(readModel) &&
    /projectTeamDashboard/.test(readModel) &&
    /projectTeamWorkAreaCatalog/.test(readModel) &&
    /projectTeamWorkspaceContext/.test(readModel),
  'team read-model owns pure projection functions',
  file('read-model.ts'),
);

const compositionEntry = read(file('composition/index.ts'));
const compositionFiles = sourceFilesUnder(file('composition'));
const compositionSource = compositionFiles.map(read).join('\n');
const storageTestUseCase = read(file('application/use-cases/storage-endpoint/test-team-storage-use-case.ts'));
check(
  failures,
  compositionFiles.every(source =>
    source === file('composition/index.ts') ||
    /\/composition\/(?:agent|personal|team)\/[^/]+\.ts$/.test(source)
  ),
  'team composition source is organized under team, agent, personal concept directories',
  compositionFiles.join(', '),
);
check(
  failures,
  !/from ['"]\.\.\/(?:adapters|application|domain)\//.test(compositionEntry) &&
    /export \* from ['"]\.\/team\//.test(compositionEntry) &&
    /export \* from ['"]\.\/agent\//.test(compositionEntry) &&
    /export \* from ['"]\.\/personal\//.test(compositionEntry) &&
    !/export \* from ['"]\.\/(?:agent-settings|personal-settings|runtime-profile|storage)\//.test(compositionEntry),
  'team composition index is a thin facade over concept composition modules',
  file('composition/index.ts'),
);
check(
  failures,
  filesUnder(file('dist')).every(source =>
    [
      file('dist/index.d.ts'),
      file('dist/index.js'),
      file('dist/inbound.d.ts'),
      file('dist/inbound.js'),
      file('dist/read-model.d.ts'),
      file('dist/read-model.js'),
      file('dist/composition/index.d.ts'),
      file('dist/composition/index.js'),
    ].some(publicFile => source === publicFile || source === `${publicFile}.map`),
  ),
  'team dist contains only public entry artifacts',
  filesUnder(file('dist')).join(', '),
);
check(
  failures,
  !/export\s*\{[^}]*create[A-Za-z0-9]+UseCase/.test(compositionSource),
  'team composition entry does not re-export individual use-case factories',
  file('composition/index.ts'),
);
check(
  failures,
  !/export\s*\{[^}]*(TeamObsidianAdapter|TeamNotionAdapter|LocalPersonalSettingsAdapter|AgentRuntimeProfileArtifactAdapter)/.test(compositionSource),
  'team composition entry does not expose concrete adapter classes',
  file('composition/index.ts'),
);
check(
  failures,
  !/export\s+(?:type\s+)?\{[^}]*\}\s+from ['"]\.\.\/adapters\//.test(compositionSource),
  'team composition entry does not re-export adapter modules directly',
  file('composition/index.ts'),
);
check(
  failures,
  /createTestTeamStorageUseCase/.test(compositionSource) &&
    /team\.storage_test_failed/.test(storageTestUseCase) &&
    !/@nestjs|@notionhq\/client|from ['"]yaml['"]|@dapr\/dapr/.test(storageTestUseCase),
  'team composition entry exposes storage test use-case composition without app framework imports',
  file('application/use-cases/storage-endpoint/test-team-storage-use-case.ts'),
);
check(
  failures,
    /createTeamStorageComposition/.test(compositionSource) &&
    /TeamStorageCompositionDescriptor/.test(compositionSource) &&
    /createTestTeamStorageUseCase/.test(compositionSource) &&
    !/@nestjs|@collab\/team-contracts|@notionhq\/client|from ['"]yaml['"]|@dapr\/dapr/.test(compositionSource),
  'team storage composition descriptor bundles storage inbound ports without app framework imports',
  file('composition/index.ts'),
);

if (failures.length) {
  console.error(`Team fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Team fitness passed');
}
