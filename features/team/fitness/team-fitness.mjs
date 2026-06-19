#!/usr/bin/env node
// features/team 아키텍처 경계 검사

import { execSync } from 'child_process';
import { strict as assert } from 'assert';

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

console.log('\nfeatures/team fitness checks\n');

// 1. domain/ 이 다른 feature를 직접 import하지 않는지
check('domain/ must not import other @collab/feature-* packages', () => {
  const result = grep('@collab/feature-', 'features/team/domain');
  assert.strictEqual(result.trim(), '', `Found inter-feature import in domain/:\n${result}`);
});

// 2. application/ 이 adapters를 import하지 않는지
check('application/ must not import from adapters/', () => {
  const result = grep('from.*adapters/', 'features/team/application');
  assert.strictEqual(result.trim(), '', `Found adapter import in application/:\n${result}`);
});

// 3. agent-acl/ 외의 team 코드가 features/agent를 import하지 않는지
check('Only agent-acl/ may import @collab/feature-agent', () => {
  const result = grep('@collab/feature-agent', 'features/team --include="*.ts"');
  const violations = result
    .split('\n')
    .filter(l => l.trim() && !l.includes('agent-acl'));
  assert.strictEqual(
    violations.length,
    0,
    `Found unauthorized @collab/feature-agent import:\n${violations.join('\n')}`,
  );
});

// 4. engine.ts / index.ts 만 adapters를 import할 수 있는지 (domain, application은 불가)
check('index.ts must not export adapter implementations', () => {
  const result = grep('from.*adapters/', 'features/team/index.ts');
  assert.strictEqual(result.trim(), '', `index.ts exports adapter:\n${result}`);
});

// 5. domain/ 은 application/ 을 import하지 않는지
check('domain/ must not import application/', () => {
  const result = grep('from.*application/', 'features/team/domain');
  assert.strictEqual(result.trim(), '', `Found application import in domain/:\n${result}`);
});

console.log(`\n${passed + failed} checks: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
