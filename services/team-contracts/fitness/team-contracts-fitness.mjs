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
const root = modulePath('team-contracts');
const file = path => moduleFile('team-contracts', path);

checkRequiredFiles(failures, [
  file('index.ts'),
  file('client.ts'),
  file('client/team-service-client.ts'),
  file('contracts/agent-settings.ts'),
  file('contracts/team-navigation.ts'),
]);

['domain', 'application', 'adapters', 'composition'].forEach(dir => {
  check(failures, !exists(file(dir)), 'team service package stays contract/client only', dir);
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
  'team service root exposes contract/client entry files only',
  rootFiles.join(', '),
);

check(
  failures,
  !/features[/']|adapters[/']|@nestjs/.test(read(file('index.ts'))),
  'team contract index stays transport-light',
  file('index.ts'),
);

if (failures.length) {
  console.error(`Team contracts fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Team contracts fitness passed');
}
