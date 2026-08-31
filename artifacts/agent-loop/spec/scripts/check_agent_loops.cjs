#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');

const root = process.cwd();
const loopRoot = path.join(root, 'artifacts/agent-loop');
const forbiddenOwnerRoot = 'artifacts/loop-architecture/package/';
const purposeClasses = new Set([
  'work',
  'meta',
  'improvement',
  'observation',
  'document',
  'assessment',
  'preparation',
  'design',
  'management',
  'inspection',
]);

function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  });
}

const relative = value => path.relative(root, value).split(path.sep).join('/');
const filePart = value => String(value).split('#', 1)[0];
const portable = value =>
  typeof value === 'string' &&
  value.length > 0 &&
  !value.startsWith('/') &&
  !value.startsWith('~') &&
  !value.startsWith('file:') &&
  !value.includes('\\') &&
  !filePart(value).split('/').includes('..');
const duplicates = values => values.length !== new Set(values).size;
const add = (issues, code, detail) => issues.push(`${code}:${detail}`);
const forbiddenRuntimeKeys = new Set([
  'prompt',
  'promptBody',
  'messages',
  'privateReasoning',
  'credentials',
  'runtimeHandle',
  'sessionHandle',
  'transcript',
]);

function hasForbiddenRuntimeKey(value) {
  if (Array.isArray(value)) return value.some(hasForbiddenRuntimeKey);
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value).some(
    ([key, item]) => forbiddenRuntimeKeys.has(key) || hasForbiddenRuntimeKey(item),
  );
}

