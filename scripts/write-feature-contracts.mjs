import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import process from 'node:process';

const feature = process.argv[2];
if (!feature) {
  throw new Error('Feature name is required.');
}

const repositoryRoot = resolve(
  fileURLToPath(new URL('.', import.meta.url)),
  '..',
);
const featureRoot = resolve(repositoryRoot, 'features', feature);
const contractModule = await import(
  new URL(`file://${resolve(featureRoot, 'dist/contracts.js')}`).href
);

const factoryName = feature === 'team'
  ? 'createTeamInboundJsonSchemas'
  : feature === 'workspace'
    ? 'createWorkspaceInboundJsonSchemas'
    : undefined;

if (!factoryName || typeof contractModule[factoryName] !== 'function') {
  throw new Error(`Contract schema factory not found for feature: ${feature}`);
}

const outputDirectory = resolve(featureRoot, 'dist/contracts');
await mkdir(outputDirectory, { recursive: true });
await writeFile(
  resolve(outputDirectory, 'inbound.schema.json'),
  `${JSON.stringify(contractModule[factoryName](), null, 2)}\n`,
  'utf8',
);
