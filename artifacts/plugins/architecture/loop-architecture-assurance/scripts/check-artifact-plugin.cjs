#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const YAML = require('yaml');

const pluginDirectory = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(pluginDirectory, '../../../..');
const descriptorFile = path.join(pluginDirectory, 'artifact-plugin.json');
const pluginRelativeDirectory = 'artifacts/plugins/architecture/loop-architecture-assurance';
const lifecycleOwnerRef = 'artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml';
const schema = JSON.parse(
  fs.readFileSync(path.join(pluginDirectory, 'artifact-plugin.schema.json'), 'utf8'),
);
const validateShape = new Ajv2020({
  allErrors: true,
  strict: false,
  validateFormats: false,
}).compile(schema);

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
const sameArray = (left, right) =>
  Array.isArray(left) &&
  Array.isArray(right) &&
  left.length === right.length &&
  left.every((value, index) => value === right[index]);

function requireRef(issues, file, ref, label) {
  if (!portable(ref) || !fs.existsSync(path.join(repositoryRoot, filePart(ref))))
    add(issues, file, `${label} is missing or nonportable: ${ref}`);
}

function requirePluginLocalRef(issues, file, ref, label) {
  requireRef(issues, file, ref, label);
  if (typeof ref !== 'string' || !ref.startsWith(`${pluginRelativeDirectory}/`))
    add(issues, file, `${label} must be owned inside this Plugin package: ${ref}`);
}

function parseFrontmatter(issues, file, ref) {
  const absolute = path.join(repositoryRoot, ref);
  if (!fs.existsSync(absolute)) return null;
  const match = fs.readFileSync(absolute, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) {
    add(issues, file, 'plugin.md must begin with YAML front matter');
    return null;
  }
  try {
    return YAML.parse(match[1]);
  } catch (error) {
    add(issues, file, `plugin.md front matter is invalid YAML: ${error.message}`);
    return null;
  }
}

function generatedDirectoryIssues(directory = pluginDirectory) {
  const issues = [];
  function visit(current) {
    if (!fs.existsSync(current)) return;
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const target = path.join(current, entry.name);
      if (entry.name === 'generated')
        issues.push(path.relative(directory, target).split(path.sep).join('/'));
      else visit(target);
    }
  }
  visit(directory);
  return issues.sort();
}

