export type DesignValidationCheck = {
  id: string;
  status: 'pass' | 'fail' | 'partial' | 'blocked';
  evidence: string;
};

export type DesignValidationResult = {
  schemaVersion: 'validation-result/v1';
  id: string;
  sourcePatchPlanId: string;
  status: 'pass' | 'fail' | 'partial' | 'blocked';
  checks: DesignValidationCheck[];
  scoreDeltaPath: string;
};

export type DesignValidationSummary = {
  status: DesignValidationResult['status'];
  totalChecks: number;
  passedChecks: number;
  blockedChecks: number;
  failedChecks: number;
  scoreDeltaPath: string;
  statusLabel: string;
};

export const CURRENT_DESIGN_VALIDATION_RESULT: DesignValidationResult = {
  schemaVersion: 'validation-result/v1',
  id: 'validation-module-priority-preview-scaffold',
  sourcePatchPlanId: 'source-plan-initial-preview-scaffold',
  status: 'pass',
  checks: [
    {
      id: 'agent-runtime-observer-typecheck',
      status: 'pass',
      evidence: 'npm --workspace @collab/tool-agent-runtime-observer run typecheck',
    },
    {
      id: 'agent-runtime-observer-build',
      status: 'pass',
      evidence: 'npm --workspace @collab/tool-agent-runtime-observer run build',
    },
    {
      id: 'source-patch-plan-unit-test',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run test; 7 files / 25 tests passed',
    },
    {
      id: 'design-plan-json-schemas',
      status: 'pass',
      evidence:
        'JSON.parse over 79 resources/plan/design and resources/artifacts/design-editor JSON files',
    },
    {
      id: 'design-editor-artifact-schema-validation',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- validate-artifact-schemas; 37 mapped artifacts validated against 35 local schemas',
    },
    {
      id: 'design-editor-next-action-report',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-next-actions; manual approval decision is ready and destructive writes remain blocked',
    },
    {
      id: 'design-editor-source-plan-export',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-source-plan',
    },
    {
      id: 'design-editor-editable-model-export',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-editable-model',
    },
    {
      id: 'design-editor-source-apply-dry-run',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-plan',
    },
    {
      id: 'design-editor-source-revert-dry-run',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- revert-source-plan',
    },
    {
      id: 'design-editor-source-approval-guard',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- check-source-approval',
    },
    {
      id: 'design-editor-source-approval-readiness',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-source-approval-readiness',
    },
    {
      id: 'design-editor-source-approval-decision',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-source-approval-decision',
    },
    {
      id: 'design-editor-source-approval-proposal',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-source-approval-proposal',
    },
    {
      id: 'design-editor-source-approval-proposal-apply-report',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-approval-proposal',
    },
    {
      id: 'design-editor-source-apply-guard-report',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- assert-source-guard',
    },
    {
      id: 'design-editor-source-apply-work-packets',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-source-apply-work',
    },
    {
      id: 'design-editor-source-apply-work-report',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- apply-source-apply-work',
    },
    {
      id: 'design-editor-source-apply-work-revert-report',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- revert-source-apply-work',
    },
    {
      id: 'design-editor-dispatch-integration',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-dispatch-integration',
    },
    {
      id: 'design-editor-dispatch-execution-report',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-dispatch-execution',
    },
    {
      id: 'design-editor-visual-loop-migration-audit',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-visual-loop-migration',
    },
    {
      id: 'design-editor-component-contract-promotion-audit',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-component-contract-audit',
    },
    {
      id: 'design-editor-visual-audit-export',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-visual-audit',
    },
    {
      id: 'design-editor-visual-audit-run',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- run-visual-audit',
    },
    {
      id: 'design-editor-score-delta-export',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-score-delta',
    },
    {
      id: 'design-editor-score-delta-comparison-export',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-score-comparison',
    },
    {
      id: 'tools-design-editor-shell-smoke',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-design-editor run smoke -- shell; verifies the standalone tool UI renders MCP data, queue, validation, source-plan guard, and next-action guidance',
    },
    {
      id: 'tools-design-editor-preview-host-smoke',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-design-editor run smoke -- preview-host; verifies iframe preview host handshake, measurement, reversible apply/reset, and embedded observer panel removal',
    },
    {
      id: 'tools-design-editor-mcp-write-flow-smoke',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-design-editor run smoke -- mcp-write-flow; verifies queue enqueue, batch planning, preview patch creation, review update, and unchanged source apply artifacts through MCP',
    },
    {
      id: 'design-editor-run-manifest-export',
      status: 'pass',
      evidence:
        'npm --workspace @collab/tool-agent-runtime-observer run design-editor -- export-run',
    },
  ],
  scoreDeltaPath:
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/score-delta.md',
};

export function summarizeValidationResult(result: DesignValidationResult): DesignValidationSummary {
  const passedChecks = result.checks.filter(check => check.status === 'pass').length;
  const blockedChecks = result.checks.filter(check => check.status === 'blocked').length;
  const failedChecks = result.checks.filter(check => check.status === 'fail').length;
  return {
    status: result.status,
    totalChecks: result.checks.length,
    passedChecks,
    blockedChecks,
    failedChecks,
    scoreDeltaPath: result.scoreDeltaPath,
    statusLabel: statusLabel(result.status),
  };
}

export function validationIsSourceApplyReady(result: DesignValidationResult): boolean {
  return result.status === 'pass' && result.checks.every(check => check.status === 'pass');
}

function statusLabel(status: DesignValidationResult['status']) {
  if (status === 'pass') return 'Ready';
  if (status === 'partial') return 'Partial';
  if (status === 'blocked') return 'Blocked';
  return 'Failed';
}
