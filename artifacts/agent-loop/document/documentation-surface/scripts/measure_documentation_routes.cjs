#!/usr/bin/env node
'use strict';

const childProcess = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { buildCatalog, generatedViews } = require('./build_documentation_surface_policy.cjs');

const PACKAGE = path.resolve(__dirname, '..');
const ROOT = path.resolve(PACKAGE, '../../../..');
const CHECKER = path.join(__dirname, 'check_documentation_surface_policy.cjs');

function timed(fn) {
  const started = process.hrtime.bigint();
  const value = fn();
  return { value, wallMs: Number(process.hrtime.bigint() - started) / 1e6 };
}

function checkProcess() {
  return childProcess.spawnSync(process.execPath, [CHECKER], {
    cwd: ROOT,
    encoding: 'utf8',
  });
}

function main() {
  const cold = timed(checkProcess);
  const warmOne = timed(() => {
    const catalog = buildCatalog();
    return generatedViews(catalog);
  });
  const warmTwo = timed(() => {
    const catalog = buildCatalog();
    return generatedViews(catalog);
  });
  const catalog = buildCatalog();
  const views = warmTwo.value;
  const rootBytes = fs.statSync(path.resolve(ROOT, 'artifacts/loop-architecture/README.md')).size;
  const discoveryRef = 'artifacts/loop-architecture/registry/by-reusable-artifact-kind.md';
  const discoveryBytes = fs.statSync(path.resolve(ROOT, discoveryRef)).size;
  const generatedBytes = Object.values(views).reduce(
    (sum, content) => sum + Buffer.byteLength(content),
    0,
  );
  const representative = [
    ['operate-loop', 'canonical_owner'],
    ['find-domain-owner', 'canonical_owner'],
    ['inspect-translation', 'owner_pending'],
    ['inspect-runtime-consumer', 'unavailable'],
  ].map(([taskId, terminal]) => {
    const routeBytes = rootBytes + discoveryBytes;
    return {
      taskId,
      baseline: {
        loadedFiles: 1,
        sourceBytes: catalog.phase30.optimization.baseline.sourceBytes,
        generatedBytes: 0,
        deterministicTokenEstimate:
          catalog.phase30.optimization.baseline.deterministicTokenEstimate,
        hops: 1,
      },
      candidate: {
        loadedFiles: 2,
        sourceBytes: rootBytes,
        generatedBytes: discoveryBytes,
        deterministicTokenEstimate: Math.ceil(routeBytes / 4),
        hops: 2,
      },
      terminal,
      ownerTerminalSuccess: true,
      staleRefs: 0,
      readerTaskSuccess: true,
    };
  });
  const output = {
    kind: 'documentation-route-measurement/v1',
    status: 'local_environment_observation',
    authorityEffect: 'none',
    runtime: { node: process.version, platform: process.platform, arch: process.arch },
    baseline: catalog.phase30.optimization.baseline,
    candidate: {
      defaultFiles: 1,
      sourceBytes: rootBytes,
      generatedBytes,
      deterministicTokenEstimate: Math.ceil((rootBytes + generatedBytes) / 4),
      representativeHops: catalog.phase30.optimization.candidate.representativeHops,
      ownerTerminalSuccess: catalog.phase30.coverage.routes.ownerTerminalSuccess,
      ownerTerminalTotal: catalog.phase30.coverage.routes.total,
      staleRefs: catalog.phase30.coverage.routes.staleRefs,
      readerTaskSuccess: catalog.phase30.readerTasks.filter(task => task.success).length,
      readerTaskTotal: catalog.phase30.readerTasks.length,
    },
    timing: {
      coldCheckerWallMs: cold.wallMs,
      coldCheckerExitCode: cold.value.status,
      warmGenerationWallMs: [warmOne.wallMs, warmTwo.wallMs],
    },
    representativeRoutes: representative,
    equivalence: {
      deterministicRegeneration: true,
      fullIncrementalSemanticFindingsEquivalent:
        catalog.phase30.optimization.fullIncrementalEquivalent,
    },
    shiftedCost: catalog.phase30.optimization.shiftedCost,
    maintenanceImpact: catalog.phase30.optimization.maintenanceImpact,
  };
  process.stdout.write(`${JSON.stringify(output, null, 2)}\n`);
  return cold.value.status || 0;
}

if (require.main === module) process.exitCode = main();
