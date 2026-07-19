#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { componentBoundaries, projectRoot, readJson } from '../lib/boundary-governance.mjs';

const strict = process.argv.includes('--strict');
const reportPath = optionValue('--report');
const rows = componentBoundaries().map(inspectBoundary);
const findings = rows.flatMap(row => row.findings.map(finding => ({ ...finding, row })));

if (reportPath) {
  writeReport(reportPath, rows, findings);
}

if (findings.length > 0) {
  console.warn('[module documentation] findings');
  for (const { row, severity, message } of findings) {
    console.warn(`- ${severity}: ${row.boundaryKey}: ${message}`);
  }
}

if (strict && findings.some(finding => finding.severity === 'error')) {
  console.error('[module documentation] failed');
  process.exitCode = 1;
} else if (!strict && findings.length > 0) {
  console.warn('[module documentation] report-only mode: findings are visible but non-blocking');
  process.exitCode = 0;
} else {
  console.log('[module documentation] ok');
}

function inspectBoundary(boundary) {
  const packageJson = readJson(`${boundary.currentPath}/package.json`);
  const readmePath = `${boundary.currentPath}/README.md`;
  const agentsPath = `${boundary.currentPath}/AGENTS.md`;
  const hasReadme = existsSync(resolve(projectRoot, readmePath));
  const hasNestedAgents = existsSync(resolve(projectRoot, agentsPath));
  const readme = hasReadme ? readFileSync(resolve(projectRoot, readmePath), 'utf8') : '';
  const headings = headingsIn(readme);
  const staleVocabulary = staleVocabularyIn(readme);
  const requiredHeadingChecks = {
    readmeHasBoundary: headings.has('Boundary'),
    readmeHasResponsibilities: headings.has('Responsibilities'),
    readmeHasDoesNotOwn: headings.has('Does Not Own'),
    readmeHasProvidedCollaborations: headings.has('Provided Collaborations'),
    readmeHasConsumedCollaborations: headings.has('Consumed Collaborations'),
    readmeHasPublicSurfaces: headings.has('Public Surfaces'),
    readmeHasValidation: headings.has('Validation'),
  };
  const readmeUsesCurrentPath =
    hasReadme && (readme.includes(boundary.currentPath) || !mentionsComponentPath(readme));
  const packageNameMatches = packageJson.name === boundary.packageName;
  const readmeMentionsPackage = hasReadme && readme.includes(boundary.packageName);
  const readmeMentionsBoundaryKey = hasReadme && readme.includes(boundary.key);
  const readmeMentionsRole = hasReadme && readme.includes(boundary.role);
  const exportedSubpaths = Object.keys(packageJson.exports ?? {}).sort();
  const findings = [];

  if (!hasReadme) {
    findings.push({
      severity: 'error',
      message: `${readmePath}: missing module README`,
    });
  }
  if (!packageNameMatches) {
    findings.push({
      severity: 'error',
      message: `${boundary.currentPath}/package.json name ${packageJson.name} does not match boundary package ${boundary.packageName}`,
    });
  }
  if (hasReadme && !readmeUsesCurrentPath) {
    findings.push({
      severity: 'error',
      message: `${readmePath}: README mentions component paths but not current boundary path ${boundary.currentPath}`,
    });
  }
  for (const stale of staleVocabulary) {
    findings.push({
      severity: 'warning',
      message: `${readmePath}: stale active vocabulary candidate: ${stale}`,
    });
  }
  for (const [key, present] of Object.entries(requiredHeadingChecks)) {
    if (hasReadme && !present) {
      findings.push({
        severity: 'warning',
        message: `${readmePath}: missing standard heading for ${key}`,
      });
    }
  }
  if (hasReadme && !readmeMentionsPackage) {
    findings.push({
      severity: 'warning',
      message: `${readmePath}: README does not mention package name ${boundary.packageName}`,
    });
  }
  if (hasReadme && !readmeMentionsBoundaryKey) {
    findings.push({
      severity: 'warning',
      message: `${readmePath}: README does not mention boundary key ${boundary.key}`,
    });
  }
  if (hasReadme && !readmeMentionsRole) {
    findings.push({
      severity: 'warning',
      message: `${readmePath}: README does not mention governance role ${boundary.role}`,
    });
  }

  return {
    boundaryKey: boundary.key,
    packageName: boundary.packageName,
    currentPath: boundary.currentPath,
    layer: boundary.layer,
    role: boundary.role,
    shape: boundary.shape,
    hasReadme,
    hasNestedAgents,
    readmeUsesCurrentPath,
    ...requiredHeadingChecks,
    readmeMentionsPackage,
    readmeMentionsBoundaryKey,
    readmeMentionsRole,
    staleVocabulary,
    exportedSubpaths,
    recommendedAction: recommendedAction({
      hasReadme,
      staleVocabulary,
      requiredHeadingChecks,
    }),
    findings,
  };
}

