#!/usr/bin/env node
// @ts-check
import { errorMessage } from '../../pipeline/contracts.mjs';
import { createNodeVerificationEnvironment } from './node-verification-environment.mjs';
import { createVerificationRunner, parseVerificationActionId } from './verification-operation.mjs';

const [requestedAction, ...argv] = process.argv.slice(2);

try {
  const run = createVerificationRunner(createNodeVerificationEnvironment());
  run(parseVerificationActionId(requestedAction), {
    affected: argv.includes('--affected'),
    args: argv.filter(argument => argument !== '--affected'),
  });
} catch (error) {
  console.error(`[run-verification] ${errorMessage(error)}`);
  process.exitCode = 1;
}
