#!/usr/bin/env node

import { builtinModules } from 'node:module';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';

const projectRoot = resolve('.');
const args = process.argv.slice(2);
const writeIndex = args.indexOf('--write');
const writeDir =
  writeIndex >= 0
    ? args[writeIndex + 1] || 'docs/plan/project-structure/package-manifest-structural-completion'
    : undefined;
const ignoredSegments = new Set([
  '.collab',
  '.git',
  '.turbo',
  '.vite',
  'coverage',
  'dist',
  'node_modules',
]);
const sourceExtensions = new Set(['.cjs', '.cts', '.js', '.jsx', '.mjs', '.mts', '.ts', '.tsx']);
const builtins = new Set([...builtinModules, ...builtinModules.map(name => `node:${name}`)]);

const rootManifest = readJson('package.json');
const workspaceDirs = rootManifest.workspaces ?? [];
const workspacePackages = workspaceDirs.map(dir => ({
  dir,
  file: `${dir}/package.json`,
  manifest: readJson(`${dir}/package.json`),
}));
const workspacePackageNames = new Set(workspacePackages.map(pkg => pkg.manifest.name));
const importsByPackage = new Map(
  workspacePackages.map(pkg => [pkg.dir, collectImportsForPackage(pkg)]),
);

const report = {
  schemaVersion: 'package-manifest-policy-report/v1',
  generatedAt: new Date().toISOString(),
  mode: 'report-only',
  dependencyOwnership: buildDependencyOwnershipFindings(),
  rolePolicies: buildRolePolicyFindings(),
  evidenceCompleteness: buildEvidenceCompletenessFindings(),
  policyDecisions: [
    {
      id: 'dependency.vitest.local-ownership',
      status: 'policy_required',
      decision:
        'Keep package-local vitest ownership report-only until the repository decides whether root-hoisted test tooling is an accepted shared contract.',
    },
    {
      id: 'dependency.rsc.runtime-vs-build',
      status: 'policy_required',
      decision:
        'Keep React/RSC plugin runtime-source imports report-only until RSC packages are classified as runtime dependencies or build/dev implementation dependencies.',
    },
    {
      id: 'dependency.optional-peer-transport',
      status: 'accepted_exception_candidate',
      decision:
        'Optional transport clients may remain optional peers when the package exposes a reusable adapter and consumers own concrete installation.',
    },
    {
      id: 'dependency.config-cicd-script-transport',
      status: 'policy_required',
      decision:
        'Transport imports under config/cicd scripts need a script-execution owner decision; they should not automatically add dependencies to the private @collab/config facade.',
    },
    {
      id: 'dependency.virtual-plugin-alias',
      status: 'policy_required',
      decision:
        'Virtual plugin aliases need an explicit plugin-bundle policy before they are treated as missing workspace dependencies.',
    },
    {
      id: 'manifest.role-contracts',
      status: 'report_only_before_strict',
      decision:
        'Role-specific package manifest rules should stay report-only until every workspace role row has an owner and exception rationale.',
    },
    {
      id: 'evidence.loop-completeness',
      status: 'report_only_before_strict',
      decision:
        'Evidence completeness can be checked mechanically, but should become strict only after each loop plan declares required packet ids.',
    },
  ],
};

