#!/usr/bin/env node

import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import {
  loadBundle,
  readTextIfExists,
  receiptName,
  reconcileFile,
  renderOperatingContract,
  sha256,
  stableJson,
  targetPath,
  writeFileAtomic,
} from './common.mjs';

function usage() {
  return `Usage: node config/codex-home/scripts/install.mjs [options]

Options:
  --repo-root <path>          Canonical collab-mono checkout (default: current directory)
  --codex-home <path>         Target Codex home (default: CODEX_HOME or ~/.codex)
  --apply                     Apply the plan; without this flag the command is read-only
  --with-orca-hooks           Install the optional Orca hooks payload
  --install-integrations      Reconcile declared plugins and MCP server definitions
  --json                      Emit JSON
  --help                      Show this help
`;
}

export function parseArgs(argv) {
  const options = {
    repositoryRoot: process.cwd(),
    codexHome: process.env.CODEX_HOME || resolve(homedir(), '.codex'),
    apply: false,
    withOrcaHooks: false,
    installIntegrations: false,
    json: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--repo-root' || argument === '--codex-home') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) throw new Error(`${argument} requires a path`);
      if (argument === '--repo-root') options.repositoryRoot = value;
      else options.codexHome = value;
      index += 1;
    } else if (argument === '--apply') options.apply = true;
    else if (argument === '--with-orca-hooks') options.withOrcaHooks = true;
    else if (argument === '--install-integrations') options.installIntegrations = true;
    else if (argument === '--json') options.json = true;
    else if (argument === '--help') options.help = true;
    else throw new Error(`unknown option: ${argument}`);
  }
  options.repositoryRoot = resolve(options.repositoryRoot);
  options.codexHome = resolve(options.codexHome);
  return options;
}

