#!/usr/bin/env node

import {
  check,
  checkRequiredFiles,
  exists,
  filesUnder,
  moduleFile,
  modulePath,
  read,
} from '../../../features/fitness/fitness-helpers.mjs';

const failures = [];
const root = modulePath('workspace-contracts');
const file = path => moduleFile('workspace-contracts', path);

checkRequiredFiles(failures, [
  file('index.ts'),
  file('client.ts'),
  file('client/workspace-service-client.ts'),
  file('contracts/dashboard-overview.ts'),
  file('contracts/workspace-data.ts'),
]);

['domain', 'application', 'adapters', 'composition'].forEach(dir => {
  check(failures, !exists(file(dir)), 'workspace service package stays contract/client only', dir);
});

const rootFiles = filesUnder(root).filter(item => item.startsWith(`${root}/`) && item.slice(root.length + 1).split('/').length === 1);
const allowedRootFiles = [
  file('index.ts'),
  file('client.ts'),
  file('package.json'),
  file('tsconfig.json'),
];
check(
  failures,
  rootFiles.every(item => allowedRootFiles.includes(item)),
  'workspace service root exposes contract/client entry files only',
  rootFiles.join(', '),
);

check(
  failures,
  !/features[/']|adapters[/']|@nestjs/.test(read(file('index.ts'))),
  'workspace contract index stays transport-light',
  file('index.ts'),
);

if (failures.length) {
  console.error(`Workspace contracts fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Workspace contracts fitness passed');
}
