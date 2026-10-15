#!/usr/bin/env node

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const pluginsRoot = resolve(projectRoot, 'artifacts/plugins');
const sourceRoots = [resolve(projectRoot, 'apps'), resolve(projectRoot, 'config')];
const ignoredDirectoryNames = new Set(['.turbo', 'coverage', 'dist', 'node_modules']);
const sourceExtensions = new Set([
  '.cjs',
  '.js',
  '.json',
  '.mjs',
  '.mts',
  '.toml',
  '.ts',
  '.tsx',
  '.yaml',
  '.yml',
]);
const requiredSurfaces = new Map([
  ['codex_plugin_host', ['manifest', 'validated_local']],
  ['codex_sdk', ['host_runtime', 'runtime_probe_required']],
  ['codex_app_server', ['host_runtime', 'runtime_probe_required']],
]);
const requiredContext = [
  'host_policy',
  'plugin_installation_state',
  'repository_revision',
  'repository_root',
];

export function validatePackage({ packageRoot, descriptor, manifest, rubric }) {
  const issues = [];
  const packageName = packageRoot.split('/').at(-1);
  const compatibility = descriptor.consumerCompatibility;
  const codexProjection = (descriptor.hostProjections ?? []).filter(item => item.host === 'codex');

  if (!compatibility || typeof compatibility !== 'object') {
    return [`${packageRoot}: consumerCompatibility is required`];
  }
  if (compatibility.contract !== 'codex-plugin-consumer/v1')
    issues.push(`${packageRoot}: unsupported consumer compatibility contract`);
  if (compatibility.portability !== 'repository_bound')
    issues.push(`${packageRoot}: current source-tree packages must be repository_bound`);
  if (descriptor.supplyChain?.distribution !== 'source_tree')
    issues.push(`${packageRoot}: repository_bound compatibility requires source_tree distribution`);
  if (compatibility.codexPackageName !== packageName)
    issues.push(`${packageRoot}: compatibility Codex package name must match the package directory`);
  if (manifest?.name !== packageName)
    issues.push(`${packageRoot}: Codex manifest name must match the package directory`);
  if (manifest?.version !== descriptor.version)
    issues.push(`${packageRoot}: Codex manifest and descriptor versions must match exactly`);
  if (compatibility.versionAlignment !== 'exact')
    issues.push(`${packageRoot}: consumer version alignment must be exact`);

  if (codexProjection.length !== 1)
    issues.push(`${packageRoot}: exactly one Codex host projection is required`);
  const projection = codexProjection[0];
  if (projection && compatibility.manifestRef !== projection.manifestRef)
    issues.push(`${packageRoot}: compatibility manifestRef must match the Codex host projection`);

  if (compatibility.configurationOwner !== 'consumer_host')
    issues.push(`${packageRoot}: Plugin installation and configuration must remain consumer-owned`);
  if (compatibility.experimentalManagementApi !== 'not_required')
    issues.push(`${packageRoot}: compatibility must not require experimental Plugin management APIs`);
  if (compatibility.descriptorConsumption !== 'governance_only')
    issues.push(`${packageRoot}: artifact-plugin.json is not an external Codex manifest`);
  if (compatibility.referenceOnlyTools !== 'not_callable')
    issues.push(`${packageRoot}: reference-only Tools must remain non-callable`);
  if (compatibility.bindingEffect !== 'none')
    issues.push(`${packageRoot}: compatibility declarations must not create bindings or authority`);

  const compatibilityCriterion = rubric?.mandatoryCriteria?.find(
    criterion => criterion.id === 'codex_consumer_compatibility',
  );
  if (!compatibilityCriterion || compatibilityCriterion.failureDisposition !== 'reject')
    issues.push(`${packageRoot}: use rubric must reject Codex consumer compatibility failure`);
  if (!rubric?.improvementTriggers?.includes('codex_consumer_surface_drift'))
    issues.push(`${packageRoot}: use rubric must route Codex consumer surface drift to improvement`);
  if (
    !rubric?.prohibitedInferences?.includes(
      'codex_sdk_or_app_server_means_plugin_management_api_is_stable',
    )
  )
    issues.push(`${packageRoot}: use rubric must prohibit experimental API stability inference`);

  const observedContext = [...(compatibility.requiredContext ?? [])].sort();
  if (JSON.stringify(observedContext) !== JSON.stringify(requiredContext))
    issues.push(`${packageRoot}: repository-bound requiredContext is incomplete or has unknown values`);

  const observedSurfaces = new Map();
  for (const surface of compatibility.supportedSurfaces ?? []) {
    if (observedSurfaces.has(surface.surface)) {
      issues.push(`${packageRoot}: duplicate consumer surface ${surface.surface}`);
      continue;
    }
    observedSurfaces.set(surface.surface, [surface.integrationMode, surface.status]);
  }
  for (const [surface, expected] of requiredSurfaces) {
    if (JSON.stringify(observedSurfaces.get(surface)) !== JSON.stringify(expected))
      issues.push(`${packageRoot}: consumer surface ${surface} has an incompatible mode or status`);
  }
  for (const surface of observedSurfaces.keys())
    if (!requiredSurfaces.has(surface))
      issues.push(`${packageRoot}: unknown consumer surface ${surface}`);

  if (!manifest || typeof manifest !== 'object') return [...new Set(issues)].sort();
  if (manifest.skills !== './skills/')
    issues.push(`${packageRoot}: Codex Skill exposure requires skills ./skills/`);
  validateManifestPath(issues, packageRoot, manifest.skills, 'skills');
  validateOptionalManifestPath(issues, packageRoot, manifest.mcpServers, '.mcp.json', 'mcpServers');
  validateOptionalManifestPath(issues, packageRoot, manifest.apps, '.app.json', 'apps');

  const prompts = manifest.interface?.defaultPrompt;
  if (!Array.isArray(prompts) || prompts.length === 0 || prompts.length > 3)
    issues.push(`${packageRoot}: interface.defaultPrompt must be an array of one to three strings`);
  else
    for (const prompt of prompts)
      if (typeof prompt !== 'string' || prompt.length === 0 || prompt.length > 128)
        issues.push(`${packageRoot}: every defaultPrompt must contain 1-128 characters`);

  const exposedKinds = new Set(projection?.exposedCapabilityKinds ?? []);
  const actualKinds = new Set(['skill']);
  if (manifest.mcpServers !== undefined) actualKinds.add('mcp');
  if (manifest.apps !== undefined) actualKinds.add('app');
  for (const kind of actualKinds)
    if (!exposedKinds.has(kind))
      issues.push(`${packageRoot}: Codex manifest exposes ${kind} but host projection does not`);
  for (const kind of exposedKinds)
    if (!actualKinds.has(kind))
      issues.push(`${packageRoot}: host projection claims ${kind} without a manifest component`);
  if (exposedKinds.has('tool'))
    issues.push(`${packageRoot}: repository Tool refs cannot be exposed as native Codex Tools`);
  for (const kind of projection?.referenceOnlyCapabilityKinds ?? [])
    if (exposedKinds.has(kind))
      issues.push(`${packageRoot}: ${kind} cannot be both exposed and reference-only`);

  return [...new Set(issues)].sort();
}