function sourceRevision(repositoryRoot) {
  const result = spawnSync('git', ['-C', repositoryRoot, 'rev-parse', 'HEAD'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  return result.status === 0 ? result.stdout.trim() : 'unavailable';
}

function tomlSection(config, header) {
  const lines = config.split('\n');
  const start = lines.findIndex(line => header.test(line));
  if (start === -1) return null;
  const section = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\s*\[/.test(line)) break;
    section.push(line);
  }
  return section.join('\n');
}

function hasPlugin(config, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const body = tomlSection(
    config,
    new RegExp(`^\\s*\\[plugins\\.(?:"${escaped}"|${escaped})\\]\\s*$`),
  );
  return body !== null && /^\s*enabled\s*=\s*true\s*(?:#.*)?$/m.test(body);
}

function mcpServer(config, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const section = tomlSection(config, new RegExp(`^\\s*\\[mcp_servers\\.${escaped}\\]\\s*$`));
  if (section === null) return null;
  return section.match(/^\s*url\s*=\s*["']([^"']+)["']/m)?.[1] ?? 'non-url';
}

function runCodex(codexHome, args) {
  const result = spawnSync('codex', args, {
    env: { ...process.env, CODEX_HOME: codexHome },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 1024 * 1024,
  });
  if (result.error?.code === 'ENOENT') throw new Error('codex CLI was not found on PATH');
  if (result.status !== 0) {
    throw new Error(`codex ${args.slice(0, 2).join(' ')} failed with status ${result.status}`);
  }
}

async function reconcileIntegrations(bundle, codexHome, apply) {
  if (!apply) {
    return {
      state: 'planned',
      plugins: bundle.manifest.integrations.plugins,
      mcpServers: bundle.manifest.integrations.mcpServers.map(server => server.name),
    };
  }

  const configPath = targetPath(codexHome, 'config.toml');
  const originalConfig = await readTextIfExists(configPath);
  let config = originalConfig ?? '';
  let configBackupPath = null;
  const ensureConfigBackup = async () => {
    if (originalConfig === null || configBackupPath !== null) return;
    configBackupPath = `${configPath}.backup.${sha256(originalConfig).slice(0, 12)}`;
    if ((await readTextIfExists(configBackupPath)) === null) {
      await writeFileAtomic(configBackupPath, originalConfig);
    }
  };
  const plugins = [];
  for (const selector of bundle.manifest.integrations.plugins) {
    if (hasPlugin(config, selector)) {
      plugins.push({ selector, state: 'unchanged' });
      continue;
    }
    await ensureConfigBackup();
    runCodex(codexHome, ['plugin', 'add', selector, '--json']);
    plugins.push({ selector, state: 'installed' });
    config = (await readTextIfExists(targetPath(codexHome, 'config.toml'))) ?? config;
  }

  const mcpServers = [];
  for (const server of bundle.manifest.integrations.mcpServers) {
    const current = mcpServer(config, server.name);
    if (current === server.url) {
      mcpServers.push({ name: server.name, state: 'unchanged' });
      continue;
    }
    if (current !== null) {
      throw new Error(`MCP server ${server.name} already exists with a different transport`);
    }
    await ensureConfigBackup();
    runCodex(codexHome, ['mcp', 'add', server.name, '--url', server.url]);
    mcpServers.push({ name: server.name, state: 'installed' });
    config = (await readTextIfExists(targetPath(codexHome, 'config.toml'))) ?? config;
  }
  return { state: 'applied', plugins, mcpServers, configBackupPath };
}

export async function install(options) {
  const bundle = await loadBundle(options.repositoryRoot);
  const codexHome = resolve(options.codexHome);
  const managed = [
    {
      id: 'profile',
      path: targetPath(codexHome, bundle.manifest.profile.target),
      content: bundle.payloads.profile,
    },
    {
      id: 'operatingContract',
      path: targetPath(codexHome, bundle.manifest.operatingContract.target),
      content: renderOperatingContract(
        bundle.payloads.operatingContractTemplate,
        bundle.repositoryRoot,
      ),
    },
  ];
  if (options.withOrcaHooks) {
    managed.push({
      id: 'orcaHooks',
      path: targetPath(codexHome, bundle.manifest.optionalHooks.target),
      content: bundle.payloads.hooks,
    });
  }

  const fileResults = [];
  for (const entry of managed) {
    fileResults.push({
      id: entry.id,
      ...(await reconcileFile(entry.path, entry.content, { apply: options.apply })),
    });
  }

  const integrations = options.installIntegrations
    ? await reconcileIntegrations(bundle, codexHome, options.apply)
    : { state: 'not-requested' };

  const receipt = {
    schemaVersion: 'collab-codex-home-install-receipt/v1',
    packageVersion: bundle.manifest.packageVersion,
    profileName: bundle.manifest.profile.name,
    repositoryRoot: bundle.repositoryRoot,
    sourceRevision: sourceRevision(bundle.repositoryRoot),
    bundleDigest: bundle.bundleDigest,
    managedFiles: Object.fromEntries(
      managed.map(entry => [entry.id, { target: entry.path, digest: sha256(entry.content) }]),
    ),
    integrationsRequested: options.installIntegrations,
  };
  const receiptPath = targetPath(codexHome, receiptName);
  const receiptResult = await reconcileFile(receiptPath, stableJson(receipt), {
    apply: options.apply,
    backup: false,
  });
  fileResults.push({ id: 'receipt', ...receiptResult });

  return {
    schemaVersion: 'collab-codex-home-install-report/v1',
    mode: options.apply ? 'apply' : 'dry-run',
    codexHome,
    repositoryRoot: bundle.repositoryRoot,
    sourceRevision: receipt.sourceRevision,
    bundleDigest: bundle.bundleDigest,
    files: fileResults,
    integrations,
    notes: [
      'Authentication, sessions, history, databases, project trust, and hook trust state are never copied.',
      options.withOrcaHooks
        ? 'Orca hooks were selected; Codex may still require local trust confirmation.'
        : 'Orca hooks were not selected.',
    ],
  };
}

function renderHuman(report) {
  const changes = report.files.filter(file => file.state !== 'unchanged');
  const label = report.mode === 'apply' ? 'Applied' : 'Planned';
  return [
    `${label} Codex home configuration: ${report.codexHome}`,
    ...report.files.map(file => `- ${file.id}: ${file.state} (${file.path})`),
    `- integrations: ${report.integrations.state}`,
    `- changes: ${changes.length}`,
    ...report.notes.map(note => `- note: ${note}`),
  ].join('\n');
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    process.stdout.write(usage());
    return 0;
  }
  const report = await install(options);
  process.stdout.write(options.json ? stableJson(report) : `${renderHuman(report)}\n`);
  return 0;
}

if (pathToFileURL(process.argv[1] ?? '').href === import.meta.url) {
  main().then(
    code => {
      process.exitCode = code;
    },
    error => {
      process.stderr.write(`Codex home installation failed: ${error.message}\n`);
      process.exitCode = 1;
    },
  );
}
