#!/usr/bin/env node

import {
  check,
  checkRequiredFiles,
  moduleFile,
  read,
  sourceFilesUnder,
} from '../../../features/fitness/fitness-helpers.mjs';

const failures = [];
const file = path => moduleFile('service-plugin-catalog', path);

checkRequiredFiles(failures, [
  file('README.md'),
  file('index.ts'),
  file('engine.ts'),
  file('domain/plugin-catalog.ts'),
  file('application/use-cases/get-slot-plugin-map.ts'),
  file('application/ports/outbound/plugin-activation-reader.ts'),
  file('composition/create-plugin-catalog-service.ts'),
  file('adapters/inbound/grpc/plugin-catalog-grpc-adapter.ts'),
  file('adapters/inbound/grpc/plugin-catalog.proto'),
  file('client/plugin-catalog-grpc-client.ts'),
]);

sourceFilesUnder(file('domain')).forEach(file => {
  check(
    failures,
    !/adapters[/']|application[/']|@grpc|@nestjs|\bReact\b/.test(read(file)),
    'plugin catalog domain stays framework-independent',
    file,
  );
});

sourceFilesUnder(file('application')).forEach(file => {
  check(
    failures,
    !/adapters[/']|@grpc|@nestjs|\bReact\b/.test(read(file)),
    'plugin catalog application stays adapter-independent',
    file,
  );
});

check(
  failures,
  read(file('engine.ts')).includes('adapters/inbound/grpc'),
  'plugin catalog engine entry owns grpc adapter wiring',
  file('engine.ts'),
);
check(
  failures,
  !read(file('index.ts')).includes('adapters/'),
  'plugin catalog core index does not export adapters',
  file('index.ts'),
);

const moduleSources = sourceFilesUnder(file('')).filter(path => !path.includes('/dist/'));
moduleSources.forEach(path => {
  const content = read(path);
  check(
    failures,
    !/PluginSettingsSidecar|createPluginSettingsSidecar|plugin-settings-grpc-adapter|plugin-settings\.proto/.test(content),
    'plugin catalog source does not reintroduce legacy plugin-settings composition names',
    path,
  );
});

check(
  failures,
  !read(file('engine.ts')).includes('sidecar'),
  'plugin catalog engine avoids runtime-shape naming',
  file('engine.ts'),
);
check(
  failures,
  read(file('adapters/inbound/grpc/plugin-catalog.proto')).includes('package collab.plugin_catalog.v1;'),
  'plugin catalog proto uses collab.plugin_catalog.v1 package',
  file('adapters/inbound/grpc/plugin-catalog.proto'),
);
check(
  failures,
  read(file('adapters/inbound/grpc/plugin-catalog.proto')).includes('service PluginCatalogService'),
  'plugin catalog proto uses PluginCatalogService',
  file('adapters/inbound/grpc/plugin-catalog.proto'),
);

if (failures.length) {
  console.error(`Plugin catalog fitness failed (${failures.length})`);
  failures.forEach(({ rule, detail }) => console.error(`- ${rule}${detail ? `: ${detail}` : ''}`));
  process.exitCode = 1;
} else {
  console.log('Plugin catalog fitness passed');
}
