#!/usr/bin/env node
import * as grpc from '@grpc/grpc-js';
import { parseOptions } from '../local-smoke/local-service-common.mjs';

function log(message) {
  console.log(`[wait-on-grpc] ${message}`);
}

const options = parseOptions(process.argv.slice(2));
const name = options.name || 'grpc-service';
const address = options.address || options.url;
const timeoutMs = Number(options.timeout_ms ?? 60000);

if (!address || typeof address !== 'string') {
  console.error('[wait-on-grpc] --address is required.');
  process.exit(1);
}

const startedAt = Date.now();
const deadline = new Date(startedAt + timeoutMs);
const client = new grpc.Client(address, grpc.credentials.createInsecure());

try {
  await new Promise((resolve, reject) => {
    client.waitForReady(deadline, error => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
  log(`${name} ready at ${address} in ${Date.now() - startedAt}ms`);
} catch (error) {
  console.error(
    `[wait-on-grpc] ${name} was not ready at ${address} within ${timeoutMs}ms: ${
      error instanceof Error ? error.message : String(error)
    }`,
  );
  process.exitCode = 1;
} finally {
  client.close();
}
