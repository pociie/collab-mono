#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  reportForV2,
  resolveAdapterChain,
} = require('./check_workflow_pattern_execution_record_v2.cjs');
const {
  registries,
} = require('../../../../loop-architecture/package/workflow-pattern-registry-contract/scripts/check_workflow_pattern_registries.cjs');

function executionPlan(record, records = registries()) {
  const report = reportForV2('<memory>', record, records);
  if (!report.executable)
    return {
      kind: 'workflow-pattern-execution-plan/v2',
      status: 'report_only',
      authorityEffect: 'none',
      executable: false,
      findings: report.findings,
    };
  const kernel = records.kernels.kernels.find(item => item.kernelId === record.pattern.kernelId);
  const strategy = records.strategies.strategies.find(
    item => item.strategyId === record.executionStrategy.strategyId,
  );
  const adapterChain = resolveAdapterChain(
    record.deliveryResolution.adapterId,
    records.delivery,
  ).map(item => item.adapterId);
  return {
    kind: 'workflow-pattern-execution-plan/v2',
    status: 'report_only',
    authorityEffect: 'none',
    executable: true,
    kernelId: kernel.kernelId,
    semanticValidatorId: kernel.semanticValidatorId,
    strategyId: strategy.strategyId,
    executionSurfaceCategory: strategy.executionSurfaceCategory,
    adapterChain,
    unitOrder: record.executionUnits.map(unit => unit.unitRef),
    handoffOrder: record.handoffs.map(handoff => handoff.handoffRef),
    limitations: [
      'This plan performs no worker, provider, authority, validation, acceptance, delivery, or settlement effect.',
    ],
  };
}
function main(argv) {
  const file = argv.find(arg => !arg.startsWith('--'));
  if (!file) {
    process.stderr.write('usage: execute_workflow_pattern_v2.cjs [--pretty] <record.json>\n');
    return 2;
  }
  const record = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  const plan = executionPlan(record);
  process.stdout.write(`${JSON.stringify(plan, null, argv.includes('--pretty') ? 2 : 0)}\n`);
  return plan.executable ? 0 : 1;
}
if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { executionPlan };