function checkLoop(loopRef, loop, issues) {
  const required = [
    'schema',
    'id',
    'revision',
    'status',
    'authorityEffect',
    'domain',
    'purposeClass',
    'purpose',
    'governanceRef',
    'requirementRefs',
    'policyRefs',
    'skillRefs',
    'agentArchitectureRef',
    'agentBindings',
    'ports',
    'localWorkflow',
    'gateBindings',
    'completion',
    'guardrails',
  ];
  if (required.some(key => !(key in loop))) add(issues, 'loop_shape', loopRef);
  if (loop.status !== 'report_only' || loop.authorityEffect !== 'none')
    add(issues, 'loop_authority', loopRef);
  if (!purposeClasses.has(loop.purposeClass)) add(issues, 'purpose_class', loopRef);
  const serialized = JSON.stringify(loop);
  if (serialized.includes(forbiddenOwnerRoot))
    add(issues, 'legacy_package_semantic_owner', loopRef);
  if (hasForbiddenRuntimeKey(loop)) add(issues, 'runtime_private_field', loopRef);

  const loopDirectory = path.posix.dirname(loopRef);
  if (
    !portable(loop.governanceRef) ||
    loop.governanceRef !== `${loopDirectory}/governance.md` ||
    !fs.existsSync(path.join(root, filePart(loop.governanceRef || '')))
  )
    add(issues, 'governance_ref', loopRef);

  const policyRefs = Array.isArray(loop.policyRefs) ? loop.policyRefs : [];
  if (!policyRefs.length || duplicates(policyRefs)) add(issues, 'policy_refs', loopRef);
  for (const policyRef of policyRefs) {
    if (
      !portable(policyRef) ||
      !policyRef.startsWith(`${loopDirectory}/policy/`) ||
      !policyRef.endsWith('.policy.json') ||
      !fs.existsSync(path.join(root, filePart(policyRef)))
    ) {
      add(issues, 'policy_ref', `${loopRef}:${policyRef}`);
      continue;
    }
    const policy = JSON.parse(fs.readFileSync(path.join(root, filePart(policyRef)), 'utf8'));
    if (
      policy.kind !== 'agent-loop-functional-policy/v1' ||
      policy.ownerLoopRef !== loopRef ||
      policy.authorityEffect !== 'none' ||
      !Array.isArray(policy.rules) ||
      policy.rules.length === 0
    )
      add(issues, 'policy_identity', policyRef);
  }

  const skillRefs = Array.isArray(loop.skillRefs) ? loop.skillRefs : [];
  if (!skillRefs.length || duplicates(skillRefs)) add(issues, 'skill_refs', loopRef);
  for (const skillRef of skillRefs)
    if (
      !portable(skillRef) ||
      !skillRef.startsWith(`${loopDirectory}/skill/`) ||
      !skillRef.endsWith('/SKILL.md') ||
      !fs.existsSync(path.join(root, filePart(skillRef)))
    )
      add(issues, 'skill_ref', `${loopRef}:${skillRef}`);

  const pluginRefs = Array.isArray(loop.pluginRefs) ? loop.pluginRefs : [];
  if (duplicates(pluginRefs)) add(issues, 'plugin_refs', loopRef);
  for (const pluginRef of pluginRefs) {
    if (
      !portable(pluginRef) ||
      !pluginRef.startsWith('artifacts/plugins/') ||
      !pluginRef.endsWith('/artifact-plugin.json') ||
      !fs.existsSync(path.join(root, filePart(pluginRef)))
    ) {
      add(issues, 'plugin_ref', `${loopRef}:${pluginRef}`);
      continue;
    }
    const plugin = JSON.parse(fs.readFileSync(path.join(root, filePart(pluginRef)), 'utf8'));
    if (plugin.kind !== 'artifact-plugin/v1' || plugin.authorityEffect !== 'none')
      add(issues, 'plugin_identity', `${loopRef}:${pluginRef}`);
    if (!Array.isArray(plugin.consumerRefs) || !plugin.consumerRefs.includes(loopRef))
      add(issues, 'plugin_consumer_closure', `${loopRef}:${pluginRef}`);
  }

  const requirementRefs = Array.isArray(loop.requirementRefs) ? loop.requirementRefs : [];
  if (!requirementRefs.length || duplicates(requirementRefs))
    add(issues, 'requirement_refs', loopRef);
  const inputPorts = loop.ports?.inputs || [];
  const outputPorts = loop.ports?.outputs || [];
  const portIds = [...inputPorts, ...outputPorts].map(port => port?.id);
  if (!outputPorts.length || duplicates(portIds)) add(issues, 'port_ids', loopRef);
  const portRefs = new Set(portIds.map(id => `${loopRef}#port:${id}`));

  for (const requirementRef of requirementRefs) {
    if (!portable(requirementRef) || !fs.existsSync(path.join(root, filePart(requirementRef)))) {
      add(issues, 'requirement_ref', `${loopRef}:${requirementRef}`);
      continue;
    }
    const requirement = JSON.parse(
      fs.readFileSync(path.join(root, filePart(requirementRef)), 'utf8'),
    );
    if (
      requirement.kind !== 'agent-loop-functional-requirement/v2' ||
      requirement.authorityEffect !== 'none'
    )
      add(issues, 'requirement_identity', requirementRef);
    if (requirement.ownerLoopRef !== loopRef) add(issues, 'requirement_owner', requirementRef);
    for (const ref of [...(requirement.inputPortRefs || []), ...(requirement.outputPortRefs || [])])
      if (!portRefs.has(ref)) add(issues, 'requirement_port', `${requirementRef}:${ref}`);
  }

  const architecturePath =
    portable(loop.agentArchitectureRef) && loop.agentArchitectureRef.startsWith('artifacts/agents/')
      ? path.join(root, filePart(loop.agentArchitectureRef))
      : null;
  if (!architecturePath || !fs.existsSync(architecturePath))
    add(issues, 'agent_architecture_ref', loopRef);
  const architecture =
    architecturePath && fs.existsSync(architecturePath)
      ? JSON.parse(fs.readFileSync(architecturePath, 'utf8'))
      : null;
  const architectureRoles = new Map(
    (architecture?.roleBindings || []).map(role => [role.id, role]),
  );
  const roleIds = (loop.agentBindings || []).map(binding => binding?.roleId);
  if (roleIds.length < 2 || duplicates(roleIds)) add(issues, 'agent_bindings', loopRef);
  for (const binding of loop.agentBindings || []) {
    if (
      !portable(binding.profileRef) ||
      !binding.profileRef.startsWith('artifacts/agents/') ||
      !fs.existsSync(path.join(root, filePart(binding.profileRef)))
    )
      add(issues, 'agent_profile_ref', `${loopRef}:${binding.roleId}`);
    const architectureRole = architectureRoles.get(binding.roleId);
    if (!architectureRole) add(issues, 'agent_architecture_role', `${loopRef}:${binding.roleId}`);
    else if (architectureRole.profileRef !== binding.profileRef)
      add(issues, 'agent_architecture_profile', `${loopRef}:${binding.roleId}`);
    for (const ref of binding.outputPortRefs || [])
      if (!portRefs.has(ref))
        add(issues, 'agent_output_port', `${loopRef}:${binding.roleId}:${ref}`);
  }

  const workflow = loop.localWorkflow || {};
  const stages = workflow.stages || [];
  const stageIds = stages.map(stage => stage?.id);
  const stageSet = new Set(stageIds);
  if (stages.length < 2 || duplicates(stageIds) || !stageSet.has(workflow.entryStageId))
    add(issues, 'workflow_stages', loopRef);
  for (const terminal of workflow.terminalStageIds || [])
    if (!stageSet.has(terminal)) add(issues, 'workflow_terminal', `${loopRef}:${terminal}`);
  for (const edge of workflow.edges || [])
    if (!stageSet.has(edge.from) || !stageSet.has(edge.to)) add(issues, 'workflow_edge', loopRef);
  for (const stage of stages)
    for (const ref of stage.outputPortRefs || [])
      if (!portRefs.has(ref)) add(issues, 'workflow_output_port', `${loopRef}:${stage.id}:${ref}`);
  for (const binding of loop.gateBindings || []) {
    let gate;
    const gateFile = portable(binding.gateRef) ? path.join(root, filePart(binding.gateRef)) : null;
    if (
      !portable(binding.gateRef) ||
      !binding.gateRef.startsWith('artifacts/gates/') ||
      !gateFile ||
      !fs.existsSync(gateFile)
    )
      add(issues, 'gate_ref', `${loopRef}:${binding.id}`);
    else {
      try {
        gate = JSON.parse(fs.readFileSync(gateFile, 'utf8'));
      } catch {
        add(issues, 'gate_ref', `${loopRef}:${binding.id}`);
      }
    }
    if (!stageSet.has(binding.stageId)) add(issues, 'gate_stage', `${loopRef}:${binding.id}`);
    const availableAttachments = new Set(
      (gate?.hookAttachments || []).map(attachment => attachment.id),
    );
    for (const attachmentId of binding.hookAttachmentIds || [])
      if (!availableAttachments.has(attachmentId))
        add(issues, 'gate_hook_attachment', `${loopRef}:${binding.id}:${attachmentId}`);
  }
  const checkerBindings = loop.checkerBindings || [];
  const checkerIds = checkerBindings.map(binding => binding?.id);
  if (duplicates(checkerIds)) add(issues, 'checker_binding_ids', loopRef);
  if (['management', 'inspection'].includes(loop.purposeClass) && !checkerBindings.length)
    add(issues, 'checker_bindings', loopRef);
  for (const binding of checkerBindings) {
    if (
      !portable(binding.checkerRef) ||
      !binding.checkerRef.startsWith(`${loopDirectory}/scripts/`) ||
      !fs.existsSync(path.join(root, filePart(binding.checkerRef)))
    )
      add(issues, 'checker_ref', `${loopRef}:${binding.id}`);
    if (!stageSet.has(binding.stageId)) add(issues, 'checker_stage', `${loopRef}:${binding.id}`);
    if (!portable(binding.subjectRef)) add(issues, 'checker_subject', `${loopRef}:${binding.id}`);
  }
  const hookBindings = loop.hookBindings || [];
  const hookIds = hookBindings.map(binding => binding?.id);
  if (duplicates(hookIds)) add(issues, 'hook_binding_ids', loopRef);
  const selectedGateHooks = (loop.gateBindings || []).flatMap(
    binding => binding.hookAttachmentIds || [],
  );
  if (
    ['management', 'inspection'].includes(loop.purposeClass) &&
    !hookBindings.length &&
    !selectedGateHooks.length
  )
    add(issues, 'hook_bindings', loopRef);
  for (const binding of hookBindings) {
    const hookFile = portable(binding.hookRef) ? path.join(root, filePart(binding.hookRef)) : null;
    if (
      !hookFile ||
      !binding.hookRef.startsWith('artifacts/gates/hooks/') ||
      !binding.hookRef.endsWith('/hook.json') ||
      !fs.existsSync(hookFile) ||
      JSON.parse(fs.readFileSync(hookFile, 'utf8')).kind !== 'gate-hook/v1'
    )
      add(issues, 'hook_ref', `${loopRef}:${binding.id}`);
    if (!stageSet.has(binding.stageId)) add(issues, 'hook_stage', `${loopRef}:${binding.id}`);
  }
  for (const ref of loop.completion?.requiredOutputPortRefs || [])
    if (!portRefs.has(ref)) add(issues, 'completion_port', `${loopRef}:${ref}`);
}

