#!/usr/bin/env node

import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  loadBundle,
  readTextIfExists,
  receiptName,
  renderOperatingContract,
  sha256,
  stableJson,
  targetPath,
} from './common.mjs';

function parseArgs(argv) {
  const options = {
    repositoryRoot: process.cwd(),
    codexHome: process.env.CODEX_HOME || resolve(homedir(), '.codex'),
    sourceOnly: false,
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
    } else if (argument === '--source-only') options.sourceOnly = true;
    else if (argument === '--json') options.json = true;
    else if (argument === '--help') options.help = true;
    else throw new Error(`unknown option: ${argument}`);
  }
  options.repositoryRoot = resolve(options.repositoryRoot);
  options.codexHome = resolve(options.codexHome);
  return options;
}

function usage() {
  return `Usage: node config/codex-home/scripts/doctor.mjs [options]

Options:
  --repo-root <path>    Canonical collab-mono checkout (default: current directory)
  --codex-home <path>   Codex home to validate (default: CODEX_HOME or ~/.codex)
  --source-only         Validate only the tracked portable bundle
  --json                Emit JSON
  --help                Show this help
`;
}

export async function doctor(options) {
  const bundle = await loadBundle(options.repositoryRoot);
  const findings = [];
  const checks = [{ id: 'portable-source', status: 'pass', digest: bundle.bundleDigest }];

  if (!options.sourceOnly) {
    const receiptPath = targetPath(options.codexHome, receiptName);
    const receiptSource = await readTextIfExists(receiptPath);
    if (receiptSource === null) {
      findings.push('install-receipt-missing');
    } else {
      let receipt;
      try {
        receipt = JSON.parse(receiptSource);
      } catch {
        findings.push('install-receipt-invalid-json');
      }
      if (receipt) {
        if (receipt.schemaVersion !== 'collab-codex-home-install-receipt/v1') {
          findings.push('install-receipt-version');
        }
        if (receipt.packageVersion !== bundle.manifest.packageVersion) {
          findings.push('install-receipt-package-version');
        }
        if (receipt.profileName !== bundle.manifest.profile.name) {
          findings.push('install-receipt-profile-name');
        }
        if (
          !receipt.managedFiles ||
          typeof receipt.managedFiles !== 'object' ||
          Array.isArray(receipt.managedFiles)
        ) {
          findings.push('install-receipt-managed-files');
        }
        if (receipt.bundleDigest !== bundle.bundleDigest) findings.push('bundle-digest-drift');
        if (receipt.repositoryRoot !== bundle.repositoryRoot)
          findings.push('repository-root-drift');

        const expected = {
          profile: {
            content: bundle.payloads.profile,
            target: targetPath(options.codexHome, bundle.manifest.profile.target),
          },
          operatingContract: {
            content: renderOperatingContract(
              bundle.payloads.operatingContractTemplate,
              bundle.repositoryRoot,
            ),
            target: targetPath(options.codexHome, bundle.manifest.operatingContract.target),
          },
          ...(receipt.managedFiles?.orcaHooks
            ? {
                orcaHooks: {
                  content: bundle.payloads.hooks,
                  target: targetPath(options.codexHome, bundle.manifest.optionalHooks.target),
                },
              }
            : {}),
        };
        for (const [id, expectation] of Object.entries(expected)) {
          const record = receipt.managedFiles?.[id];
          if (!record?.target || !record?.digest) {
            findings.push(`${id}:receipt-entry-missing`);
            continue;
          }
          if (record.target !== expectation.target) findings.push(`${id}:target-drift`);
          const installed = await readTextIfExists(expectation.target);
          if (installed === null) findings.push(`${id}:target-missing`);
          else if (
            sha256(installed) !== sha256(expectation.content) ||
            record.digest !== sha256(expectation.content)
          ) {
            findings.push(`${id}:content-drift`);
          } else checks.push({ id, status: 'pass', digest: record.digest });
        }
      }
    }
  }

  return {
    schemaVersion: 'collab-codex-home-doctor-report/v1',
    valid: findings.length === 0,
    sourceOnly: options.sourceOnly,
    repositoryRoot: bundle.repositoryRoot,
    codexHome: options.sourceOnly ? null : options.codexHome,
    checks,
    findings: findings.sort(),
    limitations: [
      'This check does not validate authentication, provider login, project trust, or hook trust.',
      'Passing validates this bundle and its managed files, not broader Codex runtime health.',
    ],
  };
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    process.stdout.write(usage());
    return 0;
  }
  const report = await doctor(options);
  if (options.json) process.stdout.write(stableJson(report));
  else {
    process.stdout.write(
      `${report.valid ? 'PASS' : 'FAIL'} Codex home bundle\n${report.findings.map(value => `- ${value}`).join('\n')}\n`,
    );
  }
  return report.valid ? 0 : 1;
}

if (pathToFileURL(process.argv[1] ?? '').href === import.meta.url) {
  main().then(
    code => {
      process.exitCode = code;
    },
    error => {
      process.stderr.write(`Codex home doctor failed: ${error.message}\n`);
      process.exitCode = 1;
    },
  );
}
