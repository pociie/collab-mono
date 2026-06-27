#!/usr/bin/env node

import {
  check,
  checkRequiredFiles,
  moduleFile,
  read,
  sourceFilesUnder,
} from '../../fitness/fitness-helpers.mjs';

const failures = [];
const file = path => moduleFile('feature-workspace-model', path);

checkRequiredFiles(failures, [
  file('README.md'),
  file('index.ts'),
  file('composition.ts'),
  file('engine.ts'),
  file('react.ts'),
  file('rsc.ts'),
  file('domain/document.ts'),
  file('domain/mission.ts'),
]);

sourceFilesUnder(file('domain')).forEach(file => {
  check(
    failures,
    !/adapters[/']|application[/']|@collab\/engine|@collab\/feature-|\bReact\b/.test(read(file)),
    'workspace domain stays dependency-light',
    file,
  );
});

sourceFilesUnder(file('application')).forEach(file => {
  check(
    failures,
    !/adapters[/']/.test(read(file)),
    'workspace application stays adapter-independent',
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
    file.includes('/adapters/outbound/') || file.endsWith('/server.ts'),
    'workspace storage SDK imports stay in outbound adapters or server entry',
    file,
  );
});

const engineEntry = read(file('engine.ts'));
check(
  failures,
  engineEntry.includes('adapters/outbound/engine'),
  'workspace engine entry owns engine adapter projection exports',
  file('engine.ts'),
);
check(
  failures,
  !read(file('index.ts')).includes('adapters/'),
  'workspace core index does not export adapters',
  file('index.ts'),
);
check(
  failures,
  !read(file('index.ts')).includes('composition/'),
  'workspace core index does not export composition helpers',
  file('index.ts'),
);
check(
  failures,
  read(file('composition.ts')).includes('composition/create-workspace-document-actions'),
  'workspace composition helpers have an explicit entry',
  file('composition.ts'),
);

if (failures.length) {
  console.error(`Workspace fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Workspace fitness passed');
}
