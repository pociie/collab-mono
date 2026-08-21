#!/usr/bin/env node

import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { inspectKnowledgeRepository } from './knowledge-repository-boundary-fitness.mjs';

const root = mkdtempSync(resolve(tmpdir(), 'knowledge-boundary-'));
try {
  for (const directory of ['artifacts/knowledge', 'docs/reference']) {
    mkdirSync(resolve(root, directory), { recursive: true });
  }
  writeFileSync(
    resolve(root, 'artifacts/knowledge/reusable.md'),
    '# Reusable\n\n- Knowledge ID: `knowledge:test:reusable`\n',
  );
  writeFileSync(
    resolve(root, 'artifacts/knowledge/index.md'),
    '# Index\n\n`knowledge:test:reusable`\n',
  );
  writeFileSync(resolve(root, 'artifacts/knowledge/README.md'), '# Readme\n');
  writeFileSync(
    resolve(root, 'docs/reference/projection.md'),
    '# Projection\n\n- Knowledge ID: `knowledge:test:projection`\n- Projection profile ref: `projection:test`\n\n## Verification Record\n',
  );
  writeFileSync(
    resolve(root, 'docs/reference/index.md'),
    '# Index\n\n`knowledge:test:projection`\n',
  );
  writeFileSync(resolve(root, 'docs/reference/README.md'), '# Readme\n');

  const valid = inspectKnowledgeRepository(root);
  assert.deepEqual(valid.blockingViolations, []);

  writeFileSync(
    resolve(root, 'docs/reference/projection.md'),
    '# Projection\n\n- Knowledge ID: `knowledge:test:reusable`\n- Projection profile ref: `projection:test`\n\n## Verification Record\n',
  );
  writeFileSync(resolve(root, 'docs/reference/index.md'), '# Index\n\n`knowledge:test:reusable`\n');
  const duplicate = inspectKnowledgeRepository(root);
  assert.ok(duplicate.blockingViolations.some(finding => finding.includes('identity collision')));
  console.log('knowledge repository boundary fitness tests: ok');
} finally {
  rmSync(root, { recursive: true, force: true });
}
