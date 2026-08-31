#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const Ajv = require('ajv');

const root = process.cwd();
const schemaRef = 'artifacts/gates/spec/schemas/gate-definition.schema.json';
const schema = JSON.parse(fs.readFileSync(path.join(root, schemaRef), 'utf8'));
const validate = new Ajv({ allErrors: true, strict: false }).compile(schema);
const hookSchemaRef = 'artifacts/gates/spec/schemas/gate-hook.schema.json';
const hookSchema = JSON.parse(fs.readFileSync(path.join(root, hookSchemaRef), 'utf8'));
const validateHook = new Ajv({ allErrors: true, strict: false }).compile(hookSchema);

function walk(directory, filename) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(target, filename);
    return entry.name === filename ? [target] : [];
  });
}

function portableArtifactRef(value) {
  return (
    typeof value === 'string' &&
    value.startsWith('artifacts/') &&
    !path.isAbsolute(value) &&
    !value.split('/').includes('..')
  );
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function checkHook(file) {
  const ref = path.relative(root, file).split(path.sep).join('/');
  const record = readJson(file);
  const issues = [];
  if (!validateHook(record))
    for (const error of validateHook.errors || [])
      issues.push(`${ref}: schema ${error.instancePath || '/'} ${error.message}`);
  const expectedId = `hook:${path.basename(path.dirname(file))}`;
  if (record.id !== expectedId) issues.push(`${ref}: id must be ${expectedId}`);
  const expectedProtocolRef = `${path.posix.dirname(ref)}/protocol.md`;
  if (record.protocolRef !== expectedProtocolRef)
    issues.push(`${ref}: protocolRef must be ${expectedProtocolRef}`);
  for (const targetRef of [
    record.baseContractRef,
    record.protocolRef,
    ...(record.semanticOwnerRefs || []),
  ]) {
    if (
      portableArtifactRef(targetRef) &&
      !fs.existsSync(path.join(root, targetRef.split('#', 1)[0]))
    )
      issues.push(`${ref}: missing ref ${targetRef}`);
  }
  if (
    record.protocolClass === 'gate_evidence_adapter' &&
    !(record.guardrails || []).includes('no_gate_resolution')
  )
    issues.push(`${ref}: gate evidence adapter must preserve no_gate_resolution`);
  return issues;
}

function checkGate(file) {
  const ref = path.relative(root, file).split(path.sep).join('/');
  const record = readJson(file);
  const issues = [];
  if (!validate(record))
    for (const error of validate.errors || [])
      issues.push(`${ref}: schema ${error.instancePath || '/'} ${error.message}`);
  if (
    ref.startsWith('artifacts/gates/execution-preparation/') &&
    JSON.stringify(record).includes('artifacts/loop-architecture/package/')
  )
    issues.push(`${ref}: native Gate must not use a package-owned semantic ref`);
  const attachmentIds = (record.hookAttachments || []).map(attachment => attachment.id);
  if (new Set(attachmentIds).size !== attachmentIds.length)
    issues.push(`${ref}: duplicate Hook attachment id`);
  for (const attachment of record.hookAttachments || []) {
    const hookFile = portableArtifactRef(attachment.hookRef)
      ? path.join(root, attachment.hookRef)
      : null;
    if (!hookFile || !fs.existsSync(hookFile)) {
      issues.push(`${ref}: missing Hook ${attachment.hookRef}`);
      continue;
    }
    const hook = readJson(hookFile);
    if (hook.kind !== 'gate-hook/v1')
      issues.push(`${ref}: Hook attachment must reference gate-hook/v1 ${attachment.hookRef}`);
    if (!(hook.allowedAttachmentPoints || []).includes(attachment.attachmentPoint))
      issues.push(
        `${ref}: Hook ${attachment.hookRef} does not allow ${attachment.attachmentPoint}`,
      );
    if (!(hook.failurePolicies || []).includes(attachment.failurePolicy))
      issues.push(`${ref}: Hook ${attachment.hookRef} does not allow ${attachment.failurePolicy}`);
  }
  return issues;
}

function checkRepository() {
  const files = walk(path.join(root, 'artifacts/gates'), 'gate.json').sort();
  const hooks = walk(path.join(root, 'artifacts/gates/hooks'), 'hook.json').sort();
  const issues = [...files.flatMap(checkGate), ...hooks.flatMap(checkHook)];
  return {
    ok: issues.length === 0,
    issues,
    summary: { gates: files.length, hooks: hooks.length },
  };
}

if (require.main === module) {
  const result = checkRepository();
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (result.ok)
    console.log(
      `Gate spec check passed (${result.summary.gates} Gates, ${result.summary.hooks} Gate Hooks)`,
    );
  else console.error(result.issues.join('\n'));
  process.exitCode = result.ok ? 0 : 1;
}

module.exports = { checkGate, checkHook, checkRepository };
