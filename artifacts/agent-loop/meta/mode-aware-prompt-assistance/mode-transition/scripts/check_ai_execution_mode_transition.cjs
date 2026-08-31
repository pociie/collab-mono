#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const { evaluateTransition, sha256 } = require('./ai_execution_mode_transition.cjs');

const REPO_ROOT = path.resolve(__dirname, '../../../../../..');
const POLICY_ROOT = path.join(
  REPO_ROOT,
  'artifacts/loop-architecture/components/execution-routing/patterns/six-mode-execution-routing/policy',
);
const CATALOG_PATHS = {
  mode: path.join(POLICY_ROOT, 'ai-execution-mode.policy.json'),
  operation: path.join(POLICY_ROOT, 'ai-execution-mode-operation.policy.json'),
  routing: path.join(POLICY_ROOT, 'ai-execution-routing.policy.json'),
};
const DECISIONS = new Set([
  'invalid_transition_packet',
  'stale_transition_request',
  'reclassification_required',
  'transition_not_permitted',
  'require_context',
  'report_only_transition_candidate',
  'transition_reconciliation_required',
  'transition_observed',
]);

function usage() {
  return 'Usage: check_ai_execution_mode_transition.cjs --input <packet.json> [--pretty] [--expect <decision>]';
}

function parseArgs(argv) {
  const result = { input: null, pretty: false, expect: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--pretty') {
      if (result.pretty) throw new Error('duplicate --pretty');
      result.pretty = true;
    } else if (arg === '--input' || arg === '--expect') {
      const value = argv[index + 1];
      if (!value || value.startsWith('--')) throw new Error(`${arg} requires a value`);
      const key = arg === '--input' ? 'input' : 'expect';
      if (result[key] !== null) throw new Error(`duplicate ${arg}`);
      result[key] = value;
      index += 1;
    } else {
      throw new Error(`unknown option: ${arg}`);
    }
  }
  if (!result.input) throw new Error('--input is required');
  if (result.expect && !DECISIONS.has(result.expect))
    throw new Error(`unsupported decision: ${result.expect}`);
  return result;
}

function loadCatalogs() {
  const operation = JSON.parse(fs.readFileSync(CATALOG_PATHS.operation, 'utf8'));
  return {
    modeCatalogDigest: sha256(fs.readFileSync(CATALOG_PATHS.mode)),
    operationCatalogDigest: sha256(fs.readFileSync(CATALOG_PATHS.operation)),
    routingCatalogDigest: sha256(fs.readFileSync(CATALOG_PATHS.routing)),
    primaryLadder: operation.transitionPolicy.primaryLadder,
    sessionControlSeparateBranch: operation.transitionPolicy.sessionControlSeparateBranch,
  };
}

function main(argv) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${error.message}\n${usage()}\n`);
    return 2;
  }
  let packet;
  try {
    packet = JSON.parse(fs.readFileSync(path.resolve(args.input), 'utf8'));
  } catch (error) {
    process.stderr.write(`unable to read input: ${error.message}\n`);
    return 2;
  }
  const report = evaluateTransition(packet, loadCatalogs());
  process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
  if (args.expect && report.decision !== args.expect) return 1;
  return report.structurallyValid ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { loadCatalogs, main, parseArgs };
