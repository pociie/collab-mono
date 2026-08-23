#!/usr/bin/env node
'use strict';

const childProcess = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {
  assertRepositoryNodeRuntime,
  readRepositoryRuntime,
} = require('./shared_checker_execution_model.cjs');

const FORMATTER_IDENTITY_REF =
  'artifacts/loop-architecture/package/engineering-optimization-contract/vocabularies/formatter-identity.json';
const INSTALL_ROOT_ENV = 'COLLAB_PHASE55_FORMATTER_INSTALL_ROOT';

function sha256Bytes(bytes) {
  return `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`;
}

function assertPortableRef(ref, label) {
  if (
    typeof ref !== 'string' ||
    ref.length === 0 ||
    path.isAbsolute(ref) ||
    ref.split('/').includes('..') ||
    ref.includes('\\')
  ) {
    throw new Error(`formatter_identity_nonportable_ref:${label}`);
  }
}

function readBoundFile(root, binding, label) {
  assertPortableRef(binding?.ref, label);
  if (!/^sha256:[0-9a-f]{64}$/.test(binding?.digest || '')) {
    throw new Error(`formatter_identity_digest_invalid:${label}`);
  }
  const absolutePath = path.join(root, binding.ref);
  let bytes;
  try {
    bytes = fs.readFileSync(absolutePath);
  } catch (error) {
    if (error?.code === 'ENOENT') throw new Error(`formatter_identity_source_missing:${label}`);
    throw error;
  }
  if (sha256Bytes(bytes) !== binding.digest) {
    throw new Error(`formatter_identity_digest_mismatch:${label}`);
  }
  return { absolutePath, bytes };
}

function readIdentity(repoRoot) {
  const identityPath = path.join(repoRoot, FORMATTER_IDENTITY_REF);
  try {
    return JSON.parse(fs.readFileSync(identityPath, 'utf8'));
  } catch (error) {
    if (error?.code === 'ENOENT') throw new Error('formatter_identity_manifest_missing');
    throw new Error(`formatter_identity_manifest_invalid:${error.message}`);
  }
}

function verifyRepositoryPolicy(root, identity, labelPrefix) {
  const runner = identity.packageRunner || {};
  const packageManifest = readBoundFile(
    root,
    runner.packageManifest,
    `${labelPrefix}.package_manifest`,
  );
  readBoundFile(root, runner.pathCatalog, `${labelPrefix}.path_catalog`);
  readBoundFile(root, runner.implementation, `${labelPrefix}.runner`);
  const config = readBoundFile(root, runner.config, `${labelPrefix}.config`);
  const ignore = readBoundFile(root, runner.ignore, `${labelPrefix}.ignore`);
  let packageJson;
  try {
    packageJson = JSON.parse(packageManifest.bytes.toString('utf8'));
  } catch (error) {
    throw new Error(`formatter_package_manifest_invalid:${error.message}`);
  }
  if (
    packageJson.scripts?.format !== runner.formatScript ||
    packageJson.scripts?.['format:check'] !== runner.checkScript
  ) {
    throw new Error(`formatter_package_runner_mismatch:${labelPrefix}`);
  }
  return { configPath: config.absolutePath, ignorePath: ignore.absolutePath };
}

function verifyFormatterIdentity(repoRoot, options = {}) {
  assertRepositoryNodeRuntime(readRepositoryRuntime(repoRoot));
  const identity = options.identity || readIdentity(repoRoot);
  if (identity.schemaVersion !== 'formatter-identity/v1' || identity.authorityEffect !== 'none') {
    throw new Error('formatter_identity_manifest_mismatch');
  }

  verifyRepositoryPolicy(repoRoot, identity, 'source');
  const installRoot = path.resolve(
    options.installRoot || process.env[INSTALL_ROOT_ENV] || repoRoot,
  );
  const policy = verifyRepositoryPolicy(installRoot, identity, 'install');
  const formatter = identity.lockedFormatter || {};
  if (formatter.packageName !== 'prettier' || !/^\d+\.\d+\.\d+$/.test(formatter.version || '')) {
    throw new Error('formatter_locked_identity_invalid');
  }
  const lockfile = readBoundFile(installRoot, formatter.lockfile, 'install.lockfile');
  assertPortableRef(formatter.lockfile?.packagePath, 'lockfile.package_path');
  let lock;
  try {
    lock = JSON.parse(lockfile.bytes.toString('utf8'));
  } catch (error) {
    throw new Error(`formatter_lockfile_invalid:${error.message}`);
  }
  const lockedPackage = lock.packages?.[formatter.lockfile.packagePath];
  if (
    lockedPackage?.version !== formatter.version ||
    lockedPackage?.bin?.prettier !== 'bin/prettier.cjs'
  ) {
    throw new Error('formatter_lockfile_identity_mismatch');
  }

  const installedManifest = readBoundFile(
    installRoot,
    formatter.packageManifest,
    'install.formatter_package_manifest',
  );
  const executable = readBoundFile(
    installRoot,
    formatter.executable,
    'install.formatter_executable',
  );
  let installedPackage;
  try {
    installedPackage = JSON.parse(installedManifest.bytes.toString('utf8'));
  } catch (error) {
    throw new Error(`formatter_installed_manifest_invalid:${error.message}`);
  }
  if (
    installedPackage.name !== formatter.packageName ||
    installedPackage.version !== formatter.version ||
    !['./bin/prettier.cjs', 'bin/prettier.cjs'].includes(
      typeof installedPackage.bin === 'string'
        ? installedPackage.bin
        : installedPackage.bin?.prettier,
    )
  ) {
    throw new Error('formatter_installed_identity_mismatch');
  }
  return {
    executablePath: executable.absolutePath,
    configPath: policy.configPath,
    ignorePath: policy.ignorePath,
  };
}

function renderPrettierJson(value, outputRef, repoRoot, options = {}) {
  assertPortableRef(outputRef, 'output');
  const identity = verifyFormatterIdentity(repoRoot, options);
  const input = `${JSON.stringify(value)}\n`;
  const result = childProcess.spawnSync(
    process.execPath,
    [
      identity.executablePath,
      '--config',
      identity.configPath,
      '--ignore-path',
      identity.ignorePath,
      '--stdin-filepath',
      path.join(repoRoot, outputRef),
    ],
    {
      cwd: repoRoot,
      encoding: 'utf8',
      input,
      timeout: 30_000,
      maxBuffer: 16 * 1024 * 1024,
      env: { ...process.env, COLLAB_ROOT: repoRoot },
    },
  );
  if (result.error || result.status !== 0 || result.signal) {
    const detail = String(result.error?.message || result.stderr || result.stdout || '').trim();
    throw new Error(`formatter_execution_failed:${detail || `exit_${result.status}`}`);
  }
  const rendered = result.stdout;
  let parsed;
  try {
    parsed = JSON.parse(rendered);
  } catch (error) {
    throw new Error(`formatter_output_invalid_json:${error.message}`);
  }
  if (JSON.stringify(parsed) !== JSON.stringify(value)) {
    throw new Error('formatter_output_semantic_mismatch');
  }
  return rendered;
}

module.exports = {
  FORMATTER_IDENTITY_REF,
  INSTALL_ROOT_ENV,
  readIdentity,
  renderPrettierJson,
  verifyFormatterIdentity,
};
