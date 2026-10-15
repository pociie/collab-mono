#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const YAML = require('yaml');

const packageRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(packageRoot, '../../../..');
const descriptorPath = path.join(packageRoot, 'artifact-plugin.json');
const schema = JSON.parse(fs.readFileSync(path.join(packageRoot, 'artifact-plugin.schema.json')));
const validateShape = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
const packageRef = path.relative(repositoryRoot, packageRoot).split(path.sep).join('/');
const expectedId = packageRef.replace(/^artifacts\/plugins\//, '');
const requiredAxes = [
  'domain_fit',
  'least_capability',
  'surface_freshness',
  'target_identity',
  'state_axis_separation',
  'source_scope_admission',
  'placement_collision',
  'shared_effect_serialization',
  'authority_effect',
  'recovery_reversibility',
  'evidence_privacy',
  'settlement_postcondition',
];
const portable = value =>
  typeof value === 'string' &&
  value.length > 0 &&
  !value.startsWith('/') &&
  !value.startsWith('~') &&
  !value.startsWith('file:') &&
  !value.includes('\\') &&
  !value.split('/').some(part => part === '.' || part === '..');
const filePart = ref => ref.split('#', 1)[0];
const same = (a, b) =>
  Array.isArray(a) &&
  Array.isArray(b) &&
  a.length === b.length &&
  a.every((value, index) => value === b[index]);

function parseFrontmatter(ref, issues) {
  const text = fs.readFileSync(path.join(repositoryRoot, ref), 'utf8');
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    issues.push('plugin.md: missing YAML front matter');
    return {};
  }
  try {
    return YAML.parse(match[1]);
  } catch (error) {
    issues.push(`plugin.md: invalid YAML: ${error.message}`);
    return {};
  }
}

