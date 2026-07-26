import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));

const localTasks = {
  'export-run': 'export-design-editor-run.mjs',
  'export-run-index': 'export-design-editor-run-index.mjs',
  'export-run-comparison': 'export-design-editor-run-comparison-report.mjs',
  'validate-artifact-schemas': 'validate-design-editor-artifact-schemas.mjs',
  'refresh-run': 'refresh-design-editor-run.mjs',
  'export-next-actions': 'export-next-action-report.mjs',
  'export-post-approval-plan': 'export-post-approval-execution-plan.mjs',
  'validate-post-approval-plan': 'validate-post-approval-execution-plan.mjs',
  'export-plan-completion-audit': 'export-plan-completion-audit.mjs',
  'export-preview-review': 'export-preview-review-report.mjs',
  'export-responsibility-report': 'export-responsibility-extension-report.mjs',
  'export-lifecycle-report': 'export-lifecycle-support-report.mjs',
  'export-editable-model': 'export-editable-design-model.mjs',
  'export-source-plan': 'export-source-patch-plan.mjs',
  'apply-source-plan': 'apply-source-patch-plan.mjs',
  'revert-source-plan': ['apply-source-patch-plan.mjs', '--revert'],
  'check-source-approval': 'check-source-apply-approval.mjs',
  'export-source-approval-readiness': 'export-source-approval-readiness-report.mjs',
  'export-source-approval-decision': 'export-source-approval-decision-packet.mjs',
  'export-current-source-apply-approval-decision':
    'export-current-source-apply-approval-decision.mjs',
  'validate-current-source-apply-approval-decision':
    'validate-current-source-apply-approval-decision.mjs',
  'export-source-approval-proposal': 'export-source-approval-update-proposal.mjs',
  'apply-source-approval-proposal': 'apply-source-approval-update-proposal.mjs',
  'export-source-candidate-merge-approval': 'export-source-candidate-merge-approval.mjs',
  'apply-source-candidate-merge': 'apply-source-candidate-merge.mjs',
  'apply-source-candidate-merge-confirmed': [
    'apply-source-candidate-merge.mjs',
    '--apply',
    '--confirm-source-candidate-merge',
  ],
  'assert-source-guard': 'assert-source-apply-guard.mjs',
  'export-source-apply-work': 'export-source-apply-work-packets.mjs',
  'apply-source-apply-work': 'apply-source-apply-work-packets.mjs',
  'revert-source-apply-work': ['apply-source-apply-work-packets.mjs', '--revert'],
  'export-dispatch-integration': 'export-design-dispatch-integration.mjs',
  'export-dispatch-execution': 'export-design-dispatch-execution-report.mjs',
  'export-visual-loop-migration': 'export-visual-loop-migration-audit.mjs',
  'export-component-contract-audit': 'export-component-contract-promotion-audit.mjs',
  'export-score-delta': 'export-score-delta-summary.mjs',
  'export-visual-audit': 'export-visual-audit-run.mjs',
  'run-visual-audit': ['export-visual-audit-run.mjs', '--run'],
  'export-score-comparison': 'export-score-delta-comparison.mjs',
  'export-post-apply-validation-result': 'export-post-apply-validation-result.mjs',
};

const delegatedTasks = {
  'validate-source-structure-artifacts': {
    command: 'npm',
    args: [
      '--workspace',
      '@collab/tool-design-editor',
      'run',
      'validate',
      '--',
      'source-structure-artifacts',
    ],
  },
};

const taskNames = [...Object.keys(localTasks), ...Object.keys(delegatedTasks)].sort();

const printUsage = () => {
  console.log('Usage: node scripts/run-design-editor-task.mjs <task> [...args]');
  console.log('       node scripts/run-design-editor-task.mjs --list');
  console.log('');
  console.log('Tasks:');
  for (const taskName of taskNames) {
    console.log(`  ${taskName}`);
  }
};

const [requestedTask, ...taskArgs] = process.argv.slice(2);

if (!requestedTask || requestedTask === '--help' || requestedTask === '-h') {
  printUsage();
  process.exit(requestedTask ? 0 : 1);
}

if (requestedTask === '--list') {
  printUsage();
  process.exit(0);
}

if (delegatedTasks[requestedTask]) {
  const task = delegatedTasks[requestedTask];
  const result = spawnSync(task.command, [...task.args, ...taskArgs], {
    cwd: path.resolve(scriptDir, '../../../..'),
    stdio: 'inherit',
  });
  process.exit(result.status ?? 1);
}

const localTask = localTasks[requestedTask];

if (!localTask) {
  console.error(`Unknown design-editor task: ${requestedTask}`);
  printUsage();
  process.exit(1);
}

const [scriptFile, ...staticArgs] = Array.isArray(localTask) ? localTask : [localTask];
const result = spawnSync(
  process.execPath,
  [path.join(scriptDir, scriptFile), ...staticArgs, ...taskArgs],
  {
    stdio: 'inherit',
  },
);

process.exit(result.status ?? 1);
