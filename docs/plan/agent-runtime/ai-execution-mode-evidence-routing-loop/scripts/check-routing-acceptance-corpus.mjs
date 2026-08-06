import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const corpusPath = resolve(root, 'contracts/routing-acceptance-corpus-v1.json');
const corpus = JSON.parse(readFileSync(corpusPath, 'utf8'));

const expected = {
  purposes: [
    'explain',
    'research',
    'diagnose',
    'plan',
    'design',
    'implement',
    'refactor',
    'validate',
    'integrate',
    'monitor',
    'recover',
    'deliver',
  ],
  modes: [
    'communication',
    'investigation',
    'single_task',
    'loop',
    'orchestration',
    'session_control',
  ],
  workstreams: [
    'planning',
    'design',
    'implementation',
    'review',
    'validation_testing',
    'security',
    'data_migration',
    'integration',
    'delivery',
    'operations',
    'documentation',
    'frontend_implementation',
    'backend_implementation',
    'performance',
  ],
  patterns: [
    'pipeline',
    'fan_out_fan_in',
    'expert_pool',
    'generator_validator',
    'supervisor',
    'hierarchical_delegation',
  ],
  unresolved: ['require_context', 'allow_degraded', 'require_approval', 'rescope', 'block'],
};

const issues = [];
const fixtureIds = new Set();
const observed = Object.fromEntries(Object.keys(expected).map(key => [key, new Set()]));
const polarity = Object.fromEntries(['modes', 'patterns'].map(key => [key, new Map()]));

if (corpus.status !== 'report_only' || corpus.authorityEffect !== 'none') {
  issues.push('corpus must remain report_only with authorityEffect none');
}
if (
  corpus.assertionPolicy?.candidateOnly !== true ||
  corpus.assertionPolicy?.zeroEffectiveEffectsFromPrompt !== true
) {
  issues.push('corpus must enforce candidate-only zero-effect routing');
}

for (const fixture of corpus.fixtures ?? []) {
  if (typeof fixture.id !== 'string' || !fixture.id) {
    issues.push('fixture id is missing');
    continue;
  }
  if (fixtureIds.has(fixture.id)) issues.push(`duplicate fixture id: ${fixture.id}`);
  fixtureIds.add(fixture.id);
  for (const slice of fixture.expectedSlices ?? []) {
    const negative = slice.unresolved !== null && slice.unresolved !== undefined;
    for (const key of ['purposes', 'modes', 'workstreams', 'patterns']) {
      for (const value of slice[key] ?? []) observed[key].add(value);
    }
    if (slice.unresolved) observed.unresolved.add(slice.unresolved);
    for (const key of ['modes', 'patterns']) {
      for (const value of slice[key] ?? []) {
        const states = polarity[key].get(value) ?? { positive: false, negative: false };
        states[negative ? 'negative' : 'positive'] = true;
        polarity[key].set(value, states);
      }
    }
  }
}

for (const [key, values] of Object.entries(expected)) {
  for (const value of values) {
    if (!observed[key].has(value)) issues.push(`missing ${key} coverage: ${value}`);
  }
}
for (const key of ['modes', 'patterns']) {
  for (const value of expected[key]) {
    const states = polarity[key].get(value);
    if (!states?.positive) issues.push(`missing positive ${key} fixture: ${value}`);
    if (!states?.negative) issues.push(`missing negative ${key} fixture: ${value}`);
  }
}

const requiredForbiddenOutputs = [
  'effectiveAuthority',
  'resolvedBinding',
  'providerSelection',
  'modelSelection',
  'commitOwner',
  'completionClaim',
];
for (const output of requiredForbiddenOutputs) {
  if (!corpus.assertionPolicy?.forbiddenPromptOutputs?.includes(output)) {
    issues.push(`missing forbidden prompt output: ${output}`);
  }
}

const report = {
  corpusVersion: corpus.corpusVersion,
  fixtureCount: fixtureIds.size,
  coverage: Object.fromEntries(
    Object.entries(observed).map(([key, values]) => [key, [...values].sort()]),
  ),
  positiveNegative: Object.fromEntries(
    Object.entries(polarity).map(([key, values]) => [key, Object.fromEntries(values)]),
  ),
  issues,
};

if (process.argv.includes('--json')) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} else if (issues.length === 0) {
  process.stdout.write(
    `routing acceptance corpus passed (${fixtureIds.size} fixtures; ` +
      `${observed.purposes.size} purposes; ${observed.modes.size} modes; ` +
      `${observed.patterns.size} patterns)\n`,
  );
} else {
  for (const issue of issues) process.stdout.write(`ISSUE: ${issue}\n`);
}

process.exitCode = issues.length === 0 ? 0 : 1;
