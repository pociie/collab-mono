import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import process from 'node:process';
import { moduleBoundary } from '../module-boundary-map.mjs';

const feature = process.argv[2];
if (!feature) {
  throw new Error('Feature boundary key is required.');
}

const repositoryRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), '..', '..', '..');
const boundary = moduleBoundary(feature);
if (boundary.layer !== 'feature' || !boundary.contractSchemaFactory) {
  throw new Error(`Contract schema factory not found for feature boundary: ${feature}`);
}

const featureRoot = resolve(repositoryRoot, boundary.currentPath);
const contractModule = await import(
  new URL(`file://${resolve(featureRoot, 'dist/contracts.js')}`).href
);

const factoryName = boundary.contractSchemaFactory;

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