function validateDescriptor(record, file = `${pluginRelativeDirectory}/artifact-plugin.json`) {
  const issues = [];
  if (!validateShape(record))
    for (const error of validateShape.errors || [])
      add(issues, file, `schema ${error.instancePath || '/'} ${error.message}`);

  if (record.ownerRef !== lifecycleOwnerRef)
    add(issues, file, `ownerRef must route package lifecycle to ${lifecycleOwnerRef}`);
  requireRef(issues, file, record.ownerRef, 'ownerRef');
  requirePluginLocalRef(issues, file, record.discovery?.frontMatterRef, 'frontMatterRef');

  const bindings = [
    ...(record.capabilities?.skills || []).map(value => ['skill', value]),
    ...(record.capabilities?.tools || []).map(value => ['tool', value]),
    ...(record.capabilities?.mcpServers || []).map(value => ['mcp', value]),
    ...(record.capabilities?.apps || []).map(value => ['app', value]),
  ];
  const keys = new Set();
  const members = { required: [], conditional: [] };
  for (const [kind, binding] of bindings) {
    const key = `${kind}:${binding.id}`;
    if (keys.has(key)) add(issues, file, `duplicate capability ${key}`);
    keys.add(key);
    if (members[binding.membership]) members[binding.membership].push(key);
    requireRef(issues, file, binding.ref, `${key}.ref`);
    requireRef(issues, file, binding.ownerRef, `${key}.ownerRef`);
    if (String(binding.ref).startsWith('artifacts/plugins/'))
      add(issues, file, `${key} must retain a native owner outside artifacts/plugins`);

    if (kind === 'skill') {
      if (!String(binding.ref).endsWith('/SKILL.md'))
        add(issues, file, `${key}.ref must end in /SKILL.md`);
      const absolute = path.join(repositoryRoot, binding.ref);
      if (fs.existsSync(absolute)) {
        const match = fs
          .readFileSync(absolute, 'utf8')
          .match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
        const metadata = match ? YAML.parse(match[1]) : null;
        if (!metadata || metadata.name !== binding.id)
          add(issues, file, `${key} front matter name must match its id`);
      }
    }
    if (kind === 'tool') {
      for (const ref of binding.inputContractRefs || [])
        requireRef(issues, file, ref, `${key}.inputContractRef`);
      for (const ref of binding.outputContractRefs || [])
        requireRef(issues, file, ref, `${key}.outputContractRef`);
      requireRef(issues, file, binding.selectionOwnerRef, `${key}.selectionOwnerRef`);
      if (binding.safetyHints?.readOnlyHint && binding.effectClass !== 'read_only')
        add(issues, file, `${key} readOnlyHint conflicts with effectClass`);
    }
  }

  for (const kind of ['skill', 'tool'])
    if (
      !bindings.some(
        ([candidateKind, item]) => candidateKind === kind && item.membership === 'required',
      )
    )
      add(issues, file, `at least one required ${kind} capability must define package cohesion`);

  for (const projection of record.hostProjections || []) {
    requirePluginLocalRef(issues, file, projection.manifestRef, 'hostProjection.manifestRef');
    const manifestPath = path.join(repositoryRoot, projection.manifestRef);
    if (projection.host === 'codex' && fs.existsSync(manifestPath)) {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (manifest.name !== 'loop-architecture-assurance')
        add(issues, file, 'Codex manifest name must match the package directory');
      if (manifest.version !== record.version)
        add(issues, file, 'Codex manifest version must match descriptor version');
      if (projection.exposedCapabilityKinds?.includes('tool'))
        add(issues, file, 'Codex cannot expose repository Tools without a native adapter');
      if (projection.exposedCapabilityKinds?.includes('skill') && manifest.skills !== './skills/')
        add(issues, file, 'Codex Skill exposure requires manifest skills ./skills/');
    }
  }

  for (const profile of record.executionProfiles || []) {
    requireRef(issues, file, profile.capabilityAdmissionRef, 'capabilityAdmissionRef');
    requireRef(issues, file, profile.effectAdmissionRef, 'effectAdmissionRef');
  }
  for (const [label, ref] of [
    ['supplyChain.verificationPolicyRef', record.supplyChain?.verificationPolicyRef],
    ['qualification.rubricRef', record.qualification?.rubricRef],
    ['qualification.operationPolicyRef', record.qualification?.operationPolicyRef],
    ['lifecycle.policyRef', record.lifecycle?.policyRef],
  ])
    requirePluginLocalRef(issues, file, ref, label);
  for (const ref of record.qualification?.evidenceRefs || [])
    requirePluginLocalRef(issues, file, ref, 'qualification.evidenceRef');
  requireRef(issues, file, record.runtimeArtifacts?.mutableOwnerRef, 'mutableOwnerRef');
  requireRef(issues, file, record.runtimeArtifacts?.evidenceOwnerRef, 'evidenceOwnerRef');

  const frontmatter = parseFrontmatter(issues, file, record.discovery?.frontMatterRef);
  if (frontmatter) {
    if (frontmatter.name !== 'loop-architecture-assurance')
      add(issues, file, 'plugin.md name must match the package directory');
    if (String(frontmatter.version) !== record.version)
      add(issues, file, 'plugin.md version must match descriptor version');
    if (!sameArray(frontmatter['work-kinds'], record.discovery?.workKinds))
      add(issues, file, 'plugin.md work-kinds must match discovery.workKinds');
    if (
      !sameArray(
        frontmatter.skills,
        record.capabilities.skills.map(value => value.id),
      )
    )
      add(issues, file, 'plugin.md skills must match descriptor Skill ids in order');
    if (
      !sameArray(
        frontmatter.tools,
        record.capabilities.tools.map(value => value.id),
      )
    )
      add(issues, file, 'plugin.md tools must match descriptor Tool ids in order');
    if (!sameArray(frontmatter['required-capabilities'], members.required))
      add(issues, file, 'plugin.md required-capabilities must match required members');
    if (!sameArray(frontmatter['conditional-capabilities'], members.conditional))
      add(issues, file, 'plugin.md conditional-capabilities must match conditional members');
    if (!sameArray(frontmatter['progressive-disclosure'], record.discovery?.progressiveDisclosure))
      add(issues, file, 'plugin.md progressive-disclosure must match the descriptor');
    if (!(frontmatter['use-when'] || []).length || !(frontmatter['do-not-use-when'] || []).length)
      add(issues, file, 'plugin.md requires positive and negative discovery cues');
  }

  for (const generated of generatedDirectoryIssues())
    add(issues, file, `Plugin-local generated directory is prohibited: ${generated}`);
  return [...new Set(issues)].sort();
}

function checkPackage() {
  const file = `${pluginRelativeDirectory}/artifact-plugin.json`;
  const record = JSON.parse(fs.readFileSync(descriptorFile, 'utf8'));
  const issues = validateDescriptor(record, file);
  return {
    ok: issues.length === 0,
    issues,
    summary: {
      plugin: record.id,
      skills: record.capabilities?.skills?.length || 0,
      tools: record.capabilities?.tools?.length || 0,
    },
  };
}

if (require.main === module) {
  const result = checkPackage();
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (result.issues.length) console.error(result.issues.join('\n'));
  else
    console.log(
      `Artifact Plugin check passed (${result.summary.plugin}: ${result.summary.skills} Skills, ${result.summary.tools} Tools)`,
    );
  process.exitCode = result.ok ? 0 : 1;
}

module.exports = { checkPackage, generatedDirectoryIssues, validateDescriptor };