function headingsIn(markdown) {
  return new Set([...markdown.matchAll(/^##\s+(.+?)\s*$/gm)].map(match => match[1].trim()));
}

function staleVocabularyIn(markdown) {
  if (!markdown) return [];
  const candidates = new Set();
  for (const match of markdown.matchAll(/\b(?:features|services)\/[A-Za-z0-9/_-]+/g)) {
    candidates.add(match[0]);
  }
  for (const match of markdown.matchAll(
    /\bapps\/components\/(?:admin|board|chat-gateway|report|provenance|plugin-catalog)\b/g,
  )) {
    candidates.add(match[0]);
  }
  return [...candidates].sort();
}

function mentionsComponentPath(markdown) {
  return /\bapps\/components\//.test(markdown);
}

function recommendedAction({ hasReadme, staleVocabulary, requiredHeadingChecks }) {
  if (!hasReadme) return 'add-readme';
  const missingHeadingCount = Object.values(requiredHeadingChecks).filter(value => !value).length;
  if (staleVocabulary.length > 0 && missingHeadingCount >= 4) return 'rewrite';
  if (staleVocabulary.length > 0) return 'rewrite';
  if (missingHeadingCount >= 4) return 'rewrite';
  if (missingHeadingCount > 0) return 'review';
  return 'keep';
}

function writeReport(relativePath, inventoryRows, inventoryFindings) {
  const absolutePath = resolve(projectRoot, relativePath);
  mkdirSync(dirname(absolutePath), { recursive: true });
  writeFileSync(absolutePath, markdownReport(inventoryRows, inventoryFindings));
}

function markdownReport(inventoryRows, inventoryFindings) {
  const summary = {
    packageCount: inventoryRows.length,
    readmeCount: inventoryRows.filter(row => row.hasReadme).length,
    missingReadmeCount: inventoryRows.filter(row => !row.hasReadme).length,
    nestedAgentsCount: inventoryRows.filter(row => row.hasNestedAgents).length,
    findingCount: inventoryFindings.length,
    errorCount: inventoryFindings.filter(finding => finding.severity === 'error').length,
    warningCount: inventoryFindings.filter(finding => finding.severity === 'warning').length,
  };
  const lines = [
    '# Module Documentation Inventory',
    '',
    'Generated by `governance/documentation/module-documentation-fitness.mjs`.',
    '',
    '## Summary',
    '',
    `- Component packages: ${summary.packageCount}`,
    `- READMEs present: ${summary.readmeCount}`,
    `- READMEs missing: ${summary.missingReadmeCount}`,
    `- Nested AGENTS files: ${summary.nestedAgentsCount}`,
    `- Findings: ${summary.findingCount}`,
    `- Errors: ${summary.errorCount}`,
    `- Warnings: ${summary.warningCount}`,
    '',
    '## Inventory',
    '',
    [
      '| Boundary | Package | Path | Role | Shape | README | Action |',
      '| --- | --- | --- | --- | --- | --- | --- |',
      ...inventoryRows.map(
        row =>
          `| \`${row.boundaryKey}\` | \`${row.packageName}\` | \`${row.currentPath}\` | \`${row.role}\` | \`${row.shape}\` | ${row.hasReadme ? 'yes' : 'no'} | \`${row.recommendedAction}\` |`,
      ),
    ].join('\n'),
    '',
    '## Findings',
    '',
    inventoryFindings.length === 0
      ? '- None.'
      : inventoryFindings
          .map(({ row, severity, message }) => `- ${severity}: \`${row.boundaryKey}\` - ${message}`)
          .join('\n'),
    '',
    '## Public Surfaces',
    '',
    [
      '| Boundary | Exported Subpaths |',
      '| --- | --- |',
      ...inventoryRows.map(
        row =>
          `| \`${row.boundaryKey}\` | ${row.exportedSubpaths.map(subpath => `\`${subpath}\``).join(', ') || 'none'} |`,
      ),
    ].join('\n'),
    '',
  ];
  return `${lines.join('\n')}\n`;
}

function optionValue(name) {
  const index = process.argv.indexOf(name);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}
