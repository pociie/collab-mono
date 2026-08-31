#!/usr/bin/env node

import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  governancePolicyTools,
  governanceToolBinDir,
  governanceToolBinaryPath,
  governanceToolPathEnv,
  projectRoot,
  relativeToProject,
} from './governance-policy-tool-paths.mjs';

const DEFAULT_SCORECARD_VERSION = 'v5.5.0';
const DEFAULT_OPA_VERSION = 'v1.18.2';

const reportPath = resolve(projectRoot, '.tmp/governance/tool-installation-report.json');
const checkOnly = process.argv.includes('--check-only');
const strict = !process.argv.includes('--allow-missing');
const pathEnv = governanceToolPathEnv();
const toolByName = new Map(governancePolicyTools.map(tool => [tool.name, tool]));
const scorecardTool = toolByName.get('scorecard');
const opaTool = toolByName.get('opa');

const tools = [];

for (const tool of governancePolicyTools) {
  mkdirSync(governanceToolBinDir(tool.packageName), { recursive: true });
}

tools.push(await ensureScorecard());
tools.push(await ensureOpa());

const report = {
  ok: tools.every(tool => tool.ok),
  strict,
  checkOnly,
  toolRoot: 'governance/toolchain',
  binDirs: governancePolicyTools.map(tool =>
    relativeToProject(governanceToolBinDir(tool.packageName)),
  ),
  tools,
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

for (const tool of tools) {
  const suffix = tool.version ? ` (${tool.version})` : '';
  console.log(`[governance policy tools] ${tool.name}: ${tool.status}${suffix}`);
}

if (!report.ok && strict) {
  process.exitCode = 1;
}

async function ensureScorecard() {
  const version = process.env.GOVERNANCE_SCORECARD_VERSION ?? DEFAULT_SCORECARD_VERSION;
  const fixed = verifyFixedTool(scorecardTool, ['version']);
  const fixedVersion = scorecardVersion(fixed.stdout || fixed.stderr);
  if (fixed.ok && versionsMatch(fixedVersion, version)) {
    return fixedToolReport(scorecardTool, fixed, fixedVersion);
  }

  const existing = verifyCommand('scorecard', ['version']);
  if (checkOnly) {
    return missingTool(
      'scorecard',
      fixed.ok
        ? `fixed scorecard version ${fixedVersion} does not match required ${version}`
        : existing.ok
          ? `scorecard CLI is available on PATH (${existing.path}) but is not installed in governance/toolchain/openssf-scorecard/bin`
          : 'scorecard CLI is not installed in governance/toolchain/openssf-scorecard/bin',
      existing,
    );
  }

  try {
    const release = await scorecardRelease(version);
    const asset = selectScorecardAsset(release);
    if (!asset) {
      return failedTool(
        'scorecard',
        `no compatible OpenSSF Scorecard release asset found for ${process.platform}/${process.arch}`,
      );
    }

    const tmp = mkdtempSync(join(tmpdir(), 'collab-scorecard-'));
    const archivePath = join(tmp, asset.name);
    const archiveSha256 = await downloadFile(asset.browser_download_url, archivePath);
    const extracted = extractArchive(archivePath, tmp);
    const binary = findBinary(extracted, 'scorecard');
    if (!binary) {
      return failedTool('scorecard', `scorecard binary not found in release asset ${asset.name}`);
    }

    const target = governanceToolBinaryPath(scorecardTool);
    copyFileSync(binary, target);
    chmodSync(target, 0o755);
    rmSync(tmp, { recursive: true, force: true });

    const installed = verifyFixedTool(scorecardTool, ['version']);
    const installedVersion = scorecardVersion(installed.stdout || installed.stderr);
    const versionMatches = versionsMatch(installedVersion, version);
    return {
      name: 'scorecard',
      ok: installed.ok && versionMatches,
      status:
        installed.ok && versionMatches
          ? 'installed-governance-toolchain-bin'
          : 'installed-but-not-verified',
      path: installed.path ?? target,
      fixedPath: relativeToProject(target),
      version: installedVersion,
      installSource: asset.browser_download_url,
      release: release.tag_name,
      archiveSha256,
      checksumStatus: 'recorded-download-sha256',
      provenance: {
        sourceType: 'download',
        source: asset.browser_download_url,
        release: release.tag_name,
        sha256: archiveSha256,
        fixedPath: relativeToProject(target),
        verifiedCommand: installed.ok,
        checksumStatus: 'recorded-download-sha256',
      },
      error:
        installed.ok && !versionMatches
          ? `installed scorecard version ${installedVersion} does not match required ${version}`
          : installed.ok
            ? null
            : installed.stderr || installed.stdout,
    };
  } catch (error) {
    return failedTool('scorecard', error.message);
  }
}

async function ensureOpa() {
  const version = process.env.GOVERNANCE_OPA_VERSION ?? DEFAULT_OPA_VERSION;
  const fixed = verifyFixedTool(opaTool, ['version']);
  const fixedVersion = opaVersion(fixed.stdout);
  if (fixed.ok && versionsMatch(fixedVersion, version)) {
    return fixedToolReport(opaTool, fixed, fixedVersion);
  }

  const existing = verifyCommand('opa', ['version']);
  if (checkOnly) {
    return missingTool(
      'opa',
      fixed.ok
        ? `fixed OPA version ${fixedVersion} does not match required ${version}`
        : existing.ok
          ? `opa CLI is available on PATH (${existing.path}) but is not installed in governance/toolchain/opa/bin`
          : 'opa CLI is not installed in governance/toolchain/opa/bin',
      existing,
    );
  }

  const url = opaDownloadUrl(version);
  const target = governanceToolBinaryPath(opaTool);

  try {
    const binarySha256 = await downloadFile(url, target);
    chmodSync(target, 0o755);
    const installed = verifyFixedTool(opaTool, ['version']);
    const installedVersion = opaVersion(installed.stdout);
    const versionMatches = versionsMatch(installedVersion, version);
    return {
      name: 'opa',
      ok: installed.ok && versionMatches,
      status:
        installed.ok && versionMatches
          ? 'installed-governance-toolchain-bin'
          : 'installed-but-not-verified',
      path: installed.path ?? target,
      fixedPath: relativeToProject(target),
      version: installedVersion,
      installSource: url,
      binarySha256,
      checksumStatus: 'recorded-download-sha256',
      provenance: {
        sourceType: 'download',
        source: url,
        sha256: binarySha256,
        fixedPath: relativeToProject(target),
        verifiedCommand: installed.ok,
        checksumStatus: 'recorded-download-sha256',
      },
      error:
        installed.ok && !versionMatches
          ? `installed OPA version ${installedVersion} does not match required ${version}`
          : installed.ok
            ? null
            : installed.stderr || installed.stdout,
    };
  } catch (error) {
    return failedTool('opa', error.message);
  }
}

function verifyFixedTool(tool, args) {
  const commandPath = governanceToolBinaryPath(tool);
  if (!existsSync(commandPath)) {
    return { ok: false, path: commandPath, stdout: '', stderr: 'fixed binary missing' };
  }
  const result = spawnSync(commandPath, args, {
    cwd: projectRoot,
    env: { ...process.env, PATH: pathEnv },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return {
    ok: result.status === 0,
    path: commandPath,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  };
}

function verifyCommand(command, args) {
  const pathResult = spawnSync('sh', ['-lc', `command -v ${command}`], {
    cwd: projectRoot,
    env: { ...process.env, PATH: pathEnv },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const commandPath = pathResult.status === 0 ? pathResult.stdout.trim() : null;
  if (!commandPath) {
    return { ok: false, path: null, stdout: '', stderr: pathResult.stderr.trim() };
  }

  const result = spawnSync(commandPath, args, {
    cwd: projectRoot,
    env: { ...process.env, PATH: pathEnv },
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return {
    ok: result.status === 0,
    path: commandPath,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  };
}

function fixedToolReport(tool, verified, version) {
  return {
    name: tool.name,
    ok: true,
    status: 'available-governance-toolchain-bin',
    path: verified.path,
    fixedPath: relativeToProject(governanceToolBinaryPath(tool)),
    version,
    installSource: 'governance/toolchain',
    checksumStatus: 'not-verified-existing-governance-toolchain-binary',
    provenance: {
      sourceType: 'governance-toolchain-bin',
      source: relativeToProject(governanceToolBinaryPath(tool)),
      fixedPath: relativeToProject(governanceToolBinaryPath(tool)),
      verifiedCommand: true,
      checksumStatus: 'not-verified-existing-governance-toolchain-binary',
    },
  };
}

async function scorecardRelease(version) {
  const releaseUrl =
    version === 'latest'
      ? 'https://api.github.com/repos/ossf/scorecard/releases/latest'
      : `https://api.github.com/repos/ossf/scorecard/releases/tags/${version}`;
  const response = await fetch(releaseUrl, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'collab-governance-policy-tool-installer',
      ...(process.env.GITHUB_AUTH_TOKEN || process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_AUTH_TOKEN ?? process.env.GITHUB_TOKEN}` }
        : {}),
    },
  });
  if (!response.ok) {
    throw new Error(`OpenSSF Scorecard release lookup failed: ${response.status}`);
  }
  return response.json();
}

function selectScorecardAsset(release) {
  const platform =
    process.platform === 'darwin'
      ? 'darwin'
      : process.platform === 'linux'
        ? 'linux'
        : process.platform;
  const arch = process.arch === 'x64' ? 'amd64' : process.arch === 'arm64' ? 'arm64' : process.arch;
  const candidates = release.assets ?? [];
  return (
    candidates.find(asset => asset.name.includes(platform) && asset.name.includes(arch)) ??
    candidates.find(asset => asset.name.includes(platform))
  );
}

function opaDownloadUrl(version) {
  const osName =
    process.platform === 'darwin'
      ? 'darwin'
      : process.platform === 'linux'
        ? 'linux'
        : process.platform === 'win32'
          ? 'windows'
          : null;
  if (!osName) {
    throw new Error(`unsupported OPA platform: ${process.platform}`);
  }
  const arch = process.arch === 'x64' ? 'amd64' : process.arch === 'arm64' ? 'arm64' : null;
  if (!arch) {
    throw new Error(`unsupported OPA architecture: ${process.arch}`);
  }
  const suffix = process.platform === 'win32' ? '.exe' : '';
  return `https://openpolicyagent.org/downloads/${version}/opa_${osName}_${arch}${suffix}`;
}

async function downloadFile(url, targetPath) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'collab-governance-policy-tool-installer' },
    redirect: 'follow',
  });
  if (!response.ok) {
    throw new Error(`download failed for ${basename(targetPath)}: ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  writeFileSync(targetPath, buffer);
  return createHash('sha256').update(buffer).digest('hex');
}

function extractArchive(archivePath, destination) {
  if (archivePath.endsWith('.tar.gz') || archivePath.endsWith('.tgz')) {
    const result = spawnSync('tar', ['-xzf', archivePath, '-C', destination], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    if (result.status !== 0) {
      throw new Error(`tar extraction failed: ${result.stderr.trim() || result.stdout.trim()}`);
    }
    return destination;
  }
  if (archivePath.endsWith('.zip')) {
    const result = spawnSync('unzip', ['-q', archivePath, '-d', destination], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    if (result.status !== 0) {
      throw new Error(`zip extraction failed: ${result.stderr.trim() || result.stdout.trim()}`);
    }
    return destination;
  }
  throw new Error(`unsupported archive type: ${archivePath}`);
}

function findBinary(directory, name) {
  const result = spawnSync(
    'find',
    [directory, '-type', 'f', '-name', process.platform === 'win32' ? `${name}.exe` : name],
    {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  );
  return result.status === 0 ? result.stdout.trim().split('\n').find(Boolean) : null;
}

function firstLine(text) {
  return text?.split(/\r?\n/).find(Boolean) ?? null;
}

function scorecardVersion(text) {
  return text?.match(/^GitVersion:\s*(.+)$/m)?.[1] ?? firstLine(text);
}

function opaVersion(stdout) {
  return stdout?.match(/^Version:\s*(.+)$/m)?.[1] ?? firstLine(stdout);
}

function versionsMatch(actual, required) {
  const normalize = value => value?.trim().replace(/^v/, '') ?? null;
  return normalize(actual) === normalize(required);
}

function missingTool(name, error, fallback = null) {
  return {
    name,
    ok: false,
    status: 'missing',
    path: null,
    fixedPath: relativeToProject(governanceToolBinaryPath(toolByName.get(name))),
    version: null,
    installSource: null,
    checksumStatus: 'not-checked',
    fallbackPath: fallback?.ok ? fallback.path : null,
    provenance: {
      sourceType: 'missing',
      source: null,
      fixedPath: relativeToProject(governanceToolBinaryPath(toolByName.get(name))),
      verifiedCommand: false,
      checksumStatus: 'not-checked',
    },
    error,
  };
}

function failedTool(name, error) {
  return {
    name,
    ok: false,
    status: 'install-failed',
    path: null,
    fixedPath: relativeToProject(governanceToolBinaryPath(toolByName.get(name))),
    version: null,
    installSource: null,
    checksumStatus: 'not-verified-download-source',
    provenance: {
      sourceType: 'download',
      source: null,
      fixedPath: relativeToProject(governanceToolBinaryPath(toolByName.get(name))),
      verifiedCommand: false,
      checksumStatus: 'not-verified-download-source',
    },
    error,
  };
}
