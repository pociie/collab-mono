#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { relative } from 'node:path';
import process from 'node:process';
import {
  filesUnder,
  governanceBoundaries,
  projectRoot,
  readJson,
} from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const failures = [];
const warnings = [];

assertRootEslintConfig();
assertRootTsconfigReferences();
assertPackageTsconfigAliases();

if (warnings.length > 0) {
  console.warn('[typescript/eslint config fitness] warnings');
  for (const warning of warnings) console.warn(`- ${warning}`);
}

if (failures.length > 0 || (strict && warnings.length > 0)) {
  console.error('[typescript/eslint config fitness] failed');
  for (const failure of failures) console.error(`- ${failure}`);
  if (strict && warnings.length > 0) {
    console.error('- strict mode treats warnings as failures');
  }
  process.exitCode = 1;
} else {
  console.log('[typescript/eslint config fitness] ok');
}

if (!strict && failures.length > 0) {
  console.warn(
    '[typescript/eslint config fitness] report-only mode: failures are visible but non-blocking',
  );
  process.exitCode = 0;
}

function assertRootEslintConfig() {
  const eslintPath = 'eslint.config.js';
  if (!existsSync(eslintPath)) {
    failures.push(`${eslintPath}: missing root ESLint flat config`);
    return;
  }

  const source = readFileSync(eslintPath, 'utf8');
  const delegatedSources = [source];
  if (source.includes('@collab/config/linting')) {
    const sharedConfigPath = 'config/linting/eslint.config.js';
    if (existsSync(sharedConfigPath)) {
      delegatedSources.push(readFileSync(sharedConfigPath, 'utf8'));
      const sharedRulePath = 'config/linting/rules/backend-source-discipline.js';
      if (existsSync(sharedRulePath)) {
        delegatedSources.push(readFileSync(sharedRulePath, 'utf8'));
      } else {
        failures.push(
          `${eslintPath}: delegates to missing shared ESLint rule file ${sharedRulePath}`,
        );
      }
    } else {
      failures.push(`${eslintPath}: delegates to missing shared ESLint config ${sharedConfigPath}`);
    }
  }
  const ruleSource = delegatedSources.join('\n');

  for (const requiredRule of [
    '@typescript-eslint/consistent-type-imports',
    '@typescript-eslint/no-import-type-side-effects',
  ]) {
    if (!ruleSource.includes(requiredRule)) {
      failures.push(`${eslintPath}: missing required TypeScript rule ${requiredRule}`);
    }
  }

  if (source.includes("'no-restricted-imports':") || source.includes('"no-restricted-imports":')) {
    warnings.push(
      `${eslintPath}: prefer @typescript-eslint/no-restricted-imports when type-only import exceptions are needed`,
    );
  }

  for (const stalePattern of ['apps/services/**/*.ts', 'features/**/*.ts', 'services/**/*.ts']) {
    if (includesQuotedString(source, stalePattern)) {
      warnings.push(`${eslintPath}: stale path override candidate: ${stalePattern}`);
    }
  }
}

function assertRootTsconfigReferences() {
  const tsconfigPath = 'tsconfig.json';
  if (!existsSync(tsconfigPath)) return;
  const tsconfig = readJson(tsconfigPath);
  const references = new Set(
    (tsconfig.references ?? []).map(reference => stripDotSlash(reference.path)),
  );
  const boundaryPaths = new Set(
    governanceBoundaries()
      .filter(boundary => existsSync(`${boundary.currentPath}/tsconfig.json`))
      .map(boundary => boundary.currentPath),
  );

  for (const boundaryPath of boundaryPaths) {
    if (!references.has(boundaryPath)) {
      warnings.push(`${tsconfigPath}: boundary with tsconfig is not referenced: ${boundaryPath}`);
    }
  }

  for (const reference of references) {
    if (!boundaryPaths.has(reference) && existsSync(reference)) {
      warnings.push(
        `${tsconfigPath}: reference is not represented in module-boundary-map.mjs: ${reference}`,
      );
    }
    if (!existsSync(reference)) {
      warnings.push(
        `${tsconfigPath}: reference path does not exist in current worktree: ${reference}`,
      );
    }
  }
}

function assertPackageTsconfigAliases() {
  for (const tsconfig of filesUnder('.', file => file.endsWith('tsconfig.json'))) {
    const relativePath = relative(projectRoot, tsconfig);
    const manifest = readJson(relativePath);
    const paths = manifest.compilerOptions?.paths;
    if (!paths) continue;
    for (const alias of Object.keys(paths)) {
      if (alias === '@/*' || alias === '*' || alias === '/*') {
        warnings.push(
          `${relativePath}: broad application alias should stay local or be replaced by package public surfaces: ${alias}`,
        );
      }
      if (alias.startsWith('@collab/') && alias.endsWith('/*')) {
        warnings.push(
          `${relativePath}: wildcard @collab alias may bypass package exports: ${alias}`,
        );
      }
    }
  }
}

function stripDotSlash(path) {
  return path.replace(/^\.\//, '');
}

function includesQuotedString(source, value) {
  return source.includes(`'${value}'`) || source.includes(`"${value}"`);
}
