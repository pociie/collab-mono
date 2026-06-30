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
const file = path => moduleFile('feature-workspace-model', path);

checkRequiredFiles(failures, [
  file('README.md'),
  file('index.ts'),
  file('inbound.ts'),
  file('read-model.ts'),
  file('composition/index.ts'),
  file('domain/document/document.ts'),
  file('domain/mission/mission.ts'),
  file('domain/goal-workspace/goal-workspace.ts'),
  file('domain/workflow/workflow-execution.ts'),
]);

const forbiddenRootEntries = [
  'commands.ts',
  'composition.ts',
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
    'workspace root exposes only index/inbound/read-model/composition entry files',
    file(entry),
  );
});

sourceFilesUnder(moduleFile('feature-workspace-model', '.')).forEach(sourceFile => {
  check(
    failures,
    !/from ['"]\.\.\/(?:commands|composition|contracts|engine|react|runtime|server|testing)\.js['"]/.test(read(sourceFile)),
    'workspace source does not import removed legacy root entries',
    sourceFile,
  );
});

const packageJson = JSON.parse(read(file('package.json')));
const exportKeys = Object.keys(packageJson.exports ?? {});
const publicExports = packageJson.collab?.moduleBoundary?.publicExports ?? [];
const allowedExports = new Set(publicExports);
[
  moduleFile('app-workspace-api', '.'),
  moduleFile('feature-conversation', '.'),
].forEach(consumerPath => {
  sourceFilesUnder(consumerPath).forEach(sourceFile => {
    check(
      failures,
      !/@collab\/feature-workspace-model\/(?!inbound|read-model|composition)/.test(read(sourceFile)),
      'workspace consumers use only public inbound/read-model/composition subpaths',
      sourceFile,
    );
  });
});
check(
  failures,
  !exists(file('fitness')) && packageJson.scripts?.fitness === undefined,
  'workspace boundary fitness is owned by root core/fitness, not the feature module',
  file('package.json'),
);
check(
  failures,
  publicExports.length > 0 &&
    exportKeys.every(key => allowedExports.has(key)) &&
    exportKeys.length === allowedExports.size,
  'workspace package exports match package.json collab.moduleBoundary.publicExports',
  exportKeys.join(', '),
);
check(
  failures,
  !exists(file('tsconfig.core.json')) &&
    !exists(file('tsconfig.runtime.json')) &&
    !/typecheck:(?:core|runtime|pipelines)|tsconfig\.(?:core|runtime)\.json/.test(JSON.stringify(packageJson.scripts ?? {})),
  'workspace uses tsconfig.json only; module boundary metadata lives in package.json',
  file('package.json'),
);
check(
  failures,
  !/write-feature-contracts|dist\/contracts|contracts\.js/.test(packageJson.scripts?.build ?? ''),
  'workspace build does not generate contract artifacts outside public entries',
  packageJson.scripts?.build ?? '',
);
const tsconfig = JSON.parse(read(file('tsconfig.json')));
check(
  failures,
  tsconfig.compilerOptions?.noEmit === true &&
    tsconfig.compilerOptions?.composite !== true &&
    tsconfig.compilerOptions?.incremental !== true,
  'workspace default tsconfig does not emit internal implementation artifacts or build info',
  file('tsconfig.json'),
);

sourceFilesUnder(file('domain')).forEach(file => {
  check(
    failures,
    !/adapters[/']|application[/']|@collab\/engine|@collab\/feature-|\bReact\b/.test(read(file)),
    'workspace domain stays dependency-light',
    file,
  );
});

sourceFilesUnder(file('domain')).forEach(domainFile => {
  check(
    failures,
    !/\/domain\/[^/]+\.ts$/.test(domainFile),
    'workspace domain files live under explicit concept directories',
    domainFile,
  );
});

check(
  failures,
  !exists(file('domain/events')) && !exists(file('domain/view-model')),
  'workspace domain does not keep legacy technical grouping directories',
  file('domain'),
);

check(
  failures,
  !exists(file('application/services')) && !exists(file('application/workspace-cache.ts')),
  'workspace application does not keep service objects; domain collaborations live under domain concepts',
  file('application'),
);

sourceFilesUnder(file('application')).forEach(file => {
  check(
    failures,
    !/adapters[/']|@collab\/engine/.test(read(file)),
    'workspace application stays adapter-independent and does not expose engine SDK types',
    file,
  );
});

sourceFilesUnder(file('composition')).forEach(file => {
  check(
    failures,
    !/@collab\/engine/.test(read(file)),
    'workspace public composition contract does not expose engine SDK types',
    file,
  );
});

sourceFilesUnder(file('domain')).forEach(file => {
  check(
    failures,
    !/@collab\/workspace-contracts|@nestjs|@notionhq\/client|from ['"]yaml['"]/.test(read(file)),
    'workspace domain stays free of transport contracts and runtime SDKs',
    file,
  );
});

sourceFilesUnder(file('application')).forEach(file => {
  check(
    failures,
    !/@collab\/workspace-contracts|@nestjs|@notionhq\/client|from ['"]yaml['"]/.test(read(file)),
    'workspace application stays free of transport contracts and runtime SDKs',
    file,
  );
});

sourceFilesUnder(moduleFile('feature-workspace-model', '.')).forEach(file => {
  const source = read(file);
  if (!/@notionhq\/client|from ['"]yaml['"]/.test(source)) return;
  check(
    failures,
    file.includes('/adapters/outbound/'),
    'workspace storage SDK imports stay in outbound adapters or server entry',
    file,
  );
});
check(
  failures,
  !read(file('index.ts')).includes('adapters/'),
  'workspace core index does not export adapters',
  file('index.ts'),
);
check(
  failures,
  /WORKSPACE_MODEL_FEATURE_ID/.test(read(file('index.ts'))) &&
    /WorkspaceModelInbound/.test(read(file('index.ts'))) &&
    /WorkspaceModelReadModel/.test(read(file('index.ts'))) &&
    /WorkspaceModelComposition/.test(read(file('index.ts'))) &&
    !/domain\/|application\/|adapters\/|server\.js|engine\.js|export \* from|export type \{/.test(read(file('index.ts'))),
  'workspace root index is a thin facade over explicit public entries only',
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
  'workspace inbound is a type-only facade over application inbound ports',
  file('inbound.ts'),
);

const workspaceNotionAdapter = read(file('adapters/outbound/notion/workspace-notion.adapter.ts'));
check(
  failures,
  !/['"](Title|Type|Category|Source|SyncedAt)['"]/.test(workspaceNotionAdapter),
  'workspace Notion document schema does not require or read removed legacy properties',
  file('adapters/outbound/notion/workspace-notion.adapter.ts'),
);
check(
  failures,
  !/selectName\(props,\s*['"](Category|Type)['"]\)/.test(workspaceNotionAdapter),
  'workspace Notion document reader does not use Category/Type fallback',
  file('adapters/outbound/notion/workspace-notion.adapter.ts'),
);

const readModel = read(file('read-model.ts'));
check(
  failures,
  !/from ['"]\.\/(adapters|application|domain)\//.test(readModel) &&
    !/export (?:type )?\{[^}]*\} from ['"]\.\/(adapters|application|domain)\//.test(readModel),
  'workspace read-model is a stable contract and does not re-export internal modules',
  file('read-model.ts'),
);

const compositionEntry = read(file('composition/index.ts'));
const compositionFiles = sourceFilesUnder(file('composition'));
const compositionSource = compositionFiles.map(read).join('\n');
const storageTestUseCase = read(file('application/use-cases/test-workspace-storage-use-case.ts'));
check(
  failures,
  compositionFiles.every(source =>
    source === file('composition/index.ts') ||
    /\/composition\/(?:goal|workflow|workspace)\/[^/]+\.ts$/.test(source)
  ),
  'workspace composition source is organized under workspace, goal, workflow concept directories',
  compositionFiles.join(', '),
);
check(
  failures,
  !/from ['"]\.\.\/(?:adapters|application|domain)\//.test(compositionEntry) &&
    /export \* from ['"]\.\/workspace\//.test(compositionEntry) &&
    !/export \* from ['"]\.\/(?:goal-workspace|runtime|storage)\//.test(compositionEntry) &&
    /export \* from ['"]\.\/goal\//.test(compositionEntry) &&
    /export \* from ['"]\.\/workflow\//.test(compositionEntry),
  'workspace composition index is a thin facade over concept composition modules',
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
  'workspace dist contains only public entry artifacts',
  filesUnder(file('dist')).join(', '),
);
check(
  failures,
  !/export\s*\{[^}]*create[A-Za-z0-9]+UseCase/.test(compositionSource),
  'workspace composition entry does not re-export individual use-case factories',
  file('composition/index.ts'),
);
check(
  failures,
  !/export\s*\{[^}]*(WorkspaceObsidianAdapter|WorkspaceNotionAdapter)/.test(compositionSource),
  'workspace composition entry does not expose concrete adapter classes',
  file('composition/index.ts'),
);
check(
  failures,
  !/export\s+(?:type\s+)?\{[^}]*\}\s+from ['"]\.\.\/adapters\//.test(compositionSource) &&
    !/export\s+function\s+(createGoalWorkspace|createMissionGoalsWorkspace|createWorkflowAdjustmentListener|createWorkflowDeclarationListener)\b/.test(compositionSource) &&
    !/export\s+(?:class|interface)\s+(InMemoryWorkflowEventJournal|WorkspaceObsidianStorageAdapter|WorkspaceNotionStorageAdapter)\b/.test(compositionSource),
  'workspace composition entry exposes role-oriented composition names instead of adapter names',
  file('composition/index.ts'),
);
check(
  failures,
  !/export\s+(?:type\s+)?\{[^}]*\}\s+from ['"]\.\.\/application\//.test(compositionSource),
  'workspace composition entry exposes role factories instead of re-exporting application modules',
  file('composition/index.ts'),
);
check(
  failures,
  /createTestWorkspaceStorageUseCase/.test(compositionSource) &&
    /workspace\.storage_test_failed/.test(storageTestUseCase) &&
    !/@nestjs|@notionhq\/client|from ['"]yaml['"]/.test(storageTestUseCase),
  'workspace composition entry exposes storage test use-case composition without app framework imports',
  file('application/use-cases/test-workspace-storage-use-case.ts'),
);

const storageWriterUseCases = read(file('application/use-cases/workspace-storage-writer-use-cases.ts'));
check(
  failures,
  /createWorkspaceStorageWriter/.test(compositionSource) &&
    /문서 작성은 현재 Obsidian 저장소가 활성화된 경우에만 지원됩니다/.test(storageWriterUseCases) &&
    !/@nestjs|@collab\/workspace-contracts|@notionhq\/client|from ['"]yaml['"]/.test(storageWriterUseCases),
  'workspace composition entry exposes write-side storage composition without app framework imports',
  file('application/use-cases/workspace-storage-writer-use-cases.ts'),
);

check(
  failures,
  /createWorkspaceStorageComposition/.test(compositionSource) &&
    /WorkspaceStorageCompositionDescriptor/.test(compositionSource) &&
    /createTestWorkspaceStorageUseCase/.test(compositionSource) &&
    /syncNotionManifests/.test(compositionSource) &&
    !/@nestjs|@collab\/team-contracts|@collab\/workspace-contracts|@notionhq\/client|from ['"]yaml['"]/.test(compositionSource),
  'workspace storage composition descriptor bundles storage inbound ports without app framework imports',
  file('composition/index.ts'),
);

if (failures.length) {
  console.error(`Workspace fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Workspace fitness passed');
}
