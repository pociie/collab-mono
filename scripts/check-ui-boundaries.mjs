import { access, readFile, readdir } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';
import process from 'node:process';

const root = process.cwd();
const violations = [];

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function filesUnder(directory) {
  if (!await exists(directory)) return [];
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(path) : [path];
  }));
  return files.flat();
}

async function sourceFilesUnder(directory) {
  return (await filesUnder(directory)).filter(file =>
    ['.ts', '.tsx', '.js', '.jsx'].includes(extname(file)),
  );
}

async function checkSources(directory, label, patterns) {
  for (const file of await sourceFilesUnder(join(root, directory))) {
    const source = await readFile(file, 'utf8');
    for (const [pattern, message] of patterns) {
      if (pattern.test(source)) {
        violations.push(`${label}: ${relative(root, file)} ${message}`);
      }
    }
  }
}

for (const feature of ['team', 'workspace']) {
  await checkSources(`features/${feature}/domain`, 'Domain boundary', [
    [/\bfrom\s+['"]react(?:\/[^'"]*)?['"]/, 'imports React'],
    [/@collab\/service-/, 'imports a service contract'],
    [/@nestjs|@dapr|@vitejs/, 'imports a runtime framework'],
  ]);

  await checkSources(`features/${feature}/application`, 'Application boundary', [
    [/\bfrom\s+['"]react(?:\/[^'"]*)?['"]/, 'imports React'],
    [/@collab\/service-/, 'imports a service contract'],
    [/\bfrom\s+['"][^'"]*adapters\//, 'imports an adapter'],
    [/@nestjs|@dapr|@vitejs/, 'imports a runtime framework'],
  ]);

  await checkSources(`features/${feature}/adapters/inbound/rsc`, 'RSC boundary', [
    [/@collab\/service-/, 'imports a concrete service client'],
    [/\bfetch\s*\(/, 'calls fetch directly instead of an injected reader'],
    [/\bprocess\.env\b/, 'reads runtime environment directly'],
  ]);

  const packageJson = JSON.parse(
    await readFile(join(root, `features/${feature}/package.json`), 'utf8'),
  );
  for (const entry of [
    '.',
    './runtime',
    './react',
    './rsc',
    './contracts',
    './testing',
  ]) {
    if (!packageJson.exports?.[entry]) {
      violations.push(
        `Package boundary: features/${feature}/package.json misses export ${entry}`,
      );
    }
  }

  if (packageJson.dependencies?.[`@collab/service-${feature}`]) {
    violations.push(
      `Dependency boundary: @collab/feature-${feature} depends on @collab/service-${feature}`,
    );
  }
}

for (const directory of [
  'features/team/adapters/inbound/react',
  'features/workspace/adapters/inbound/react',
]) {
  for (const file of await sourceFilesUnder(join(root, directory))) {
    if (!file.endsWith('.tsx') && !file.endsWith('.ts')) {
      violations.push(`React capsule contains unsupported source: ${relative(root, file)}`);
    }
  }
}

if (violations.length > 0) {
  console.error(violations.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Feature capsule and inbound contract boundaries are valid.');
}