if (writeDir) {
  const targetDir = resolve(projectRoot, writeDir);
  mkdirSync(targetDir, { recursive: true });
  writeFileSync(
    join(targetDir, '13-package-manifest-policy-report.json'),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  writeFileSync(join(targetDir, '13-package-manifest-policy-report.md'), markdownReport(report));
}

const dependencyCount = report.dependencyOwnership.findings.length;
const roleCount = report.rolePolicies.findings.length;
const evidenceIssues = report.evidenceCompleteness.findings.filter(
  finding => finding.status !== 'pass',
).length;
console.log(
  `[package manifest policy report] report-only: ${dependencyCount} dependency finding(s), ${roleCount} role finding(s), ${evidenceIssues} evidence issue(s)`,
);

function buildDependencyOwnershipFindings() {
  const findings = [];

  for (const pkg of workspacePackages) {
    const imports = importsByPackage.get(pkg.dir) ?? [];
    const packageImports = new Set(imports.map(item => item.specifier));

    if (packageImports.has('reflect-metadata')) {
      const ownership = ownershipFor(pkg.manifest, 'reflect-metadata');
      findings.push({
        id: `${pkg.manifest.name}:reflect-metadata`,
        packageName: pkg.manifest.name,
        dependency: 'reflect-metadata',
        status: ownership ? 'pass' : 'missing_runtime_dependency',
        policy: 'runtime imports must be owned by the importing package',
        evidence: importEvidence(imports, 'reflect-metadata'),
        manifestField: ownership,
      });
    }

    if (hasAnyImport(packageImports, ['vitest', 'vitest/config'])) {
      const ownership = ownershipFor(pkg.manifest, 'vitest');
      findings.push({
        id: `${pkg.manifest.name}:vitest`,
        packageName: pkg.manifest.name,
        dependency: 'vitest',
        status: ownership ? 'declared' : 'policy_required',
        policy:
          'test/config imports are report-only until root-hoisted vs package-local test tooling ownership is decided',
        evidence: imports
          .filter(item => item.specifier === 'vitest' || item.specifier === 'vitest/config')
          .map(toImportEvidence),
        manifestField: ownership,
      });
    }

    for (const dependency of ['react', '@vitejs/plugin-rsc']) {
      const matchingImports = imports.filter(item =>
        dependency === '@vitejs/plugin-rsc'
          ? item.specifier.startsWith('@vitejs/plugin-rsc')
          : item.specifier === 'react' || item.specifier.startsWith('react/'),
      );
      if (matchingImports.length === 0) continue;

      findings.push({
        id: `${pkg.manifest.name}:${dependency}`,
        packageName: pkg.manifest.name,
        dependency,
        status: 'policy_required',
        policy:
          'RSC-related source imports need runtime-vs-build classification before strict dependency field enforcement',
        evidence: matchingImports.map(toImportEvidence),
        manifestField: ownershipFor(pkg.manifest, dependency),
      });
    }

    for (const dependency of ['@grpc/grpc-js', '@grpc/proto-loader']) {
      if (!packageImports.has(dependency)) continue;
      const ownership = ownershipFor(pkg.manifest, dependency);
      const isOptionalPeer =
        Object.hasOwn(pkg.manifest.peerDependencies ?? {}, dependency) &&
        Object.hasOwn(pkg.manifest.peerDependenciesMeta?.[dependency] ?? {}, 'optional') &&
        pkg.manifest.peerDependenciesMeta[dependency].optional === true;
      const isConfigScriptTransport = pkg.manifest.name === '@collab/config';
      findings.push({
        id: `${pkg.manifest.name}:${dependency}`,
        packageName: pkg.manifest.name,
        dependency,
        status: isConfigScriptTransport
          ? 'policy_required'
          : isOptionalPeer
            ? 'accepted_exception_candidate'
            : ownership
              ? 'declared'
              : 'missing',
        policy:
          'transport clients need package-local, optional-peer, or explicit script-owner policy classification',
        evidence: importEvidence(imports, dependency),
        manifestField: ownership,
      });
    }

    for (const item of imports.filter(
      importItem =>
        importItem.specifier.startsWith('@collab/plugin-') &&
        !workspacePackageNames.has(importItem.specifier),
    )) {
      findings.push({
        id: `${pkg.manifest.name}:${item.specifier}`,
        packageName: pkg.manifest.name,
        dependency: item.specifier,
        status: 'policy_required',
        policy:
          'plugin bundle aliases require explicit virtual-plugin policy before missing workspace dependency enforcement',
        evidence: [toImportEvidence(item)],
        manifestField: ownershipFor(pkg.manifest, item.specifier),
      });
    }
  }

  return {
    summary: {
      findingCount: findings.length,
      policyRequiredCount: findings.filter(finding => finding.status === 'policy_required').length,
      missingCount: findings.filter(finding => finding.status.startsWith('missing')).length,
      acceptedExceptionCandidateCount: findings.filter(
        finding => finding.status === 'accepted_exception_candidate',
      ).length,
    },
    findings,
  };
}

function buildRolePolicyFindings() {
  const findings = workspacePackages.map(pkg => {
    const role = classifyRole(pkg);
    const checks = roleChecks(pkg, role);
    return {
      id: `${pkg.manifest.name}:${role}`,
      packageName: pkg.manifest.name,
      manifest: pkg.file,
      role,
      status: checks.every(check => check.status === 'pass') ? 'pass' : 'policy_gap',
      checks,
    };
  });

  return {
    summary: {
      packageCount: findings.length,
      passCount: findings.filter(finding => finding.status === 'pass').length,
      policyGapCount: findings.filter(finding => finding.status !== 'pass').length,
    },
    findings,
  };
}

function buildEvidenceCompletenessFindings() {
  const evidenceDir = 'docs/plan/project-structure/package-manifest-structural-completion';
  const expectedPackets = [
    '00-run-context.md',
    '01-shared-package-manifest-inventory.md',
    '02-root-script-surface-finding-packet.md',
    '03-cicd-deploy-surface-finding-packet.md',
    '04-runtime-app-contract-finding-packet.md',
    '05-feature-service-supporting-contract-finding-packet.md',
    '06-tool-web-e2e-contract-finding-packet.md',
    '07-dependency-ownership-finding-packet.md',
    '08-governance-fitness-finding-packet.md',
    '09-documentation-reference-finding-packet.md',
    '10-fan-in-decision-report.md',
    '11-implementation-log.md',
    '12-validation-report.md',
  ];

  const findings = expectedPackets.map(packet => {
    const file = `${evidenceDir}/${packet}`;
    if (!existsSync(join(projectRoot, file))) {
      return {
        id: packet,
        file,
        status: 'missing',
        evidence: 'expected evidence artifact is not materialized',
      };
    }

    const text = readFileSync(join(projectRoot, file), 'utf8');
    const hasProvenance = text.includes('execution_provenance');
    return {
      id: packet,
      file,
      status: hasProvenance ? 'pass' : 'policy_gap',
      evidence: hasProvenance
        ? 'execution provenance is recorded'
        : 'execution provenance section is missing',
    };
  });

  return {
    summary: {
      expectedPacketCount: expectedPackets.length,
      passCount: findings.filter(finding => finding.status === 'pass').length,
      gapCount: findings.filter(finding => finding.status !== 'pass').length,
    },
    findings,
  };
}

function roleChecks(pkg, role) {
  const { manifest } = pkg;
  const checks = [];
  const add = (id, pass, policy) => {
    checks.push({ id, status: pass ? 'pass' : 'policy_gap', policy });
  };

  if (role === 'private_config_package') {
    add('private', manifest.private === true, 'config is a private config package');
    add('no_scripts', !manifest.scripts, 'config package should not own executable scripts');
    add('exports_config_facades', Boolean(manifest.exports), 'config exposes config-only facades');
    return checks;
  }

  if (role === 'runtime_composition_app') {
    add('private', manifest.private === true, 'runtime composition apps are private');
    add('main', manifest.main === './dist/main.js', 'runtime app main points at dist main');
    add(
      'types',
      manifest.types === './dist/index.d.ts',
      'runtime app types point at dist declarations',
    );
    add(
      'composition_export',
      Boolean(manifest.exports?.['./composition']),
      'composition export exists',
    );
    add(
      'start_scripts',
      ['build', 'start', 'serve', 'typecheck'].every(name => manifest.scripts?.[name]),
      'runtime app scripts are present',
    );
    return checks;
  }

  if (role === 'tool_app') {
    const scriptNames = Object.keys(manifest.scripts ?? {});
    const leafScriptCount = scriptNames.filter(name =>
      /^(design-editor|smoke|audit|validate|prepare):/.test(name),
    ).length;
    add('private', manifest.private === true, 'tool packages are private');
    add(
      'grouped_scripts',
      leafScriptCount === 0,
      'tool package manifests expose grouped runner scripts, not leaf catalogs',
    );
    add(
      'build_typecheck',
      ['build', 'typecheck'].every(name => manifest.scripts?.[name]),
      'tool package build/typecheck scripts exist',
    );
    return checks;
  }

  if (role === 'e2e_package' || role === 'infra_app') {
    add('private', manifest.private === true, `${role} package remains private`);
    add(
      'has_scripts',
      Boolean(manifest.scripts),
      `${role} owns package-local operator/test scripts`,
    );
    return checks;
  }

  if (manifest.private === true) {
    add('private_exception', true, 'private package is allowed to omit public export surface');
  } else {
    add('exports', Boolean(manifest.exports), 'public packages declare exports');
    add(
      'types_when_main_exists',
      !manifest.main || Boolean(manifest.types),
      'public package with main declares types',
    );
  }

  return checks;
}

function classifyRole(pkg) {
  if (pkg.dir === 'config') return 'private_config_package';
  if (pkg.manifest.name === '@collab/app-admin' || pkg.manifest.name === '@collab/app-board') {
    return 'runtime_composition_app';
  }
  if (pkg.dir.startsWith('apps/tools/')) return 'tool_app';
  if (pkg.dir === 'e2e') return 'e2e_package';
  if (pkg.manifest.name === '@collab/app-infra') return 'infra_app';
  if (pkg.manifest.name?.startsWith('@collab/feature-')) return 'feature_package';
  if (pkg.manifest.name?.startsWith('@collab/service-')) return 'service_package';
  if (pkg.manifest.name?.startsWith('@collab/app-')) return 'runtime_or_supporting_app';
  if (pkg.manifest.name?.startsWith('@collab/tool-')) return 'tool_app';
  return 'workspace_package';
}

function collectImportsForPackage(pkg) {
  if (!existsSync(join(projectRoot, pkg.dir))) return [];
  return visit(join(projectRoot, pkg.dir))
    .filter(file => sourceExtensions.has(extname(file)))
    .flatMap(file => {
      const text = readFileSync(file, 'utf8');
      return extractImportSpecifiers(text)
        .filter(specifier => isExternalSpecifier(specifier))
        .map(specifier => ({
          file: relative(projectRoot, file),
          specifier,
        }));
    });
}

function extractImportSpecifiers(text) {
  const specifiers = [];
  const patterns = [
    /\bimport\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g,
    /\bexport\s+(?:type\s+)?[\s\S]*?\s+from\s+['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];

  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      specifiers.push(match[1]);
    }
  }
  return [...new Set(specifiers)];
}

function isExternalSpecifier(specifier) {
  if (specifier.startsWith('.') || specifier.startsWith('/')) return false;
  if (specifier.startsWith('@/') || specifier.startsWith('@shared/')) return false;
  if (specifier.startsWith('virtual:')) return false;
  return !builtins.has(specifier);
}

function ownershipFor(manifest, dependency) {
  for (const field of [
    'dependencies',
    'devDependencies',
    'peerDependencies',
    'optionalDependencies',
  ]) {
    if (Object.hasOwn(manifest[field] ?? {}, dependency)) return field;
  }
  return null;
}

function hasAnyImport(packageImports, specifiers) {
  return specifiers.some(specifier => packageImports.has(specifier));
}

function importEvidence(imports, specifier) {
  return imports.filter(item => item.specifier === specifier).map(toImportEvidence);
}

function toImportEvidence(item) {
  return {
    file: item.file,
    specifier: item.specifier,
  };
}

function markdownReport(value) {
  const lines = [
    '# Package Manifest Policy Report',
    '',
    '## role',
    '',
    'Report-only package manifest policy governance.',
    '',
    '## scope',
    '',
    'Classify dependency ownership, role-specific manifest contract, and loop evidence completeness candidates before strict promotion.',
    '',
    '## execution_provenance',
    '',
    '- execution_mode: `local_coordinator_after_subagent_fan_in`',
    '- executor: Loop Coordinator',
    '- task_or_agent_ref: package manifest policy report generation',
    '- started_at: 2026-07-19',
    '- completed_at: 2026-07-19',
    '- files_written:',
    '  - `docs/plan/project-structure/package-manifest-structural-completion/13-package-manifest-policy-report.json`',
    '  - `docs/plan/project-structure/package-manifest-structural-completion/13-package-manifest-policy-report.md`',
    '- provenance_check: report-only policy candidates are generated from current workspace manifests and active source imports',
    '',
    '## summary',
    '',
    `- dependency_findings: ${value.dependencyOwnership.summary.findingCount}`,
    `- dependency_policy_required: ${value.dependencyOwnership.summary.policyRequiredCount}`,
    `- dependency_missing: ${value.dependencyOwnership.summary.missingCount}`,
    `- role_policy_gaps: ${value.rolePolicies.summary.policyGapCount}`,
    `- evidence_gaps: ${value.evidenceCompleteness.summary.gapCount}`,
    '',
    '## policy_decisions',
    '',
    ...value.policyDecisions.map(
      decision => `- ${decision.id}: ${decision.status}. ${decision.decision}`,
    ),
    '',
    '## dependency_ownership_findings',
    '',
    ...value.dependencyOwnership.findings.map(
      finding =>
        `- ${finding.id}: ${finding.status}; manifestField=${finding.manifestField ?? 'none'}; policy=${finding.policy}`,
    ),
    '',
    '## role_policy_findings',
    '',
    ...value.rolePolicies.findings.map(
      finding =>
        `- ${finding.id}: ${finding.status}; checks=${finding.checks
          .map(check => `${check.id}:${check.status}`)
          .join(', ')}`,
    ),
    '',
    '## evidence_completeness_findings',
    '',
    ...value.evidenceCompleteness.findings.map(
      finding => `- ${finding.id}: ${finding.status}; ${finding.evidence}`,
    ),
    '',
  ];

  return `${lines.join('\n')}\n`;
}

function readJson(relativePath) {
  return JSON.parse(readFileSync(join(projectRoot, relativePath), 'utf8'));
}

function visit(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    if (ignoredSegments.has(entry.name)) return [];
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return visit(path);
    if (!entry.isFile()) return [];
    return [path];
  });
}
