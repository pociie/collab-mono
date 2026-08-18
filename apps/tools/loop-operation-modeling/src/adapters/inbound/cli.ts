#!/usr/bin/env node
import { createOperationDocumentGraphInspector, createPhaseTransitionEvaluator } from '../../composition/index.js';
import { LoopOperationModelingCli, NodeCliFileReader } from './loop-operation-modeling-cli.js';

const main = async (): Promise<void> => {
  const cli = new LoopOperationModelingCli(
    new NodeCliFileReader(),
    createOperationDocumentGraphInspector(),
    createPhaseTransitionEvaluator(),
  );
  const execution = await cli.execute(process.argv.slice(2));
  if (execution.stdout) process.stdout.write(execution.stdout);
  if (execution.stderr) process.stderr.write(execution.stderr);
  process.exitCode = execution.exitCode;
};

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 2;
});
