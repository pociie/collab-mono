#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');
const { evaluateComposition, sha256 } = require('./multi_turn_mode_composition.cjs');

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..', '..', '..', '..');
const PACKAGE_ROOT = path.resolve(__dirname, '..');
const POLICY_PATH = path.join(PACKAGE_ROOT, 'vocabularies/mode-composition-policy-policy.json');
const SCHEMA_PATH = path.join(PACKAGE_ROOT, 'schemas/multi-turn-mode-composition.schema.json');

function usage() {
  return 'Usage: check_multi_turn_mode_composition.cjs --input <packet.json> [--pretty] [--expect eligible_report_only|require_context|blocked]';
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
  if (
    result.expect &&
    !['eligible_report_only', 'require_context', 'blocked'].includes(result.expect)
  ) {
    throw new Error(`unsupported decision: ${result.expect}`);
  }
  return result;
}

function readRelative(ref) {
  return fs.readFileSync(path.join(REPO_ROOT, ref));
}

function loadInputs() {
  const policy = JSON.parse(fs.readFileSync(POLICY_PATH, 'utf8'));
  const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const validateSchema = ajv.compile(schema);
  const refs = policy.sourceRefs;
  const expectedBindings = {
    modeCatalogRef: refs.modes,
    modeCatalogDigest: sha256(readRelative(refs.modes)),
    operationCatalogRef: refs.operations,
    operationCatalogDigest: sha256(readRelative(refs.operations)),
    routingCatalogRef: refs.routing,
    routingCatalogDigest: sha256(readRelative(refs.routing)),
    transitionContractRef: refs.transitions,
    transitionContractDigest: sha256(readRelative(refs.transitions)),
    contextToolMemorySchemaRef: refs.contextToolMemory,
    contextToolMemorySchemaDigest: sha256(readRelative(refs.contextToolMemory)),
    compositionCatalogRef:
      'artifacts/agent-loop/meta/mode-aware-prompt-assistance/mode-composition/vocabularies/mode-composition-policy-policy.json',
    compositionCatalogDigest: sha256(fs.readFileSync(POLICY_PATH)),
  };
  return {
    policy,
    schema,
    validateSchema,
    expectedBindings,
    sourceCatalogs: {
      mode: JSON.parse(readRelative(refs.modes)),
      operation: JSON.parse(readRelative(refs.operations)),
      routing: JSON.parse(readRelative(refs.routing)),
    },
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
  const report = evaluateComposition(packet, loadInputs());
  process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
  if (args.expect && report.decision !== args.expect) return 1;
  return report.structurallyValid ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { loadInputs, main, parseArgs };
