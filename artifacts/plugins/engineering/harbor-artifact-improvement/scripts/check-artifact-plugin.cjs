#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;
const YAML = require('yaml');

const pluginDirectory = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(pluginDirectory, '../../../..');
const descriptorFile = path.join(pluginDirectory, 'artifact-plugin.json');
const schema = JSON.parse(
  fs.readFileSync(path.join(pluginDirectory, 'artifact-plugin.schema.json'), 'utf8'),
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
const pluginManagementLoopRef =
  'artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml';

const toPosix = value => value.split(path.sep).join('/');
const filePart = value => value.split('#', 1)[0];
const add = (issues, file, message) => issues.push(`${file}: ${message}`);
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

function schemaIssues(record, file) {
  if (validateShape(record)) return [];
  return (validateShape.errors || []).map(
    error => `${file}: schema ${error.instancePath || '/'} ${error.message}`,
  );
}

function requireRef(issues, file, ref, label) {
  if (!portable(ref) || !fs.existsSync(path.join(repositoryRoot, filePart(ref))))
    add(issues, file, `${label} is missing or nonportable: ${ref}`);
}

function requirePluginLocalRef(issues, file, ref, label, pluginRelativeDirectory) {
  requireRef(issues, file, ref, label);
  if (typeof ref !== 'string' || !ref.startsWith(`${pluginRelativeDirectory}/`))
    add(issues, file, `${label} must be owned inside this Plugin package: ${ref}`);
}

function parseFrontmatter(issues, file, ref) {
  const absolute = path.join(repositoryRoot, ref);
  if (!fs.existsSync(absolute)) return null;
  const text = fs.readFileSync(absolute, 'utf8');
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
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
      if (entry.name === 'generated') issues.push(toPosix(path.relative(directory, target)));
      else visit(target);
    }
  }
  visit(directory);
  return issues.sort();
}

function capabilityKinds(record) {
  return new Set([
    ...(record.capabilities?.skills?.length ? ['skill'] : []),
    ...(record.capabilities?.tools?.length ? ['tool'] : []),
    ...(record.capabilities?.mcpServers?.length ? ['mcp'] : []),
    ...(record.capabilities?.apps?.length ? ['app'] : []),
  ]);
}

