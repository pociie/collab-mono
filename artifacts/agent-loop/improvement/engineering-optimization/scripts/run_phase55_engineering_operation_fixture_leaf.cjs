#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  buildCandidate,
  PHASE60_REF,
} = require('../../../execution-preparation/tool-capability-resolution/tool-adapter/scripts/phase55_engineering_operation_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
const phase60Path = path.join(repoRoot, PHASE60_REF);
const { phase60 } = buildCandidate(repoRoot);
const phase60Bytes = Buffer.from(`${JSON.stringify(phase60, null, 2)}\n`);
const originalReadFileSync = fs.readFileSync;

fs.readFileSync = function readFileSyncWithCurrentPhase60(file, options) {
  if (path.resolve(file) !== phase60Path) return originalReadFileSync(file, options);
  if (typeof options === 'string') return phase60Bytes.toString(options);
  if (options?.encoding) return phase60Bytes.toString(options.encoding);
  return Buffer.from(phase60Bytes);
};

require('../../../execution-preparation/tool-capability-resolution/tool-adapter/scripts/test_check_engineering_operation_binding.cjs');
