#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const YAML = require('yaml');
const root = path.resolve(__dirname, '..');
const repo = path.resolve(root, '../../../..');
const packageRef = 'artifacts/plugins/tooling/container-build-delivery';
const file = `${packageRef}/artifact-plugin.json`;
const schema = JSON.parse(fs.readFileSync(path.join(root, 'artifact-plugin.schema.json')));
const shape = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
const axes = [
  'domain_fit',
  'least_capability',
  'surface_freshness',
  'target_identity',
  'state_axis_separation',
  'build_resource_claim',
  'generated_output_boundary',
  'shared_effect_serialization',
  'authority_effect',
  'recovery_reversibility',
  'evidence_privacy',
  'settlement_postcondition',
];
const portable = ref =>
  typeof ref === 'string' &&
  ref &&
  !ref.startsWith('/') &&
  !ref.startsWith('~') &&
  !ref.startsWith('file:') &&
  !ref.includes('\\') &&
  !ref.split('/').some(part => part === '.' || part === '..');
const target = ref => path.join(repo, ref.split('#', 1)[0]);
const same = (a, b) =>
  Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => v === b[i]);

function validateDescriptor(record) {
  const issues = [];
  if (!shape(record))
    for (const error of shape.errors || [])
      issues.push(`${file}: schema ${error.instancePath || '/'} ${error.message}`);
  if (record.ownerRef !== 'artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml')
    issues.push(`${file}: invalid lifecycle owner`);
  const bindings = [
    ...(record.capabilities?.skills || []).map(v => ['skill', v]),
    ...(record.capabilities?.tools || []).map(v => ['tool', v]),
  ];
  const members = { required: [], conditional: [] };
  for (const [kind, value] of bindings) {
    const key = `${kind}:${value.id}`;
    if (members[value.membership]) members[value.membership].push(key);
    if (value.ownershipClass !== 'external_surface')
      issues.push(`${file}: ${key} ownershipClass must be external_surface`);
    for (const ref of [value.ref, value.ownerRef])
      if (
        !portable(ref) ||
        !ref.split('#', 1)[0].startsWith(`${packageRef}/`) ||
        !fs.existsSync(target(ref))
      )
        issues.push(`${file}: ${key} must be owned by its external-surface package`);
    if (kind === 'tool') {
      if (
        value.selectionOwnerRef !==
        'artifacts/agent-loop/execution-preparation/tool-capability-resolution/loop.yaml'
      )
        issues.push(`${file}: ${key} invalid selection owner`);
      if (value.safetyHints?.readOnlyHint !== (value.effectClass === 'read_only'))
        issues.push(`${file}: ${key} readOnlyHint conflicts with effectClass`);
      for (const ref of [...(value.inputContractRefs || []), ...(value.outputContractRefs || [])])
        if (!portable(ref) || !fs.existsSync(target(ref)))
          issues.push(`${file}: ${key} missing contract ref`);
    }
  }
  for (const kind of ['skill', 'tool'])
    if (!bindings.some(([k, v]) => k === kind && v.membership === 'required'))
      issues.push(`${file}: at least one required ${kind} capability is required`);
  for (const ref of [
    record.discovery?.frontMatterRef,
    record.qualification?.schemaRef,
    record.qualification?.rubricRef,
    record.qualification?.operationPolicyRef,
    record.lifecycle?.policyRef,
    ...(record.qualification?.evidenceRefs || []),
  ])
    if (!portable(ref) || !ref.startsWith(`${packageRef}/`) || !fs.existsSync(target(ref)))
      issues.push(`${file}: invalid package-local contract ref ${ref}`);

  const source = fs.readFileSync(target(record.discovery.frontMatterRef), 'utf8');
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const frontmatter = match ? YAML.parse(match[1]) : {};
  if (!match) issues.push(`${file}: missing discovery front matter`);
  if (
    frontmatter.name !== 'container-build-delivery' ||
    String(frontmatter.version) !== record.version
  )
    issues.push(`${file}: front matter identity mismatch`);
  if (
    !same(frontmatter['work-kinds'], record.discovery.workKinds) ||
    !same(
      frontmatter.skills,
      record.capabilities.skills.map(v => v.id),
    ) ||
    !same(
      frontmatter.tools,
      record.capabilities.tools.map(v => v.id),
    ) ||
    !same(frontmatter['required-capabilities'], members.required) ||
    !same(frontmatter['conditional-capabilities'], members.conditional) ||
    !same(frontmatter['progressive-disclosure'], record.discovery.progressiveDisclosure)
  )
    issues.push(`${file}: front matter capability projection mismatch`);
  const rubric = JSON.parse(fs.readFileSync(target(record.qualification.rubricRef)));
  const actualAxes = (rubric.mandatoryCriteria || []).map(v => v.id);
  if (
    rubric.pluginId !== record.id ||
    rubric.scoringPolicy !== 'non_compensatory_axes' ||
    rubric.authorityEffect !== 'none'
  )
    issues.push(`${file}: rubric identity mismatch`);
  for (const axis of axes)
    if (!actualAxes.includes(axis)) issues.push(`${file}: rubric missing mandatory axis ${axis}`);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, '.codex-plugin/plugin.json')));
  if (
    manifest.name !== 'container-build-delivery' ||
    manifest.version !== record.version ||
    manifest.skills !== './skills/' ||
    manifest.mcpServers ||
    manifest.apps
  )
    issues.push(`${file}: Codex projection mismatch`);
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }))
      if (entry.isDirectory()) {
        if (entry.name === 'generated')
          issues.push(`${file}: Plugin-local generated directory is prohibited`);
        else visit(path.join(dir, entry.name));
      }
  }
  visit(root);
  return [...new Set(issues)].sort();
}

function checkPackage() {
  const record = JSON.parse(fs.readFileSync(path.join(root, 'artifact-plugin.json')));
  const issues = validateDescriptor(record);
  return { ok: !issues.length, issues };
}
if (require.main === module) {
  const result = checkPackage();
  if (result.ok) console.log('Artifact Plugin check passed (tooling/container-build-delivery)');
  else console.error(result.issues.join('\n'));
  process.exitCode = result.ok ? 0 : 1;
}
module.exports = { checkPackage, validateDescriptor };
