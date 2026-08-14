import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentFile = fileURLToPath(import.meta.url);
const packageRoot = path.resolve(path.dirname(currentFile), '..');
const workspaceRoot = path.resolve(packageRoot, '../../..');
const manifestRoot = path.join(packageRoot, 'adapters/outbound/static-registry/manifests');
const rootManifestPath = path.join(manifestRoot, 'manifest.json');
const outputPath = path.join(packageRoot, 'generated/tool-registry.generated.ts');

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function readSettings(settingsDir) {
  const entries = await readdir(settingsDir, { withFileTypes: true }).catch(() => []);
  return Promise.all(
    entries
      .filter(entry => entry.isFile() && entry.name.endsWith('.json'))
      .map(entry => readJson(path.join(settingsDir, entry.name))),
  );
}

async function main() {
  const root = await readJson(rootManifestPath);
  const tools = await Promise.all(
    root.tools.map(relativePath => readJson(path.join(manifestRoot, relativePath))),
  );
  const surfaces = await Promise.all(
    root.surfaces.map(relativePath => readJson(path.join(manifestRoot, relativePath))),
  );
  const bindings = root.bindings
    ? await readJson(path.join(manifestRoot, root.bindings))
    : { bindings: [] };
  const settings = root.settings ? await readSettings(path.join(manifestRoot, root.settings)) : [];
  const bundle = {
    schemaVersion: root.schemaVersion,
    tools,
    surfaces,
    bindings,
    ...(settings.length > 0 ? { settings: { settings } } : {}),
  };

  const source = [
    "import type { ToolManifestBundle } from '../domain/tool-manifest/index.js';",
    '',
    'export const GENERATED_TOOL_MANIFEST_BUNDLE: ToolManifestBundle = ',
    `${JSON.stringify(bundle, null, 2)};`,
    '',
  ].join('\n');

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, source, 'utf8');
  console.log(`Generated ${path.relative(workspaceRoot, outputPath)}`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
