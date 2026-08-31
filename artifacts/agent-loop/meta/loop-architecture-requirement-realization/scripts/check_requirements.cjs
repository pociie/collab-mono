#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../../../../..');
const agentLoopRoot = path.join(root, 'artifacts/agent-loop');
const workflowRoot = path.join(root, 'artifacts/workflows');

const portable = value =>
  typeof value === 'string' &&
  value.length > 0 &&
  !value.startsWith('/') &&
  !value.startsWith('~') &&
  !value.startsWith('file:') &&
  !value.includes('\\') &&
  !value.split('#', 1)[0].split('/').includes('..');
const filePart = value => value.split('#', 1)[0];

function walk(directory, predicate) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target, predicate) : predicate(target) ? [target] : [];
  });
}

function relative(value) {
  return path.relative(root, value).split(path.sep).join('/');
}

function readJson(ref) {
  return JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
}

function add(issues, code, detail) {
  issues.push(`${code}:${detail}`);
}

function requirementRefs() {
  return walk(
    agentLoopRoot,
    file =>
      file.includes(`${path.sep}requirements${path.sep}`) && file.endsWith('.requirement.json'),
  )
    .map(relative)
    .sort();
}

function workflowRefs() {
  return walk(workflowRoot, file => file.endsWith(`${path.sep}workflow.json`))
    .map(relative)
    .sort();
}

function checkPortRefs(record, field, issues) {
  const refs = record[field];
  if (!Array.isArray(refs) || refs.length === 0) {
    add(issues, 'requirement_port_set_empty', `${record.id}:${field}`);
    return;
  }
  if (new Set(refs).size !== refs.length)
    add(issues, 'requirement_port_duplicate', `${record.id}:${field}`);
  for (const ref of refs) {
    if (!portable(ref) || !ref.startsWith(`${record.ownerLoopRef}#port:`))
      add(issues, 'requirement_port_owner_mismatch', `${record.id}:${field}:${ref}`);
  }
}

function checkRequirements(requirements, issues = []) {
  if (!requirements.length)
    add(issues, 'requirements_empty', 'artifacts/agent-loop/**/requirements');
  const ids = requirements.map(item => item.id);
  if (new Set(ids).size !== ids.length) add(issues, 'duplicate_requirement', 'native-requirements');

  for (const record of requirements) {
    if (
      record.kind !== 'agent-loop-functional-requirement/v2' ||
      record.schemaVersion !== 2 ||
      record.status !== 'report_only' ||
      record.authorityEffect !== 'none'
    )
      add(issues, 'requirement_identity', record.id || 'missing-id');
    if (
      !portable(record.ownerLoopRef) ||
      !fs.existsSync(path.join(root, filePart(record.ownerLoopRef)))
    )
      add(issues, 'requirement_owner_missing', record.id || 'missing-id');
    if (typeof record.statement !== 'string' || record.statement.trim().length === 0)
      add(issues, 'requirement_statement_empty', record.id || 'missing-id');
    checkPortRefs(record, 'inputPortRefs', issues);
    checkPortRefs(record, 'outputPortRefs', issues);
    for (const field of ['acceptanceCriteria', 'failureDispositions', 'invalidationTriggers']) {
      const values = record[field];
      if (!Array.isArray(values) || values.length === 0)
        add(issues, 'requirement_semantics_empty', `${record.id}:${field}`);
      else if (new Set(values).size !== values.length)
        add(issues, 'requirement_semantics_duplicate', `${record.id}:${field}`);
    }
  }
  return issues;
}

function checkWorkflows(requirementsByRef, workflows, issues) {
  for (const { ref, record } of workflows) {
    if (
      record.kind !== 'workflow-composition/v2' ||
      record.schemaVersion !== 2 ||
      record.status !== 'report_only' ||
      record.authorityEffect !== 'none'
    )
      add(issues, 'workflow_identity', ref);

    const nodes = record.loopNodes || [];
    const nodeIds = nodes.map(node => node.id);
    if (new Set(nodeIds).size !== nodeIds.length) add(issues, 'workflow_node_duplicate', ref);
    const nodeRequirementRefs = [];
    for (const node of nodes) {
      for (const requirementRef of node.requirementRefs || []) {
        nodeRequirementRefs.push(requirementRef);
        const requirement = requirementsByRef.get(requirementRef);
        if (!requirement) add(issues, 'workflow_requirement_missing', `${ref}:${requirementRef}`);
        else if (requirement.ownerLoopRef !== node.loopRef)
          add(issues, 'workflow_requirement_owner_mismatch', `${ref}:${requirementRef}`);
      }
    }
    const declared = [...(record.requirementRefs || [])].sort();
    const realized = [...nodeRequirementRefs].sort();
    if (
      new Set(declared).size !== declared.length ||
      JSON.stringify(declared) !== JSON.stringify(realized)
    )
      add(issues, 'workflow_requirement_coverage', ref);
  }
}

function checkRepository() {
  const issues = [];
  const refs = requirementRefs();
  const requirementsByRef = new Map(refs.map(ref => [ref, readJson(ref)]));
  checkRequirements([...requirementsByRef.values()], issues);
  const workflows = workflowRefs().map(ref => ({ ref, record: readJson(ref) }));
  checkWorkflows(requirementsByRef, workflows, issues);
  return {
    ok: issues.length === 0,
    issues: issues.sort(),
    summary: {
      requirements: requirementsByRef.size,
      workflows: workflows.length,
      ownerPurposeClasses: new Set(refs.map(ref => ref.split('/')[2]).filter(Boolean)).size,
    },
  };
}

function main() {
  const result = checkRepository();
  if (process.argv.includes('--json')) process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  else if (result.ok)
    process.stdout.write(
      `native requirement ownership check passed (${result.summary.requirements} requirements, ${result.summary.workflows} workflows)\n`,
    );
  else for (const issue of result.issues) process.stdout.write(`${issue}\n`);
  process.exitCode = result.ok ? 0 : 1;
}

module.exports = { checkRepository, checkRequirements };

if (require.main === module) main();
