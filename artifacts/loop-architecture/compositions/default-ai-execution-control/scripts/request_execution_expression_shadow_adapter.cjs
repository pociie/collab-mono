#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  buildProjectionFixture,
  validateExpression,
} = require('./check_request_execution_expression.cjs');

const RUNTIME_CONSUMER_REF =
  '@collab/feature-agent-runtime/composition#runtimeExecutionPreparationUseCases';

function disabledShadow() {
  return {
    kind: 'runtime-request-execution-expression-shadow/v1',
    status: 'disabled',
    reportOnly: true,
    authorityEffect: 'none',
    acceptedAsExecutionEvidence: false,
    consumerRef: RUNTIME_CONSUMER_REF,
    findingCodes: [],
    rollbackDisposition: 'disable_request_execution_expression_shadow',
  };
}

function runtimeHandoffForProjection({
  request,
  composition,
  projection,
  requestRef,
  compositionRef,
  requestBytes,
  compositionBytes,
}) {
  const findings = validateExpression({
    request,
    composition,
    projection,
    requestRef,
    compositionRef,
    requestBytes,
    compositionBytes,
  });
  const disposition = projection.overall?.disposition;
  const status = findings.length
    ? 'invalid'
    : disposition === 'complete_expression'
      ? 'ready'
      : disposition === 'superseded'
        ? 'superseded'
        : 'hold';
  return {
    kind: 'runtime-request-execution-expression-shadow/v1',
    status,
    reportOnly: true,
    authorityEffect: 'none',
    acceptedAsExecutionEvidence: false,
    consumerRef: RUNTIME_CONSUMER_REF,
    projectionId: projection.projectionId,
    expressionDigest: projection.integrity?.digest,
    requestRevision: projection.requestBinding?.requestRevision,
    requestDigest: projection.requestBinding?.requestDigest,
    compositionRef: projection.compositionBinding?.compositionRef,
    compositionDigest: projection.compositionBinding?.compositionDigest,
    mode: projection.selection?.mode,
    topologyRequirement: projection.selection?.topologyRequirement,
    expressionDisposition: disposition,
    missingFactCount: projection.unresolved?.missingFactRefs?.length ?? 0,
    conflictCount: projection.unresolved?.conflictRefs?.length ?? 0,
    findingCodes: findings,
    rollbackDisposition: 'disable_request_execution_expression_shadow',
  };
}

function buildShadow({
  enabled = false,
  request,
  composition,
  requestRef,
  compositionRef,
  requestBytes,
  compositionBytes,
  mode = 'communication',
  topologyRequirement = 'none',
  projectionId = 'projection:request-execution-expression:runtime-shadow:v1',
}) {
  if (!enabled) return { expression: undefined, runtimeHandoff: disabledShadow() };
  const expression = buildProjectionFixture({
    request,
    composition,
    requestRef,
    compositionRef,
    requestBytes,
    compositionBytes,
    mode,
    topologyRequirement,
    projectionId,
  });
  return {
    expression,
    runtimeHandoff: runtimeHandoffForProjection({
      request,
      composition,
      projection: expression,
      requestRef,
      compositionRef,
      requestBytes,
      compositionBytes,
    }),
  };
}

function parseArgs(argv) {
  const result = { enabled: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--enabled') result.enabled = true;
    else if (
      ['--request', '--composition', '--mode', '--topology', '--projection-id'].includes(arg)
    ) {
      result[arg.slice(2)] = argv[index + 1];
      index += 1;
    }
  }
  return result;
}

function main(argv) {
  const args = parseArgs(argv);
  if (!args.enabled) {
    process.stdout.write(`${JSON.stringify(disabledShadow(), null, 2)}\n`);
    return 0;
  }
  if (!args.request || !args.composition || !args.mode || !args.topology) {
    process.stderr.write(
      'usage: request_execution_expression_shadow_adapter.cjs --enabled --request <request.json> --composition <composition.json> --mode <mode> --topology <topology> [--projection-id <id>]\n',
    );
    return 2;
  }
  try {
    const requestRef = path.resolve(args.request);
    const compositionRef = path.resolve(args.composition);
    const requestBytes = fs.readFileSync(requestRef);
    const compositionBytes = fs.readFileSync(compositionRef);
    const result = buildShadow({
      enabled: true,
      request: JSON.parse(requestBytes),
      composition: JSON.parse(compositionBytes),
      requestRef,
      compositionRef,
      requestBytes,
      compositionBytes,
      mode: args.mode,
      topologyRequirement: args.topology,
      projectionId: args['projection-id'],
    });
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return result.runtimeHandoff.status === 'invalid' ? 1 : 0;
  } catch (error) {
    process.stderr.write(`input_error:${error.message}\n`);
    return 2;
  }
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  RUNTIME_CONSUMER_REF,
  buildShadow,
  disabledShadow,
  runtimeHandoffForProjection,
};