function validateManifestPath(issues, packageRoot, value, label) {
  if (typeof value !== 'string' || !value.startsWith('./')) {
    issues.push(`${packageRoot}: manifest ${label} path must start with ./`);
    return;
  }
  const absolutePackageRoot = resolve(projectRoot, packageRoot);
  const target = resolve(absolutePackageRoot, value);
  if (target !== absolutePackageRoot && !target.startsWith(`${absolutePackageRoot}${sep}`)) {
    issues.push(`${packageRoot}: manifest ${label} path escapes the Plugin package`);
    return;
  }
  if (!existsSync(target)) issues.push(`${packageRoot}: manifest ${label} path does not exist`);
}

function validateOptionalManifestPath(issues, packageRoot, value, expected, label) {
  const companion = resolve(projectRoot, packageRoot, expected);
  if (value === undefined) {
    if (existsSync(companion))
      issues.push(`${packageRoot}: ${expected} exists but manifest ${label} is not declared`);
    return;
  }
  if (typeof value !== 'string' || value !== `./${expected}`) {
    issues.push(`${packageRoot}: manifest ${label} must point to ./${expected}`);
    return;
  }
  validateManifestPath(issues, packageRoot, value, label);
}

export function validateConsumerSources(entries) {
  const issues = [];
  const forbidden = ['artifacts/plugins', '.codex-plugin/plugin.json', 'artifact-plugin.json'];
  for (const entry of entries)
    for (const token of forbidden)
      if (entry.source.includes(token))
        issues.push(
          `${entry.ref}: application/configuration source must use a Codex host adapter instead of ${token}`,
        );
  return [...new Set(issues)].sort();
}