function checkRepository() {
  const issues = [];
  const loops = walk(loopRoot)
    .filter(
      value => path.basename(value) === 'loop.yaml' || path.basename(value).endsWith('.loop.yaml'),
    )
    .map(value => [relative(value), YAML.parse(fs.readFileSync(value, 'utf8'))])
    .filter(([, loop]) => loop?.schema === 'agent-loop/v2');
  for (const [loopRef, loop] of loops) checkLoop(loopRef, loop, issues);
  if (!loops.length) issues.push('no_agent_loop_v2:artifacts/agent-loop');
  return { ok: issues.length === 0, issues: [...new Set(issues)].sort(), loops: loops.length };
}

if (require.main === module) {
  const selectedIndex = process.argv.indexOf('--loop');
  let result;
  if (selectedIndex >= 0) {
    const loopRef = process.argv[selectedIndex + 1];
    const issues = [];
    if (
      !portable(loopRef) ||
      !loopRef.startsWith('artifacts/agent-loop/') ||
      !fs.existsSync(path.join(root, filePart(loopRef || '')))
    ) {
      issues.push(`loop_ref:${loopRef || 'missing'}`);
    } else {
      const loop = YAML.parse(fs.readFileSync(path.join(root, filePart(loopRef)), 'utf8'));
      if (loop?.schema !== 'agent-loop/v2') issues.push(`loop_version:${loopRef}`);
      else checkLoop(loopRef, loop, issues);
    }
    result = { ok: issues.length === 0, issues: [...new Set(issues)].sort(), loops: 1, loopRef };
  } else {
    result = checkRepository();
  }
  if (process.argv.includes('--json')) console.log(JSON.stringify(result, null, 2));
  else if (result.issues.length) console.error(result.issues.join('\n'));
  else console.log(`Agent Loop v2 check passed (${result.loops} loops)`);
  process.exitCode = result.ok ? 0 : 1;
}

module.exports = { checkLoop, checkRepository };
