#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const YAML = require('yaml');

const root = process.cwd();
const pluginRoot = path.join(root, 'artifacts/plugins');
const schema = JSON.parse(
  fs.readFileSync(path.join(pluginRoot, 'spec/schemas/artifact-plugin.schema.json'), 'utf8'),
);
const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
const validateShape = ajv.compile(schema);
const requiredForbiddenAttributes = new Set([
  'prompt',
  'user',
  'task',
  'run',
  'worktree',
  'path',
  'branch',
  'commit',
  'digest',
]);

const posix = value => value.split(path.sep).join('/');
const add = (issues, file, message) => issues.push(`${file}: ${message}`);
const filePart = value => value.split('#', 1)[0];
const portable = value =>
  typeof value === 'string' &&
  value.length > 0 &&
  !value.startsWith('/') &&
  !value.startsWith('~') &&
  !value.startsWith('file:') &&
  !value.includes('\\') &&
  !value.split('/').includes('..');

function walk(directory, predicate) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target, predicate) : predicate(target) ? [target] : [];
  });
}

function schemaIssues(record, file) {
  if (validateShape(record)) return [];
  return (validateShape.errors || []).map(
    error => `${file}: schema ${error.instancePath || '/'} ${error.message}`,
  );
}

function requireRef(issues, file, ref, label, repositoryRoot = root) {
  if (!portable(ref) || !fs.existsSync(path.join(repositoryRoot, filePart(ref))))
    add(issues, file, `${label} is missing or nonportable: ${ref}`);
}

function capabilityKinds(record) {
  return new Set([
    ...(record.capabilities?.skills?.length ? ['skill'] : []),
    ...(record.capabilities?.tools?.length ? ['tool'] : []),
    ...(record.capabilities?.mcpServers?.length ? ['mcp'] : []),
    ...(record.capabilities?.apps?.length ? ['app'] : []),
  ]);
}