function discoverPackages() {
  const result = [];
  for (const domain of readdirSync(pluginsRoot, { withFileTypes: true })) {
    if (!domain.isDirectory()) continue;
    const domainRoot = resolve(pluginsRoot, domain.name);
    for (const plugin of readdirSync(domainRoot, { withFileTypes: true })) {
      if (!plugin.isDirectory()) continue;
      const packageRoot = resolve(domainRoot, plugin.name);
      const descriptorPath = resolve(packageRoot, 'artifact-plugin.json');
      if (!existsSync(descriptorPath)) continue;
      const packageRef = relative(projectRoot, packageRoot).replaceAll('\\', '/');
      const descriptor = JSON.parse(readFileSync(descriptorPath, 'utf8'));
      const manifestRef = descriptor.consumerCompatibility?.manifestRef;
      const manifestPath = typeof manifestRef === 'string' ? resolve(projectRoot, manifestRef) : null;
      const manifest = manifestPath && existsSync(manifestPath)
        ? JSON.parse(readFileSync(manifestPath, 'utf8'))
        : null;
      const rubricRef = descriptor.qualification?.rubricRef;
      const rubricPath = typeof rubricRef === 'string' ? resolve(projectRoot, rubricRef) : null;
      const rubric = rubricPath && existsSync(rubricPath)
        ? JSON.parse(readFileSync(rubricPath, 'utf8'))
        : null;
      result.push({ packageRoot: packageRef, descriptor, manifest, rubric });
    }
  }
  return result.sort((left, right) => left.packageRoot.localeCompare(right.packageRoot));
}

function collectConsumerSources() {
  const entries = [];
  for (const root of sourceRoots) visit(root, entries);
  return entries;
}

function visit(current, entries) {
  if (!existsSync(current)) return;
  for (const entry of readdirSync(current, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectoryNames.has(entry.name)) continue;
    const target = resolve(current, entry.name);
    if (entry.isDirectory()) visit(target, entries);
    else if (entry.isFile() && sourceExtensions.has(extension(entry.name)))
      entries.push({
        ref: relative(projectRoot, target).replaceAll('\\', '/'),
        source: readFileSync(target, 'utf8'),
      });
  }
}

function extension(name) {
  const index = name.lastIndexOf('.');
  return index === -1 ? '' : name.slice(index);
}

function main() {
  const packages = discoverPackages();
  const issues = packages.flatMap(validatePackage);
  issues.push(...validateConsumerSources(collectConsumerSources()));
  const result = { ok: issues.length === 0, packageCount: packages.length, issues: issues.sort() };
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (result.ok)
    console.log(`Codex Plugin consumer compatibility passed (${packages.length} packages)`);
  else for (const issue of result.issues) console.error(`[codex plugin compatibility] ${issue}`);
  process.exitCode = result.ok ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