function validateDescriptor(record, file = toPosix(path.relative(repositoryRoot, descriptorFile))) {
  const issues = schemaIssues(record, file);
  const pluginRelativeDirectory = toPosix(path.dirname(path.join(repositoryRoot, file))).replace(
    `${toPosix(repositoryRoot)}/`,
    '',
  );
  const expectedId = pluginRelativeDirectory.replace(/^artifacts\/plugins\//, '');
  if (record.id !== expectedId) add(issues, file, `id must match package path: ${expectedId}`);

  requireRef(issues, file, record.ownerRef, 'ownerRef');
  if (record.ownerRef !== pluginManagementLoopRef)
    add(issues, file, `ownerRef must route package lifecycle to ${pluginManagementLoopRef}`);
  requirePluginLocalRef(
    issues,
    file,
    record.discovery?.frontMatterRef,
    'discovery.frontMatterRef',
    pluginRelativeDirectory,
  );

  const bindings = [
    ...(record.capabilities?.skills || []).map(value => ['skill', value]),
    ...(record.capabilities?.tools || []).map(value => ['tool', value]),
    ...(record.capabilities?.mcpServers || []).map(value => ['mcp', value]),
    ...(record.capabilities?.apps || []).map(value => ['app', value]),
  ];
  const ids = new Set();
  const membershipKeys = { required: [], conditional: [] };
  for (const [kind, binding] of bindings) {
    if (ids.has(`${kind}:${binding.id}`)) add(issues, file, `duplicate ${kind} id ${binding.id}`);
    ids.add(`${kind}:${binding.id}`);
    if (membershipKeys[binding.membership])
      membershipKeys[binding.membership].push(`${kind}:${binding.id}`);
    requireRef(issues, file, binding.ref, `${kind}.${binding.id}.ref`);
    requireRef(issues, file, binding.ownerRef, `${kind}.${binding.id}.ownerRef`);
    if (typeof binding.ref === 'string' && binding.ref.startsWith('artifacts/plugins/'))
      add(issues, file, `${kind}.${binding.id} must bind a native owner outside artifacts/plugins`);

    if (kind === 'skill') {
      if (!binding.ref.endsWith('/SKILL.md'))
        add(issues, file, `skill.${binding.id}.ref must end in /SKILL.md`);
      const absolute = path.join(repositoryRoot, binding.ref);
      if (fs.existsSync(absolute)) {
        const match = fs
          .readFileSync(absolute, 'utf8')
          .match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
        if (!match) add(issues, file, `skill.${binding.id} must have YAML front matter`);
        else {
          const metadata = YAML.parse(match[1]);
          if (metadata?.name !== binding.id)
            add(issues, file, `skill.${binding.id} front matter name must match its id`);
          if (typeof metadata?.description !== 'string' || metadata.description.trim().length === 0)
            add(issues, file, `skill.${binding.id} front matter description is required`);
        }
      }
    }

    if (kind === 'tool') {
      for (const ref of binding.inputContractRefs || [])
        requireRef(issues, file, ref, `tool.${binding.id}.inputContractRef`);
      for (const ref of binding.outputContractRefs || [])
        requireRef(issues, file, ref, `tool.${binding.id}.outputContractRef`);
      requireRef(issues, file, binding.selectionOwnerRef, `tool.${binding.id}.selectionOwnerRef`);
      if (binding.safetyHints?.readOnlyHint && binding.effectClass !== 'read_only')
        add(issues, file, `tool.${binding.id} readOnlyHint conflicts with effectClass`);
    }

    if (kind === 'mcp' || kind === 'app') {
      requireRef(
        issues,
        file,
        binding.adapterManifestRef,
        `${kind}.${binding.id}.adapterManifestRef`,
      );
      requireRef(issues, file, binding.trustPolicyRef, `${kind}.${binding.id}.trustPolicyRef`);
    }
  }
  for (const kind of ['skill', 'tool']) {
    if (
      !bindings.some(
        ([candidateKind, binding]) => candidateKind === kind && binding.membership === 'required',
      )
    )
      add(
        issues,
        file,
        `at least one required ${kind} capability must define the cohesive package`,
      );
  }

  const declaredKinds = capabilityKinds(record);
  for (const projection of record.hostProjections || []) {
    requirePluginLocalRef(
      issues,
      file,
      projection.manifestRef,
      'hostProjection.manifestRef',
      pluginRelativeDirectory,
    );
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

    if (projection.host === 'codex' && portable(projection.manifestRef)) {
      const manifestPath = path.join(repositoryRoot, projection.manifestRef);
      if (!fs.existsSync(manifestPath)) continue;
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (manifest.name !== record.id.split('/')[1])
        add(issues, file, 'Codex manifest name must match the package directory');
      if (manifest.version !== record.version)
        add(issues, file, 'Codex manifest version must match descriptor version');
      if (exposed.has('skill') && manifest.skills !== './skills/')
        add(issues, file, 'Codex Skill exposure requires manifest skills ./skills/');
      if ((manifest.interface?.defaultPrompt || []).length > 3)
        add(issues, file, 'Codex manifest may declare at most three default prompts');
      if (exposed.has('tool'))
        add(
          issues,
          file,
          'Codex projection cannot expose repository Tools without a native adapter',
        );
      if (referenceOnly.has('tool') && (manifest.mcpServers || manifest.apps))
        add(issues, file, 'reference-only Tools must not be represented as MCP servers or Apps');
    }
  }

  for (const profile of record.executionProfiles || []) {
    requireRef(issues, file, profile.capabilityAdmissionRef, 'capabilityAdmissionRef');
    requireRef(issues, file, profile.effectAdmissionRef, 'effectAdmissionRef');
  }
  requirePluginLocalRef(
    issues,
    file,
    record.supplyChain?.verificationPolicyRef,
    'supplyChain.verificationPolicyRef',
    pluginRelativeDirectory,
  );
  requireRef(
    issues,
    file,
    record.runtimeArtifacts?.mutableOwnerRef,
    'runtimeArtifacts.mutableOwnerRef',
  );
  requireRef(
    issues,
    file,
    record.runtimeArtifacts?.evidenceOwnerRef,
    'runtimeArtifacts.evidenceOwnerRef',
  );
  for (const [label, ref] of [
    ['qualification.rubricRef', record.qualification?.rubricRef],
    ['qualification.operationPolicyRef', record.qualification?.operationPolicyRef],
    ['lifecycle.policyRef', record.lifecycle?.policyRef],
  ])
    requirePluginLocalRef(issues, file, ref, label, pluginRelativeDirectory);
  for (const ref of record.qualification?.evidenceRefs || [])
    requirePluginLocalRef(issues, file, ref, 'qualification.evidenceRef', pluginRelativeDirectory);

  const frontmatter = parseFrontmatter(issues, file, record.discovery?.frontMatterRef);
  if (frontmatter) {
    const expectedName = record.id.split('/')[1];
    if (frontmatter.name !== expectedName)
      add(issues, file, `plugin.md name must be ${expectedName}`);
    if (String(frontmatter.version) !== record.version)
      add(issues, file, 'plugin.md version must match descriptor version');
    if (!sameArray(frontmatter['work-kinds'], record.discovery?.workKinds))
      add(issues, file, 'plugin.md work-kinds must match discovery.workKinds');
    if (
      !sameArray(
        frontmatter.skills,
        (record.capabilities?.skills || []).map(value => value.id),
      )
    )
      add(issues, file, 'plugin.md skills must match descriptor Skill ids in order');
    if (
      !sameArray(
        frontmatter.tools,
        (record.capabilities?.tools || []).map(value => value.id),
      )
    )
      add(issues, file, 'plugin.md tools must match descriptor Tool ids in order');
    if (!sameArray(frontmatter['required-capabilities'], membershipKeys.required))
      add(issues, file, 'plugin.md required-capabilities must match required descriptor members');
    if (!sameArray(frontmatter['conditional-capabilities'], membershipKeys.conditional))
      add(
        issues,
        file,
        'plugin.md conditional-capabilities must match conditional descriptor members',
      );
    if (!sameArray(frontmatter['progressive-disclosure'], record.discovery?.progressiveDisclosure))
      add(issues, file, 'plugin.md progressive-disclosure must match the descriptor');
    if (!(frontmatter['use-when'] || []).length || !(frontmatter['do-not-use-when'] || []).length)
      add(issues, file, 'plugin.md requires positive and negative discovery cues');
  }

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

  for (const generated of generatedDirectoryIssues())
    add(issues, file, `Plugin-local generated directory is prohibited: ${generated}`);

  return [...new Set(issues)].sort();
}

function checkPackage() {
  const file = toPosix(path.relative(repositoryRoot, descriptorFile));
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
