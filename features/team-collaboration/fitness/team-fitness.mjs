#!/usr/bin/env node
// features/team-collaboration 아키텍처 경계 검사

import { execSync } from 'child_process';
import { strict as assert } from 'assert';
import { moduleFile, modulePath } from '../../fitness/fitness-helpers.mjs';

let passed = 0;
let failed = 0;

const check = (label, fn) => {
  try {
    fn();
    console.log(`  ✓ ${label}`);
    passed++;
  } catch (e) {
    console.error(`  ✗ ${label}`);
    console.error(`    ${e.message}`);
    failed++;
  }
};

const grep = (pattern, path, flags = '') => {
  try {
    return execSync(
      `grep -rn ${flags} "${pattern}" ${path} --include="*.ts" 2>/dev/null`,
      { encoding: 'utf8' },
    );
  } catch {
    return '';
  }
};

const teamRoot = modulePath('feature-team-collaboration');
const teamFile = path => moduleFile('feature-team-collaboration', path);

console.log('\nfeatures/team-collaboration fitness checks\n');

// 1. domain/ 이 다른 feature를 직접 import하지 않는지
check('domain/ must not import other @collab/feature-* packages', () => {
  const result = grep('@collab/feature-', teamFile('domain'));
  assert.strictEqual(result.trim(), '', `Found inter-feature import in domain/:\n${result}`);
});

// 2. application/ 이 adapters를 import하지 않는지
check('application/ must not import from adapters/', () => {
  const result = grep('from.*adapters/', teamFile('application'));
  assert.strictEqual(result.trim(), '', `Found adapter import in application/:\n${result}`);
});

// 3. agent-acl/ 외의 team 코드가 features/agent-runtime를 import하지 않는지
check('Only agent-acl/ and agent-runtime adapter may import @collab/feature-agent-runtime', () => {
  const result = grep('@collab/feature-agent-runtime', `${teamRoot} --include="*.ts"`);
  const violations = result
    .split('\n')
    .filter(l => l.trim() && !l.includes('agent-acl') && !l.includes('agent-runtime'));
  assert.strictEqual(
    violations.length,
    0,
    `Found unauthorized @collab/feature-agent-runtime import:\n${violations.join('\n')}`,
  );
});

// 4. engine.ts / index.ts 만 adapters를 import할 수 있는지 (domain, application은 불가)
check('index.ts must not export adapter implementations', () => {
  const result = grep('from.*adapters/', teamFile('index.ts'));
  assert.strictEqual(result.trim(), '', `index.ts exports adapter:\n${result}`);
});

// 5. domain/ 은 application/ 을 import하지 않는지
check('domain/ must not import application/', () => {
  const result = grep('from.*application/', teamFile('domain'));
  assert.strictEqual(result.trim(), '', `Found application import in domain/:\n${result}`);
});

check('domain/ and application/ must not import transport contracts or runtime SDKs', () => {
  const result = [
    grep('@collab/team-contracts\\|@nestjs\\|@notionhq/client\\|from.*yaml', teamFile('domain'), '-E'),
    grep('@collab/team-contracts\\|@nestjs\\|@notionhq/client\\|from.*yaml', teamFile('application'), '-E'),
  ].filter(Boolean).join('\n');
  assert.strictEqual(result.trim(), '', `Found transport/runtime import in core layers:\n${result}`);
});

check('storage SDK imports stay in outbound adapters or server entry', () => {
  const result = grep('@notionhq/client\\|from.*yaml', `${teamRoot} --include="*.ts"`, '-E');
  const violations = result
    .split('\n')
    .filter(l => l.trim())
    .filter(l => !l.includes('/adapters/outbound/') && !l.includes('/server.ts:'));
  assert.strictEqual(
    violations.length,
    0,
    `Found storage SDK import outside outbound adapters:\n${violations.join('\n')}`,
  );
});

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