function validateDescriptor(record, file, repositoryRoot = root) {
  const issues = schemaIssues(record, file);
  const descriptorDir = path.posix.dirname(file);
  const expectedId = descriptorDir.replace(/^artifacts\/plugins\//, '');
  if (record.id !== expectedId) add(issues, file, `id must match descriptor path: ${expectedId}`);

  requireRef(issues, file, record.ownerRef, 'ownerRef', repositoryRoot);
  const declaredKinds = capabilityKinds(record);
  const allBindings = [
    ...(record.capabilities?.skills || []).map(value => ['skill', value]),
    ...(record.capabilities?.tools || []).map(value => ['tool', value]),
    ...(record.capabilities?.mcpServers || []).map(value => ['mcp', value]),
    ...(record.capabilities?.apps || []).map(value => ['app', value]),
  ];
  const bindingIds = new Set();
  for (const [kind, binding] of allBindings) {
    if (bindingIds.has(`${kind}:${binding.id}`))
      add(issues, file, `duplicate ${kind} id ${binding.id}`);
    bindingIds.add(`${kind}:${binding.id}`);
    for (const [label, ref] of [
      [`${kind}.${binding.id}.ref`, binding.ref],
      [`${kind}.${binding.id}.ownerRef`, binding.ownerRef],
    ])
      requireRef(issues, file, ref, label, repositoryRoot);
    if (typeof binding.ref === 'string' && binding.ref.startsWith('artifacts/plugins/'))
      add(issues, file, `${kind}.${binding.id} must bind a native owner outside artifacts/plugins`);
    if (kind === 'skill' && !binding.ref.endsWith('/SKILL.md'))
      add(issues, file, `skill.${binding.id}.ref must end in /SKILL.md`);
    if (
      kind === 'skill' &&
      typeof binding.ref === 'string' &&
      fs.existsSync(path.join(repositoryRoot, binding.ref))
    ) {
      const skillText = fs.readFileSync(path.join(repositoryRoot, binding.ref), 'utf8');
      const frontmatter = skillText.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
      if (!frontmatter)
        add(issues, file, `skill.${binding.id} must have portable YAML frontmatter`);
      else {
        const metadata = YAML.parse(frontmatter[1]);
        if (metadata?.name !== binding.id)
          add(issues, file, `skill.${binding.id} frontmatter name must match binding id`);
        if (typeof metadata?.description !== 'string' || metadata.description.trim().length === 0)
          add(issues, file, `skill.${binding.id} frontmatter description is required`);
      }
    }
    if (kind === 'tool') {
      for (const ref of binding.inputContractRefs || [])
        requireRef(issues, file, ref, `tool.${binding.id}.inputContractRef`, repositoryRoot);
      for (const ref of binding.outputContractRefs || [])
        requireRef(issues, file, ref, `tool.${binding.id}.outputContractRef`, repositoryRoot);
      requireRef(
        issues,
        file,
        binding.selectionOwnerRef,
        `tool.${binding.id}.selectionOwnerRef`,
        repositoryRoot,
      );
    }
    if (kind === 'mcp' || kind === 'app') {
      requireRef(
        issues,
        file,
        binding.adapterManifestRef,
        `${kind}.adapterManifestRef`,
        repositoryRoot,
      );
      requireRef(issues, file, binding.trustPolicyRef, `${kind}.trustPolicyRef`, repositoryRoot);
    }
  }

  for (const projection of record.hostProjections || []) {
    requireRef(issues, file, projection.manifestRef, 'hostProjection.manifestRef', repositoryRoot);
    if (!projection.manifestRef.startsWith(`${descriptorDir}/`))
      add(issues, file, 'host projection manifest must live inside its Plugin directory');
    const exposed = new Set(projection.exposedCapabilityKinds || []);
    const referenceOnly = new Set(projection.referenceOnlyCapabilityKinds || []);
    for (const kind of exposed) {
      if (referenceOnly.has(kind))
        add(issues, file, `host ${projection.host} marks ${kind} both exposed and reference-only`);
      if (!declaredKinds.has(kind))
        add(issues, file, `host ${projection.host} exposes undeclared ${kind}`);
    }
    for (const kind of referenceOnly)
      if (!declaredKinds.has(kind))
        add(issues, file, `host ${projection.host} references undeclared ${kind}`);
    if (
      projection.host === 'codex' &&
      fs.existsSync(path.join(repositoryRoot, projection.manifestRef))
    ) {
      const manifest = JSON.parse(
        fs.readFileSync(path.join(repositoryRoot, projection.manifestRef), 'utf8'),
      );
      const expectedName = record.id.split('/')[1];
      if (manifest.name !== expectedName)
        add(issues, file, `Codex manifest name must be ${expectedName}`);
      if (manifest.version !== record.version)
        add(issues, file, 'Codex manifest version must match Plugin version');
      if (exposed.has('skill') && manifest.skills !== './skills/')
        add(issues, file, 'Codex Skill exposure requires manifest skills ./skills/');
      if (exposed.has('tool'))
        add(
          issues,
          file,
          'Codex host projection cannot expose repository Tools without a validated native adapter',
        );
      if (referenceOnly.has('tool') && (manifest.mcpServers || manifest.apps))
        add(issues, file, 'reference-only Tools must not be represented as MCP servers or Apps');
    }
  }

  for (const profile of record.executionProfiles || []) {
    requireRef(
      issues,
      file,
      profile.capabilityAdmissionRef,
      'capabilityAdmissionRef',
      repositoryRoot,
    );
    requireRef(issues, file, profile.effectAdmissionRef, 'effectAdmissionRef', repositoryRoot);
  }
  requireRef(
    issues,
    file,
    record.supplyChain?.verificationPolicyRef,
    'supplyChain.verificationPolicyRef',
    repositoryRoot,
  );
  for (const ref of record.consumerRefs || [])
    requireRef(issues, file, ref, 'consumerRef', repositoryRoot);
  requireRef(
    issues,
    file,
    record.qualification?.rubricRef,
    'qualification.rubricRef',
    repositoryRoot,
  );
  for (const ref of record.qualification?.evidenceRefs || [])
    requireRef(issues, file, ref, 'qualification.evidenceRef', repositoryRoot);

  const namespace = record.observability?.metricNamespace || '';
  for (const instrument of record.observability?.instruments || [])
    if (!instrument.name.startsWith(`${namespace}.`))
      add(issues, file, `metric ${instrument.name} must use namespace ${namespace}`);
  const forbidden = new Set(record.observability?.forbiddenMetricAttributes || []);
  for (const attribute of requiredForbiddenAttributes)
    if (!forbidden.has(attribute))
      add(issues, file, `forbiddenMetricAttributes must include ${attribute}`);

  const sensitiveKey =
    /^(?:secret|token|password|credential|privateReasoning|promptBody|transcript|runtimeHandle)$/i;
  function inspect(value, pointer = '$') {
    if (Array.isArray(value))
      return value.forEach((item, index) => inspect(item, `${pointer}[${index}]`));
    if (!value || typeof value !== 'object') return;
    for (const [key, item] of Object.entries(value)) {
      if (sensitiveKey.test(key))
        add(issues, file, `sensitive field is forbidden at ${pointer}.${key}`);
      inspect(item, `${pointer}.${key}`);
    }
  }
  inspect(record);
  return [...new Set(issues)].sort();
}

function checkRepository() {
  const files = walk(pluginRoot, value => path.basename(value) === 'artifact-plugin.json')
    .map(value => posix(path.relative(root, value)))
    .sort();
  const issues = [];
  for (const file of files) {
    const record = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    issues.push(...validateDescriptor(record, file));
  }
  if (files.length === 0)
    add(issues, 'artifacts/plugins', 'at least one artifact-plugin.json is required');
  return {
    ok: issues.length === 0,
    issues: [...new Set(issues)].sort(),
    summary: { plugins: files.length },
  };
}

if (require.main === module) {
  const result = checkRepository();
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (result.issues.length) console.error(result.issues.join('\n'));
  else console.log(`Artifact Plugin check passed (${result.summary.plugins} plugins)`);
  process.exitCode = result.ok ? 0 : 1;
}

module.exports = { checkRepository, validateDescriptor };
