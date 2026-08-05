import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));

const tasksByGroup = {
  smoke: {
    shell: 'smoke-shell.mjs',
    'conversation-gallery': 'smoke-conversation-gallery.mjs',
    'image-cancel-bridge': 'smoke-image-cancel-bridge.mjs',
    'variant-placement': 'smoke-variant-placement.mjs',
    'preview-host': 'smoke-preview-host.mjs',
    'edit-mode': 'smoke-edit-mode.mjs',
    'figma-settings-controls': 'smoke-figma-settings-controls.mjs',
    'mcp-write-flow': 'smoke-mcp-write-flow.mjs',
    'post-apply-validation-bridge': 'smoke-post-apply-validation-bridge.mjs',
    'source-candidate-token-merge': 'smoke-source-candidate-token-merge.mjs',
    'source-apply-work-execution': 'smoke-source-apply-work-execution.mjs',
    'structural-proposal-review': 'smoke-structural-proposal-review.mjs',
    'source-structure-map': 'smoke-source-structure-map.mjs',
    'source-structure-packet': 'smoke-source-structure-packet.mjs',
    'source-structure-decision-packet': 'smoke-source-structure-decision-packet.mjs',
    'source-structure-operation-plan': 'smoke-source-structure-operation-plan.mjs',
    'source-structure-work-packets': 'smoke-source-structure-work-packets.mjs',
    'source-structure-patch-proposal': 'smoke-source-structure-patch-proposal.mjs',
    'source-structure-patch-decision-packet': 'smoke-source-structure-patch-decision-packet.mjs',
    'source-structure-apply-plan': 'smoke-source-structure-apply-plan.mjs',
    'source-structure-apply-guard': 'smoke-source-structure-apply-guard.mjs',
  },
  prepare: {
    install: 'prepare-install.mjs',
    'figma-settings-source-apply-inputs': 'prepare-figma-settings-source-apply-inputs.mjs',
  },
  audit: {
    'design-settings-label-leaks': 'audit-design-settings-label-leaks.mjs',
    'figma-settings-plan-completion': 'audit-figma-settings-plan-completion.mjs',
    'post-apply-visual-validation-readiness': 'audit-post-apply-visual-validation-readiness.mjs',
  },
  validate: {
    'source-candidates': 'validate-source-candidates.mjs',
    'source-candidate-plan': 'validate-source-candidate-plan.mjs',
    'source-candidate-work-packets': 'validate-source-candidate-work-packets.mjs',
    'source-candidate-merge-proposal': 'validate-source-candidate-merge-proposal.mjs',
    'source-candidate-merge-approval': 'validate-source-candidate-merge-approval.mjs',
    'source-candidate-merge-apply-report': 'validate-source-candidate-merge-apply-report.mjs',
    'source-structure-artifacts': 'validate-source-structure-artifacts.mjs',
  },
};

const printUsage = () => {
  console.log('Usage: node scripts/run-design-editor-task.mjs <group> <task> [...args]');
  console.log('       node scripts/run-design-editor-task.mjs <group>:<task> [...args]');
  console.log('       node scripts/run-design-editor-task.mjs --list');
  console.log('');
  console.log('Groups and tasks:');
  for (const [group, tasks] of Object.entries(tasksByGroup)) {
    console.log(`  ${group}`);
    for (const taskName of Object.keys(tasks).sort()) {
      console.log(`    ${taskName}`);
    }
  }
};

let [group, taskName, ...taskArgs] = process.argv.slice(2);

if (!group || group === '--help' || group === '-h') {
  printUsage();
  process.exit(group ? 0 : 1);
}

if (group === '--list') {
  printUsage();
  process.exit(0);
}

if (group.includes(':')) {
  const [parsedGroup, parsedTask] = group.split(':', 2);
  group = parsedGroup;
  taskName = parsedTask;
}

const groupTasks = tasksByGroup[group];

if (!groupTasks) {
  console.error(`Unknown design-editor task group: ${group}`);
  printUsage();
  process.exit(1);
}

if (!taskName) {
  const taskNames = Object.keys(groupTasks);
  if (taskNames.length === 1) {
    [taskName] = taskNames;
  } else {
    console.error(`Missing task for design-editor task group: ${group}`);
    printUsage();
    process.exit(1);
  }
}

const scriptFile = groupTasks[taskName];

if (!scriptFile) {
  console.error(`Unknown design-editor task: ${group}:${taskName}`);
  printUsage();
  process.exit(1);
}

const result = spawnSync(process.execPath, [path.join(scriptDir, scriptFile), ...taskArgs], {
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
