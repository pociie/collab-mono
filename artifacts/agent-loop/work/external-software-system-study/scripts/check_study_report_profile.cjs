#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const root = process.cwd();
const unitRoot = 'artifacts/agent-loop/work/external-software-system-study';
const defaultProfileRef = `${unitRoot}/examples/claude-code-internals-study.report-production-profile.example.json`;
const schemaRef = `${unitRoot}/schemas/study-report-production-profile.schema.json`;
const readJson = ref => JSON.parse(fs.readFileSync(path.resolve(root, ref), 'utf8'));
const resolves = ref =>
  typeof ref === 'string' &&
  !ref.includes('<run-id>') &&
  fs.existsSync(path.resolve(root, ref.split('#', 1)[0]));
const add = (issues, location, message) => issues.push(`${location}: ${message}`);

const requiredSections = new Set([
  'report-purpose',
  'executive-model',
  'evidence-and-version-boundary',
  'prerequisite-primer',
  'analysis-method',
  'system-map',
  'domain-deep-dives',
  'end-to-end-trace',
  'failures-recovery-and-security',
  'conflicts-limits-and-unknowns',
  'study-exercises-and-explain-back',
  'glossary',
  'sources-and-code-anchors',
]);

function checkProfileValue(profile) {
  const issues = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(readJson(schemaRef));
  if (!validate(profile))
    for (const error of validate.errors || [])
      add(issues, 'profile', `schema ${error.instancePath || '/'} ${error.message}`);

  const observedSections = new Set(profile.manuscript?.requiredSectionIds || []);
  for (const id of requiredSections)
    if (!observedSections.has(id)) add(issues, 'profile', `missing protected section ${id}`);

  for (const field of ['rendererRef', 'stylesheetRef'])
    if (!resolves(profile.production?.[field]))
      add(issues, 'profile', `${field} must resolve to a repository-owned candidate`);

  const deterministicChecks = new Set(profile.validation?.requiredDeterministicChecks || []);
  for (const fragment of [
    'required-section',
    'overflow',
    'pdf-header',
    'descriptive-links',
    'document-title',
    'no-external-network',
    'privacy',
  ])
    if (![...deterministicChecks].some(value => value.includes(fragment)))
      add(issues, 'profile', `deterministic validation omits ${fragment}`);

  const independentChecks = new Set(profile.validation?.requiredIndependentChecks || []);
  for (const fragment of ['claim-to-evidence', 'actual-pdf-page', 'screen-reader', 'explain-back'])
    if (![...independentChecks].some(value => value.includes(fragment)))
      add(issues, 'profile', `independent validation omits ${fragment}`);

  const completionEvidence = profile.continuity?.completionEvidenceRefs || [];
  for (const fragment of [
    'mandatory-chapters',
    'frozen-manuscript-and-pdf-digests',
    'actual-pdf-visual',
    'resources-settled',
  ])
    if (!completionEvidence.some(value => value.includes(fragment)))
      add(issues, 'profile', `completion evidence omits ${fragment}`);

  const earlySignals = profile.continuity?.prematureCompletionSignals || [];
  for (const fragment of ['worker-done', 'pdf-file-exists', 'checker-pass', 'short-runtime'])
    if (!earlySignals.some(value => value.includes(fragment)))
      add(issues, 'profile', `premature-completion protection omits ${fragment}`);

  const gaps = profile.production?.knownCapabilityGaps || [];
  if (!gaps.some(value => value.includes('actual-pdf-text')))
    add(issues, 'profile', 'known capability gaps must preserve actual-PDF text inspection');
  if (!gaps.some(value => value.includes('font')))
    add(issues, 'profile', 'known capability gaps must preserve font qualification');
  if (profile.production?.archivalProfile === 'pdfa_2u')
    for (const required of ['veraPDF', 'ICC', 'converter'])
      if (!JSON.stringify(profile).toLowerCase().includes(required.toLowerCase()))
        add(issues, 'profile', `PDF/A-2u selection requires explicit ${required} evidence`);

  return issues;
}

function checkProfile(ref = defaultProfileRef) {
  return checkProfileValue(readJson(ref));
}

if (require.main === module) {
  const ref = process.argv[2] || defaultProfileRef;
  let issues;
  try {
    issues = checkProfile(ref);
  } catch (error) {
    issues = [`checker: ${error.message}`];
  }
  if (issues.length) {
    console.error(`Study report profile failed with ${issues.length} issue(s):`);
    for (const issue of issues) console.error(`- ${issue}`);
    process.exitCode = 1;
  } else {
    console.log(`Study report profile passed: ${ref}`);
  }
}

module.exports = { checkProfile, checkProfileValue };
