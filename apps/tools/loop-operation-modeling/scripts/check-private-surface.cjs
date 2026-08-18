#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const manifest = require('../package.json');

async function main() {
  assert.deepEqual(manifest.exports, {}, 'the package root exports map must remain closed');
  assert.equal(manifest.main, undefined, 'the private tool must not expose main');
  assert.equal(manifest.types, undefined, 'the private tool must not expose root types');
  assert.equal(manifest.bin['collab-loop-model'], './dist/adapters/inbound/cli.js');
  try {
    await import('@collab/tool-loop-operation-modeling');
    throw new Error('the private package root unexpectedly resolved');
  } catch (error) {
    assert.equal(error.code, 'ERR_PACKAGE_PATH_NOT_EXPORTED');
  }
  process.stdout.write('private package surface is closed\n');
}

main().catch(error => {
  process.stderr.write(`${error.stack ?? error}\n`);
  process.exitCode = 1;
});
