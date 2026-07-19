#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadTarget, parseOptions } from '../local-smoke/local-service-common.mjs';

const PLUGINS_DIR = 'apps/plugins';
const RSC_REGISTRIES = [
  {
    serviceId: 'workspace.rsc',
    path: 'apps/components/generic-sub-domain/board/adapters/inbound/rsc/plugins/plugin-registry.ts',
  },
  {
    serviceId: 'report.rsc',
    path: 'apps/components/generic-sub-domain/reporting/rsc/plugin-registry.ts',
  },
];

function add(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence });
}

function render(findings) {
  const rank = { blocker: 3, warn: 2, pass: 1 };
  for (const finding of [...findings].sort((a, b) => rank[b.status] - rank[a.status])) {
    console.log(`${finding.status.toUpperCase().padEnd(7)} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence) {
      console.log(`        - ${evidence}`);
    }
  }
}

function readStringProp(source, propName) {
  const match = source.match(new RegExp(`\\b${propName}\\s*:\\s*['"]([^'"]+)['"]`));
  return match?.[1] ?? null;
}

function readArrayProp(source, propName) {
  const match = source.match(new RegExp(`\\b${propName}\\s*:\\s*\\[([^\\]]*)\\]`));
  if (!match) return null;
  return [...match[1].matchAll(/['"]([^'"]+)['"]/g)].map(item => item[1]);
}

function hasObjectProp(source, propName) {
  return new RegExp(`\\b${propName}\\s*:`).test(source);
}

function parseRegistryIds(source) {
  return [...source.matchAll(/id\s*===\s*['"]([^'"]+)['"]/g)].map(match => match[1]);
}

function manifestExportName(pluginId) {
  return `${pluginId
    .split('-')
    .map((part, index) => (index === 0 ? part : `${part[0]?.toUpperCase() ?? ''}${part.slice(1)}`))
    .join('')}Manifest`;
}

async function readPluginManifests(findings) {
  if (!existsSync(PLUGINS_DIR)) {
    add(findings, 'blocker', 'plugins:directory', 'plugins directory is missing.');
    return [];
  }

  const entries = await readdir(PLUGINS_DIR, { withFileTypes: true });
  const pluginDirs = entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort();
  const manifests = [];

  for (const pluginDir of pluginDirs) {
    const manifestPath = path.join(PLUGINS_DIR, pluginDir, 'manifest.ts');
    if (!existsSync(manifestPath)) {
      add(
        findings,
        'blocker',
        `plugin:${pluginDir}:manifest-file`,
        'Plugin directory has no manifest.ts file.',
        [manifestPath],
      );
      continue;
    }

    const source = await readFile(manifestPath, 'utf8');
    const manifest = {
      dir: pluginDir,
      path: manifestPath,
      source,
      exportName: source.match(/export\s+const\s+([A-Za-z0-9_]+Manifest)\b/)?.[1] ?? null,
      id: readStringProp(source, 'id'),
      name: readStringProp(source, 'name'),
      version: readStringProp(source, 'version'),
      compatibleSlots: readArrayProp(source, 'compatibleSlots'),
      requiredService: readStringProp(source, 'requiredService'),
      serviceId: readStringProp(source, 'serviceId'),
      dependencies: readArrayProp(source, 'dependencies'),
      hasServiceInterface: hasObjectProp(source, 'serviceInterface'),
      hasConfigSchema: hasObjectProp(source, 'configSchema'),
    };
    manifests.push(manifest);
  }

  return manifests;
}

function validateManifestShape(findings, manifests) {
  const ids = new Set();

  for (const manifest of manifests) {
    const requiredStringProps = ['id', 'name', 'version', 'requiredService'];
    for (const prop of requiredStringProps) {
      if (manifest[prop]) continue;
      add(
        findings,
        'blocker',
        `plugin:${manifest.dir}:manifest:${prop}`,
        `Plugin manifest is missing string property: ${prop}.`,
        [manifest.path],
      );
    }

    if (manifest.id !== manifest.dir) {
      add(
        findings,
        'blocker',
        `plugin:${manifest.dir}:manifest:id`,
        'Plugin manifest id must match the plugin directory name.',
        [`id=${manifest.id ?? '<missing>'}`],
      );
    }

    if (manifest.id) {
      if (ids.has(manifest.id)) {
        add(
          findings,
          'blocker',
          `plugin:${manifest.id}:manifest:unique-id`,
          'Plugin manifest id is duplicated.',
        );
      }
      ids.add(manifest.id);
    }

    if (manifest.exportName !== manifestExportName(manifest.dir)) {
      add(
        findings,
        'blocker',
        `plugin:${manifest.dir}:manifest:export`,
        'Plugin manifest export name must match the plugin id.',
        [
          `expected=${manifestExportName(manifest.dir)}`,
          `actual=${manifest.exportName ?? '<missing>'}`,
        ],
      );
    }

    if (!Array.isArray(manifest.compatibleSlots) || manifest.compatibleSlots.length === 0) {
      add(
        findings,
        'blocker',
        `plugin:${manifest.dir}:manifest:compatible-slots`,
        'Plugin manifest must declare at least one compatible slot.',
        [manifest.path],
      );
    }

    if (!Array.isArray(manifest.dependencies)) {
      add(
        findings,
        'blocker',
        `plugin:${manifest.dir}:manifest:dependencies`,
        'Plugin manifest dependencies must be an array.',
        [manifest.path],
      );
    }

    if (!manifest.hasServiceInterface || manifest.serviceId !== manifest.requiredService) {
      add(
        findings,
        'blocker',
        `plugin:${manifest.dir}:manifest:service-interface`,
        'Plugin manifest serviceInterface.serviceId must match requiredService.',
        [
          `requiredService=${manifest.requiredService ?? '<missing>'}`,
          `serviceId=${manifest.serviceId ?? '<missing>'}`,
        ],
      );
    }

    if (!manifest.hasConfigSchema) {
      add(
        findings,
        'blocker',
        `plugin:${manifest.dir}:manifest:config-schema`,
        'Plugin manifest must declare configSchema, even when empty.',
        [manifest.path],
      );
    }

    const indexPath = path.join(PLUGINS_DIR, manifest.dir, 'index.ts');
    if (!existsSync(indexPath)) {
      add(findings, 'blocker', `plugin:${manifest.dir}:index`, 'Plugin index.ts is missing.', [
        indexPath,
      ]);
      continue;
    }

    const indexSource = existsSync(indexPath) ? readFileSyncText(indexPath) : '';
    if (!new RegExp(`\\b${manifest.exportName}\\b`).test(indexSource)) {
      add(
        findings,
        'blocker',
        `plugin:${manifest.dir}:index:manifest-export`,
        'Plugin index.ts must export the manifest for registry validation and tooling.',
        [indexPath, `export=${manifest.exportName ?? '<missing>'}`],
      );
    }
  }
}

function readFileSyncText(filePath) {
  return existsSync(filePath) ? readFileSync(filePath, 'utf8') : '';
}

function validateDependencies(findings, manifests) {
  const ids = new Set(manifests.map(manifest => manifest.id).filter(Boolean));
  for (const manifest of manifests) {
    for (const dependency of manifest.dependencies ?? []) {
      if (ids.has(dependency)) continue;
      add(
        findings,
        'blocker',
        `plugin:${manifest.dir}:dependency:${dependency}`,
        'Plugin manifest dependency does not reference a known plugin id.',
        [`dependency=${dependency}`],
      );
    }
  }
}

async function validateRegistries(findings, manifests) {
  const manifestById = new Map(manifests.map(manifest => [manifest.id, manifest]));
  const registryIdsByService = new Map();

  for (const registry of RSC_REGISTRIES) {
    if (!existsSync(registry.path)) {
      add(
        findings,
        'blocker',
        `plugin-registry:${registry.serviceId}:file`,
        'RSC plugin registry file is missing.',
        [registry.path],
      );
      continue;
    }

    const source = await readFile(registry.path, 'utf8');
    const registryIds = parseRegistryIds(source);
    registryIdsByService.set(registry.serviceId, registryIds);

    for (const pluginId of registryIds) {
      const manifest = manifestById.get(pluginId);
      if (!manifest) {
        add(
          findings,
          'blocker',
          `plugin-registry:${registry.serviceId}:${pluginId}`,
          'RSC registry references a plugin with no manifest.',
          [registry.path],
        );
        continue;
      }

      if (manifest.requiredService !== registry.serviceId) {
        add(
          findings,
          'blocker',
          `plugin-registry:${registry.serviceId}:${pluginId}:service`,
          'RSC registry service does not match plugin manifest requiredService.',
          [`requiredService=${manifest.requiredService}`],
        );
      }

      const pluginPath = path.join(PLUGINS_DIR, pluginId, 'plugin.ts');
      if (!existsSync(pluginPath)) {
        add(
          findings,
          'blocker',
          `plugin-registry:${registry.serviceId}:${pluginId}:implementation`,
          'RSC registry plugin must have plugin.ts implementation.',
          [pluginPath],
        );
      }
    }
  }

  for (const manifest of manifests) {
    const registryIds = registryIdsByService.get(manifest.requiredService);
    if (!registryIds) {
      add(
        findings,
        'pass',
        `plugin:${manifest.id}:registry:non-rsc`,
        'Plugin manifest is not bound to a known RSC registry and remains manifest-only.',
        [`requiredService=${manifest.requiredService}`],
      );
      continue;
    }

    add(
      findings,
      registryIds.includes(manifest.id) ? 'pass' : 'blocker',
      `plugin:${manifest.id}:registry`,
      registryIds.includes(manifest.id)
        ? 'Plugin manifest is registered in the matching RSC registry.'
        : 'Plugin manifest targets an RSC service but is missing from the matching registry.',
      [`requiredService=${manifest.requiredService}`],
    );
  }
}

async function validateDeployTargetExclusion(findings, manifests) {
  const target = await loadTarget('macbook-local');
  const pluginPackages = new Set(manifests.map(manifest => `@collab/plugin-${manifest.id}`));
  const servicePlugins = target.services
    .filter(service => pluginPackages.has(service.package))
    .map(service => `${service.id}:${service.package}`);

  add(
    findings,
    servicePlugins.length === 0 ? 'pass' : 'blocker',
    'deploy-target:plugins:excluded',
    servicePlugins.length === 0
      ? 'Plugins remain excluded from CD service profiles.'
      : 'Plugin package is incorrectly registered as a CD-managed service.',
    servicePlugins,
  );
}

function validateProcessOwnership(findings, manifests) {
  for (const manifest of manifests) {
    const packagePath = path.join(PLUGINS_DIR, manifest.dir, 'package.json');
    if (!existsSync(packagePath)) {
      add(
        findings,
        'pass',
        `plugin:${manifest.id}:process`,
        'Plugin has no package.json and owns no standalone process.',
      );
      continue;
    }

    const packageSource = readFileSyncText(packagePath);
    const ownsProcess =
      /"scripts"\s*:/.test(packageSource) && /"(dev|serve|start)"\s*:/.test(packageSource);
    add(
      findings,
      ownsProcess ? 'blocker' : 'pass',
      `plugin:${manifest.id}:process`,
      ownsProcess
        ? 'Plugin appears to own a long-running process but has no deploy target promotion contract.'
        : 'Plugin package does not declare a long-running process script.',
      [packagePath],
    );
  }
}

const options = parseOptions(process.argv.slice(2));
const outputJson = Boolean(options.json);
const strict = Boolean(options.strict);
const findings = [];
const manifests = await readPluginManifests(findings);

if (manifests.length > 0) {
  validateManifestShape(findings, manifests);
  validateDependencies(findings, manifests);
  await validateRegistries(findings, manifests);
  await validateDeployTargetExclusion(findings, manifests);
  validateProcessOwnership(findings, manifests);
  add(
    findings,
    'pass',
    'plugins:inventory',
    `Loaded ${manifests.length} plugin manifest(s).`,
    manifests.map(manifest => `${manifest.id}:${manifest.requiredService}`),
  );
}

const summary = {
  schemaVersion: 'collab-plugin-runtime-contract-validation/v1',
  ok: !findings.some(finding => finding.status === 'blocker'),
  blockers: findings.filter(finding => finding.status === 'blocker').length,
  warnings: findings.filter(finding => finding.status === 'warn').length,
  passes: findings.filter(finding => finding.status === 'pass').length,
  findings,
};

if (outputJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  render(findings);
}

if (strict && !summary.ok) {
  process.exit(1);
}