function validateDescriptor(record, file = `${packageRef}/artifact-plugin.json`) {
  const issues = [];
  if (!validateShape(record))
    for (const error of validateShape.errors || [])
      issues.push(`${file}: schema ${error.instancePath || '/'} ${error.message}`);
  if (record.id !== expectedId) issues.push(`${file}: id must match ${expectedId}`);
  if (record.ownerRef !== 'artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml')
    issues.push(`${file}: lifecycle owner must be the Artifact Plugin Lifecycle Loop`);

  const bindings = [
    ...(record.capabilities?.skills || []).map(value => ['skill', value]),
    ...(record.capabilities?.tools || []).map(value => ['tool', value]),
  ];
  const keys = new Set();
  const membership = { required: [], conditional: [] };
  for (const [kind, binding] of bindings) {
    const key = `${kind}:${binding.id}`;
    if (keys.has(key)) issues.push(`${file}: duplicate capability ${key}`);
    keys.add(key);
    if (membership[binding.membership]) membership[binding.membership].push(key);
    for (const [label, ref] of [
      ['ref', binding.ref],
      ['ownerRef', binding.ownerRef],
    ]) {
      if (!portable(ref) || !fs.existsSync(path.join(repositoryRoot, filePart(ref))))
        issues.push(`${file}: ${key}.${label} is missing or nonportable`);
      if (
        binding.ownershipClass === 'external_surface' &&
        !filePart(ref).startsWith(`${packageRef}/`)
      )
        issues.push(`${file}: ${key}.${label} must be owned by its external-surface package`);
    }
    if (binding.ownershipClass !== 'external_surface')
      issues.push(`${file}: ${key} must declare external_surface ownership`);
    if (kind === 'tool') {
      for (const ref of [
        ...(binding.inputContractRefs || []),
        ...(binding.outputContractRefs || []),
      ])
        if (!portable(ref) || !fs.existsSync(path.join(repositoryRoot, filePart(ref))))
          issues.push(`${file}: ${key} contract ref is missing or nonportable`);
      if (
        binding.selectionOwnerRef !==
        'artifacts/agent-loop/execution-preparation/tool-capability-resolution/loop.yaml'
      )
        issues.push(`${file}: ${key} selection owner is invalid`);
      if (binding.safetyHints?.readOnlyHint !== (binding.effectClass === 'read_only'))
        issues.push(`${file}: ${key} readOnlyHint conflicts with effectClass`);
    }
  }
  for (const kind of ['skill', 'tool'])
    if (
      !bindings.some(([candidate, value]) => candidate === kind && value.membership === 'required')
    )
      issues.push(`${file}: at least one required ${kind} capability is required`);

  for (const ref of [
    record.discovery?.frontMatterRef,
    record.qualification?.schemaRef,
    record.qualification?.rubricRef,
    record.qualification?.operationPolicyRef,
    record.lifecycle?.policyRef,
    ...(record.qualification?.evidenceRefs || []),
  ]) {
    if (
      !portable(ref) ||
      !filePart(ref).startsWith(`${packageRef}/`) ||
      !fs.existsSync(path.join(repositoryRoot, filePart(ref)))
    )
      issues.push(`${file}: package contract ref must exist inside the package: ${ref}`);
  }

  const frontmatter = parseFrontmatter(record.discovery?.frontMatterRef, issues);
  if (frontmatter.name !== expectedId.split('/')[1])
    issues.push(`${file}: front matter name mismatch`);
  if (String(frontmatter.version) !== record.version)
    issues.push(`${file}: front matter version mismatch`);
  if (!same(frontmatter['work-kinds'], record.discovery?.workKinds))
    issues.push(`${file}: work-kinds mismatch`);
  if (
    !same(
      frontmatter.skills,
      (record.capabilities?.skills || []).map(item => item.id),
    )
  )
    issues.push(`${file}: skills mismatch`);
  if (
    !same(
      frontmatter.tools,
      (record.capabilities?.tools || []).map(item => item.id),
    )
  )
    issues.push(`${file}: tools mismatch`);
  if (!same(frontmatter['required-capabilities'], membership.required))
    issues.push(`${file}: required capability closure mismatch`);
  if (!same(frontmatter['conditional-capabilities'], membership.conditional))
    issues.push(`${file}: conditional capability closure mismatch`);
  if (!same(frontmatter['progressive-disclosure'], record.discovery?.progressiveDisclosure))
    issues.push(`${file}: progressive disclosure mismatch`);

  const rubric = JSON.parse(
    fs.readFileSync(path.join(repositoryRoot, record.qualification?.rubricRef)),
  );
  const axes = (rubric.mandatoryCriteria || []).map(item => item.id);
  if (
    rubric.pluginId !== record.id ||
    rubric.authorityEffect !== 'none' ||
    rubric.scoringPolicy !== 'non_compensatory_axes'
  )
    issues.push(`${file}: rubric identity or policy mismatch`);
  for (const axis of requiredAxes)
    if (!axes.includes(axis)) issues.push(`${file}: rubric missing mandatory axis ${axis}`);
  if (axes.length !== new Set(axes).size) issues.push(`${file}: duplicate rubric axis`);

  const manifest = JSON.parse(fs.readFileSync(path.join(packageRoot, '.codex-plugin/plugin.json')));
  if (
    manifest.name !== expectedId.split('/')[1] ||
    manifest.version !== record.version ||
    manifest.skills !== './skills/'
  )
    issues.push(`${file}: Codex host projection mismatch`);
  if (manifest.mcpServers || manifest.apps)
    issues.push(`${file}: reference-only Tools cannot be exposed as MCP or App capabilities`);
  if (record.runtimeArtifacts?.pluginLocalGenerated !== 'prohibited')
    issues.push(`${file}: Plugin-local generation must be prohibited`);

  function visit(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true }))
      if (entry.isDirectory()) {
        const target = path.join(directory, entry.name);
        if (entry.name === 'generated')
          issues.push(`${file}: Plugin-local generated directory is prohibited`);
        else visit(target);
      }
  }
  visit(packageRoot);
  return [...new Set(issues)].sort();
}

function checkPackage() {
  const record = JSON.parse(fs.readFileSync(descriptorPath));
  const issues = validateDescriptor(record);
  return { ok: issues.length === 0, issues, summary: { plugin: record.id } };
}

if (require.main === module) {
  const result = checkPackage();
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (result.ok) console.log(`Artifact Plugin check passed (${result.summary.plugin})`);
  else console.error(result.issues.join('\n'));
  process.exitCode = result.ok ? 0 : 1;
}

module.exports = { checkPackage, validateDescriptor };
