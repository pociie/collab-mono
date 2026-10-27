import { createHash, randomUUID } from 'node:crypto';
import { chmod, lstat, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const receiptName = '.collab-codex-home-install.json';

const expectedManifestKeys = [
  'integrations',
  'operatingContract',
  'optionalHooks',
  'packageVersion',
  'privacyBoundary',
  'profile',
  'schemaVersion',
];

const secretPatterns = [
  { id: 'openai-api-key', pattern: /\bsk-[A-Za-z0-9_-]{16,}\b/ },
  { id: 'github-token', pattern: /\b(?:gh[pousr]_|github_pat_)[A-Za-z0-9_]{16,}\b/ },
  { id: 'private-key', pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  {
    id: 'assigned-credential',
    pattern: /\b(?:access_token|refresh_token|client_secret|api_key)\s*=\s*["'][^"']+["']/i,
  },
];

const nonPortablePatterns = [
  { id: 'absolute-user-path', pattern: /(?:^|[\s`"'])(?:\/Users\/|\/home\/|\/root\/)/m },
  { id: 'windows-user-path', pattern: /(?:^|[\s`"'])[A-Za-z]:\\Users\\/m },
  { id: 'project-trust-state', pattern: /^\s*\[projects\./m },
  { id: 'hook-trust-state', pattern: /^\s*\[hooks\.state\./m },
];

export function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

export function stableJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function assertExactKeys(value, expected, label) {
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  if (JSON.stringify(actual) !== JSON.stringify(wanted)) {
    throw new Error(`${label} has unexpected fields: ${actual.join(', ')}`);
  }
}

export function assertSafeRelativePath(value, label) {
  if (typeof value !== 'string' || value.length === 0 || isAbsolute(value)) {
    throw new Error(`${label} must be a non-empty relative path`);
  }
  const segments = value.replaceAll('\\', '/').split('/');
  if (segments.some(segment => segment === '' || segment === '.' || segment === '..')) {
    throw new Error(`${label} must not contain empty or traversal segments`);
  }
  return value;
}

export function assertContained(root, candidate, label) {
  const resolvedRoot = resolve(root);
  const resolvedCandidate = resolve(candidate);
  const offset = relative(resolvedRoot, resolvedCandidate);
  if (offset === '..' || offset.startsWith(`..${sep}`) || isAbsolute(offset)) {
    throw new Error(`${label} escapes ${resolvedRoot}`);
  }
  return resolvedCandidate;
}

export async function readTextIfExists(path) {
  try {
    const stat = await lstat(path);
    if (stat.isSymbolicLink()) {
      throw new Error(`refusing to follow symbolic link: ${path}`);
    }
    if (!stat.isFile()) {
      throw new Error(`expected a regular file: ${path}`);
    }
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

export async function loadBundle(repositoryRoot) {
  const resolvedRepositoryRoot = resolve(repositoryRoot);
  const manifestPath = resolve(packageRoot, 'manifest.json');
  const manifestSource = await readTextIfExists(manifestPath);
  if (manifestSource === null) throw new Error(`bundle manifest is missing: ${manifestPath}`);
  const manifest = JSON.parse(manifestSource);
  validateManifest(manifest);

  const profilePath = assertContained(
    packageRoot,
    resolve(packageRoot, assertSafeRelativePath(manifest.profile.source, 'profile.source')),
    'profile.source',
  );
  const contractPath = assertContained(
    resolvedRepositoryRoot,
    resolve(
      resolvedRepositoryRoot,
      assertSafeRelativePath(manifest.operatingContract.source, 'operatingContract.source'),
    ),
    'operatingContract.source',
  );
  const hooksPath = assertContained(
    packageRoot,
    resolve(
      packageRoot,
      assertSafeRelativePath(manifest.optionalHooks.source, 'optionalHooks.source'),
    ),
    'optionalHooks.source',
  );

  const [profile, operatingContractTemplate, hooks] = await Promise.all([
    readTextIfExists(profilePath),
    readTextIfExists(contractPath),
    readTextIfExists(hooksPath),
  ]);
  if (profile === null || operatingContractTemplate === null || hooks === null) {
    throw new Error('one or more declared portable payloads are missing');
  }

  const payloads = { profile, operatingContractTemplate, hooks };
  const findings = validatePortablePayloads(payloads);
  if (findings.length > 0) {
    throw new Error(`portable payload validation failed: ${findings.join(', ')}`);
  }
  JSON.parse(hooks);

  const bundleDigest = sha256(
    stableJson({
      manifest,
      payloadDigests: Object.fromEntries(
        Object.entries(payloads).map(([name, content]) => [name, sha256(content)]),
      ),
    }),
  );

  return {
    repositoryRoot: resolvedRepositoryRoot,
    manifest,
    payloads,
    bundleDigest,
  };
}

export function validateManifest(manifest) {
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error('manifest must be an object');
  }
  assertExactKeys(manifest, expectedManifestKeys, 'manifest');
  if (manifest.schemaVersion !== 'collab-codex-home/v1' || manifest.packageVersion !== 1) {
    throw new Error('unsupported Codex home manifest version');
  }
  if (manifest.profile?.name !== 'collab') throw new Error('profile.name must be collab');
  for (const [label, value] of [
    ['profile.target', manifest.profile?.target],
    ['operatingContract.target', manifest.operatingContract?.target],
    ['optionalHooks.target', manifest.optionalHooks?.target],
  ]) {
    assertSafeRelativePath(value, label);
    if (value.includes('/')) throw new Error(`${label} must target the Codex home root`);
  }
  if (
    !Array.isArray(manifest.operatingContract?.placeholders) ||
    !manifest.operatingContract.placeholders.includes('{{REPOSITORY_ROOT}}')
  ) {
    throw new Error('operating contract must declare {{REPOSITORY_ROOT}}');
  }
  if (!Array.isArray(manifest.integrations?.plugins)) {
    throw new Error('integrations.plugins must be an array');
  }
  if (
    manifest.integrations.plugins.some(
      selector =>
        typeof selector !== 'string' || !/^[a-z][a-z0-9-]*@[a-z][a-z0-9-]*$/.test(selector),
    ) ||
    new Set(manifest.integrations.plugins).size !== manifest.integrations.plugins.length
  ) {
    throw new Error('integrations.plugins must contain unique plugin@marketplace selectors');
  }
  if (!Array.isArray(manifest.integrations?.mcpServers)) {
    throw new Error('integrations.mcpServers must be an array');
  }
  const mcpNames = new Set();
  for (const server of manifest.integrations.mcpServers) {
    if (
      !server ||
      typeof server !== 'object' ||
      Array.isArray(server) ||
      JSON.stringify(Object.keys(server).sort()) !== JSON.stringify(['name', 'url']) ||
      typeof server.name !== 'string' ||
      !/^[A-Za-z][A-Za-z0-9_-]*$/.test(server.name) ||
      typeof server.url !== 'string' ||
      new URL(server.url).protocol !== 'https:' ||
      mcpNames.has(server.name)
    ) {
      throw new Error('integrations.mcpServers must contain unique HTTPS name/url records');
    }
    mcpNames.add(server.name);
  }
  if (!Array.isArray(manifest.privacyBoundary?.neverDistribute)) {
    throw new Error('privacyBoundary.neverDistribute must be an array');
  }
}

export function validatePortablePayloads(payloads) {
  const findings = [];
  for (const [name, content] of Object.entries(payloads)) {
    for (const { id, pattern } of [...secretPatterns, ...nonPortablePatterns]) {
      if (pattern.test(content)) findings.push(`${name}:${id}`);
    }
  }
  if (!payloads.operatingContractTemplate.includes('{{REPOSITORY_ROOT}}')) {
    findings.push('operatingContractTemplate:repository-root-placeholder-missing');
  }
  return findings.sort();
}

export function renderOperatingContract(template, repositoryRoot) {
  const rendered = template.replaceAll('{{REPOSITORY_ROOT}}', resolve(repositoryRoot));
  if (rendered.includes('{{REPOSITORY_ROOT}}')) {
    throw new Error('unresolved operating-contract placeholder');
  }
  return rendered;
}

export async function writeFileAtomic(path, content, mode = 0o600) {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  const temporary = resolve(dirname(path), `.${basename(path)}.${randomUUID()}.tmp`);
  try {
    await writeFile(temporary, content, { encoding: 'utf8', mode, flag: 'wx' });
    await chmod(temporary, mode);
    await rename(temporary, path);
  } catch (error) {
    await unlink(temporary).catch(() => {});
    throw error;
  }
}

export async function reconcileFile(path, content, { apply, backup = true } = {}) {
  const existing = await readTextIfExists(path);
  if (existing === content) {
    return { path, state: 'unchanged', backupPath: null };
  }
  const backupPath =
    existing !== null && backup ? `${path}.backup.${sha256(existing).slice(0, 12)}` : null;
  if (apply) {
    if (backupPath && (await readTextIfExists(backupPath)) === null) {
      await writeFileAtomic(backupPath, existing);
    }
    await writeFileAtomic(path, content);
  }
  return { path, state: existing === null ? 'create' : 'update', backupPath };
}

export function targetPath(codexHome, relativeTarget) {
  return assertContained(
    codexHome,
    resolve(codexHome, assertSafeRelativePath(relativeTarget, 'target path')),
    'target path',
  );
}
