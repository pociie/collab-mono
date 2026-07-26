export type DesignSourceApplyApproval = {
  schemaVersion: 'source-apply-approval/v1';
  id: string;
  sourcePatchPlanId: string;
  runId: string;
  status: 'pending' | 'approved' | 'rejected' | 'blocked';
  approvedModes: Array<'apply' | 'revert'>;
  reviewer: string;
  reviewedAt: string;
  reviewArtifacts: string[];
  notes: string[];
};

export type DesignVisualAuditRun = {
  schemaVersion: 'visual-audit-run/v1';
  id: string;
  runId: string;
  mode: 'read-existing' | 'executed';
  status: 'pass' | 'fail' | 'partial' | 'blocked';
  command: string;
  generatedAt: string;
  scorecardPath: string;
  scorecardGeneratedAt: string;
  scorecardComponentCount: number;
  preflightPath: string;
  preflightGeneratedAt: string;
  preflightStatus: string;
  preflightComponentCount: number | null;
  preflightReviewComponentCount: number | null;
  auditCheckCount: number | null;
  failedCheckCount: number;
  failedCheckNames: string[];
  stdoutCaptured: boolean;
  stderrCaptured: boolean;
  reviewArtifacts: string[];
  notes: string[];
};

export type DesignSourceApprovalReadinessEvidence = {
  id: string;
  status: 'pass' | 'fail' | 'blocked' | 'missing';
  artifact: string;
  summary: string;
};

export type DesignSourceApprovalReadinessReport = {
  schemaVersion: 'source-approval-readiness-report/v1';
  id: string;
  runId: string;
  sourceApprovalId: string;
  sourcePatchPlanId: string;
  approvalStatus: DesignSourceApplyApproval['status'];
  approvedModes: DesignSourceApplyApproval['approvedModes'];
  readyForCoordinatorReview: boolean;
  destructiveApplyAllowed: boolean;
  destructiveRevertAllowed: boolean;
  requiredEvidence: DesignSourceApprovalReadinessEvidence[];
  missingEvidence: string[];
  passedEvidenceCount: number;
  blockedEvidenceCount: number;
  failedEvidenceCount: number;
  recommendation:
    | 'ready-for-coordinator-review'
    | 'keep-pending-until-evidence-passes'
    | 'blocked-by-current-approval-state'
    | 'approved-apply-available'
    | 'approved-revert-available';
  notes: string[];
};

export type DesignSourceApprovalDecision = {
  id: string;
  label: string;
  allowed: boolean;
  resultingStatus: DesignSourceApplyApproval['status'];
  resultingApprovedModes: DesignSourceApplyApproval['approvedModes'];
  requiresManualCoordinatorAction: boolean;
  writesSource: boolean;
  reason: string;
  reviewArtifacts: string[];
};

export type DesignSourceApprovalDecisionPacket = {
  schemaVersion: 'source-approval-decision-packet/v1';
  id: string;
  runId: string;
  sourceApprovalId: string;
  sourceApprovalReadinessReportId: string;
  sourcePatchPlanId: string;
  currentApprovalStatus: DesignSourceApplyApproval['status'];
  currentApprovedModes: DesignSourceApplyApproval['approvedModes'];
  packetStatus:
    | 'ready-for-manual-decision'
    | 'waiting-for-evidence'
    | 'blocked-by-current-approval-state';
  recommendedDecision:
    | 'manual-review-required'
    | 'keep-pending-until-evidence-passes'
    | 'no-decision-current-approval-blocked';
  availableDecisions: DesignSourceApprovalDecision[];
  notes: string[];
};

export type DesignSourceApprovalUpdateProposal = {
  schemaVersion: 'source-approval-update-proposal/v1';
  id: string;
  runId: string;
  sourceApprovalId: string;
  sourceApprovalDecisionPacketId: string;
  sourcePatchPlanId: string;
  selectedDecisionId: string;
  proposalStatus: 'draft' | 'blocked';
  writeTarget: string;
  changeSummary: Array<{
    field: string;
    currentValue: unknown;
    proposedValue: unknown;
    changed: boolean;
  }>;
  requiresManualApply: boolean;
  writesSource: boolean;
  notes: string[];
};

export type DesignSourceApprovalUpdateApplyReport = {
  schemaVersion: 'source-approval-update-apply-report/v1';
  id: string;
  runId: string;
  sourceApprovalId: string;
  sourceApprovalUpdateProposalId: string;
  sourcePatchPlanId: string;
  mode: 'dry-run' | 'apply';
  status: 'pass' | 'blocked';
  baselineMatchesCurrentApproval: boolean;
  changedFields: number;
  totalFields: number;
  requiresManualApply: boolean;
  destructiveWriteAllowed: boolean;
  wroteApproval: boolean;
  notes: string[];
};

export type DesignPreviewReviewDecision = {
  previewPatchId: string;
  taskId: string;
  nodeId: string;
  targetSelector: string;
  reviewStatus: 'accepted' | 'pending-review' | 'rejected';
  sourceApplyStatus: 'planned-pending-approval' | 'ready-for-apply' | 'not-selected' | 'rejected';
  sourcePatchPlanIncluded: boolean;
  reversible: boolean;
  operationCount: number;
  dynamicDataPolicy: 'preserve-runtime-values';
  notes: string;
};

export type DesignPreviewReviewStatus = DesignPreviewReviewDecision['reviewStatus'];

export type DesignPreviewReviewReport = {
  schemaVersion: 'preview-review-report/v1';
  id: string;
  runId: string;
  sourcePatchPlanId: string;
  sourceApprovalId: string;
  sourceApprovalStatus: DesignSourceApplyApproval['status'];
  summary: {
    previewCount: number;
    acceptedCount: number;
    pendingCount: number;
    rejectedCount: number;
    reversibleCount: number;
    sourcePlannedCount: number;
    sourceApplyBlockedCount: number;
  };
  previewDecisions: DesignPreviewReviewDecision[];
  assertions: {
    allPreviewPatchesReviewed: boolean;
    allAcceptedPreviewsReferenceSourcePlan: boolean;
    allSourcePlanAcceptedPreviewsReviewed: boolean;
    allPreviewPatchesReversible: boolean;
    sourceApplyRemainsApprovalGated: boolean;
    dynamicDataPreserved: boolean;
  };
  notes: string[];
};

function sourceApplyStatusForReview(
  reviewStatus: DesignPreviewReviewStatus,
  sourceApprovalStatus: DesignSourceApplyApproval['status'],
): DesignPreviewReviewDecision['sourceApplyStatus'] {
  if (reviewStatus === 'rejected') return 'rejected';
  if (reviewStatus === 'pending-review') return 'not-selected';
  return sourceApprovalStatus === 'approved' ? 'ready-for-apply' : 'planned-pending-approval';
}

export function createPreviewReviewReport(
  baseReport: DesignPreviewReviewReport,
  previewDecisions: DesignPreviewReviewDecision[],
  sourceApprovalStatus: DesignSourceApplyApproval['status'] = baseReport.sourceApprovalStatus,
): DesignPreviewReviewReport {
  const normalizedDecisions = previewDecisions.map(decision => ({
    ...decision,
    sourcePatchPlanIncluded: decision.reviewStatus === 'accepted',
    sourceApplyStatus: sourceApplyStatusForReview(decision.reviewStatus, sourceApprovalStatus),
  }));
  const acceptedCount = normalizedDecisions.filter(
    decision => decision.reviewStatus === 'accepted',
  ).length;
  const pendingCount = normalizedDecisions.filter(
    decision => decision.reviewStatus === 'pending-review',
  ).length;
  const rejectedCount = normalizedDecisions.filter(
    decision => decision.reviewStatus === 'rejected',
  ).length;
  const reversibleCount = normalizedDecisions.filter(decision => decision.reversible).length;
  const sourcePlannedCount = normalizedDecisions.filter(
    decision =>
      decision.sourceApplyStatus === 'planned-pending-approval' ||
      decision.sourceApplyStatus === 'ready-for-apply',
  ).length;
  const sourceApplyBlockedCount =
    sourceApprovalStatus === 'approved'
      ? 0
      : normalizedDecisions.filter(
          decision => decision.sourceApplyStatus === 'planned-pending-approval',
        ).length;

  return {
    ...baseReport,
    sourceApprovalStatus,
    summary: {
      previewCount: normalizedDecisions.length,
      acceptedCount,
      pendingCount,
      rejectedCount,
      reversibleCount,
      sourcePlannedCount,
      sourceApplyBlockedCount,
    },
    previewDecisions: normalizedDecisions,
    assertions: {
      allPreviewPatchesReviewed: pendingCount === 0,
      allAcceptedPreviewsReferenceSourcePlan: normalizedDecisions
        .filter(decision => decision.reviewStatus === 'accepted')
        .every(decision => decision.sourcePatchPlanIncluded),
      allSourcePlanAcceptedPreviewsReviewed: normalizedDecisions
        .filter(decision => decision.sourcePatchPlanIncluded)
        .every(decision => decision.reviewStatus === 'accepted'),
      allPreviewPatchesReversible: reversibleCount === normalizedDecisions.length,
      sourceApplyRemainsApprovalGated:
        sourceApprovalStatus === 'approved'
          ? sourceApplyBlockedCount === 0
          : sourceApplyBlockedCount === acceptedCount,
      dynamicDataPreserved: normalizedDecisions.every(
        decision => decision.dynamicDataPolicy === 'preserve-runtime-values',
      ),
    },
  };
}

export function updatePreviewReviewDecisionStatus(
  report: DesignPreviewReviewReport,
  nodeId: string,
  reviewStatus: DesignPreviewReviewStatus,
): DesignPreviewReviewReport {
  return createPreviewReviewReport(
    report,
    report.previewDecisions.map(decision =>
      decision.nodeId === nodeId ? { ...decision, reviewStatus } : decision,
    ),
  );
}

export type DesignRunGateSummary = {
  previewReviewLabel: string;
  previewReviewText: string;
  previewSourceApplyText: string;
  previewDynamicDataLabel: string;
  approvalLabel: string;
  destructiveApplyAllowed: boolean;
  destructiveRevertAllowed: boolean;
  visualAuditLabel: string;
  visualAuditPassed: boolean;
  auditCheckText: string;
  reviewArtifactCount: number;
  readinessLabel: string;
  readinessReady: boolean;
  readinessEvidenceText: string;
  readinessRecommendation: DesignSourceApprovalReadinessReport['recommendation'];
  decisionLabel: string;
  decisionOptionText: string;
  decisionRecommendedAction: DesignSourceApprovalDecisionPacket['recommendedDecision'];
  proposalLabel: string;
  proposalChangeText: string;
  proposalSelectedDecision: string;
  proposalApplyLabel: string;
  proposalApplyText: string;
};

const CURRENT_PREVIEW_REVIEW_DECISIONS: DesignPreviewReviewDecision[] = [
  {
    previewPatchId: 'preview-module-table-density',
    taskId: 'task-module-priority-editable-node',
    nodeId: 'module-priority-table',
    targetSelector: "[data-component='module-priority-table']",
    reviewStatus: 'accepted',
    sourceApplyStatus: 'planned-pending-approval',
    sourcePatchPlanIncluded: true,
    reversible: true,
    operationCount: 6,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes:
      'Previewed through the external apps/tools/design-editor iframe preview host; runtime values are not patched.',
  },
  {
    previewPatchId: 'preview-runtime-static-correlation-chart',
    taskId: 'task-runtime-static-correlation-editable-node',
    nodeId: 'runtime-static-correlation',
    targetSelector: "[data-component='runtime-static-correlation']",
    reviewStatus: 'accepted',
    sourceApplyStatus: 'planned-pending-approval',
    sourcePatchPlanIncluded: true,
    reversible: true,
    operationCount: 4,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes:
      'Exact chart point coordinates and live tooltip values remain dynamic and are not patched.',
  },
  {
    previewPatchId: 'preview-selected-module-detail-density',
    taskId: 'task-selected-module-detail-editable-node',
    nodeId: 'selected-module-detail',
    targetSelector: "[data-component='selected-module-detail']",
    reviewStatus: 'accepted',
    sourceApplyStatus: 'planned-pending-approval',
    sourcePatchPlanIncluded: true,
    reversible: true,
    operationCount: 3,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes: 'Dynamic module names, paths, issue text, and tab content values remain live.',
  },
  {
    previewPatchId: 'preview-evidence-timeline-density',
    taskId: 'task-evidence-timeline-editable-node',
    nodeId: 'evidence-timeline',
    targetSelector: "[data-component='evidence-timeline']",
    reviewStatus: 'accepted',
    sourceApplyStatus: 'planned-pending-approval',
    sourcePatchPlanIncluded: true,
    reversible: true,
    operationCount: 4,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes:
      'Dynamic event titles, summaries, timestamps, raw JSON, and filtering state remain live.',
  },
  {
    previewPatchId: 'preview-runtime-risk-overview-density',
    taskId: 'task-runtime-risk-overview-editable-node',
    nodeId: 'runtime-risk-overview',
    targetSelector: "[data-component='runtime-risk-overview']",
    reviewStatus: 'accepted',
    sourceApplyStatus: 'planned-pending-approval',
    sourcePatchPlanIncluded: true,
    reversible: true,
    operationCount: 4,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes: 'Dynamic metric values, helper text, risk counts, and sparkline points remain live.',
  },
  {
    previewPatchId: 'preview-system-status-strip-density',
    taskId: 'task-system-status-strip-editable-node',
    nodeId: 'system-status-strip',
    targetSelector: "[data-component='system-status-strip']",
    reviewStatus: 'accepted',
    sourceApplyStatus: 'planned-pending-approval',
    sourcePatchPlanIncluded: true,
    reversible: true,
    operationCount: 4,
    dynamicDataPolicy: 'preserve-runtime-values',
    notes:
      'Dynamic source status, ingestion rates, trace counts, progress width, and alert counts remain live.',
  },
];

export const CURRENT_PREVIEW_REVIEW_REPORT: DesignPreviewReviewReport = {
  schemaVersion: 'preview-review-report/v1',
  id: 'preview-review-report-initial-preview-scaffold',
  runId: '2026-07-09-module-priority-preview-scaffold',
  sourcePatchPlanId: 'source-plan-initial-preview-scaffold',
  sourceApprovalId: 'source-apply-approval-initial-preview-scaffold',
  sourceApprovalStatus: 'pending',
  summary: {
    previewCount: 6,
    acceptedCount: 6,
    pendingCount: 0,
    rejectedCount: 0,
    reversibleCount: 6,
    sourcePlannedCount: 6,
    sourceApplyBlockedCount: 6,
  },
  previewDecisions: CURRENT_PREVIEW_REVIEW_DECISIONS,
  assertions: {
    allPreviewPatchesReviewed: true,
    allAcceptedPreviewsReferenceSourcePlan: true,
    allSourcePlanAcceptedPreviewsReviewed: true,
    allPreviewPatchesReversible: true,
    sourceApplyRemainsApprovalGated: true,
    dynamicDataPreserved: true,
  },
  notes: [
    'This report records preview review state separately from source apply approval.',
    'Accepted preview patches can be planned for source, but destructive source writes remain blocked by source-apply-approval.json.',
    'Runtime module values, metric values, event text, chart points, workspace data, and alert counts remain excluded from preview review decisions.',
  ],
};

export const CURRENT_SOURCE_APPLY_APPROVAL: DesignSourceApplyApproval = {
  schemaVersion: 'source-apply-approval/v1',
  id: 'source-apply-approval-initial-preview-scaffold',
  sourcePatchPlanId: 'source-plan-initial-preview-scaffold',
  runId: '2026-07-09-module-priority-preview-scaffold',
  status: 'pending',
  approvedModes: [],
  reviewer: 'coordinator',
  reviewedAt: 'pending',
  reviewArtifacts: [
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/preview-review-report.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/preview-review.md',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-patch-plan.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-report.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-revert-report.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-guard-report.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/design-dispatch-integration.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-packets.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-report.json',
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-revert-report.json',
  ],
  notes: [
    'Destructive source apply and revert are intentionally blocked until this approval artifact is set to approved.',
    'Dynamic module values, metric values, event text, chart points, workspace data, and alert counts remain excluded from source apply.',
  ],
};

export const CURRENT_VISUAL_AUDIT_RUN: DesignVisualAuditRun = {
  schemaVersion: 'visual-audit-run/v1',
  id: 'visual-audit-run-initial-preview-scaffold',
  runId: '2026-07-09-module-priority-preview-scaffold',
  mode: 'executed',
  status: 'pass',
  command: 'npm run --silent observer:visual-audit',
  generatedAt: '2026-07-09T06:51:54.446Z',
  scorecardPath:
    'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.json',
  scorecardGeneratedAt: '2026-07-09T06:51:48.319Z',
  scorecardComponentCount: 10,
  preflightPath:
    'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/preflight-report.json',
  preflightGeneratedAt: '2026-07-09T06:51:48.324Z',
  preflightStatus: 'pass',
  preflightComponentCount: 10,
  preflightReviewComponentCount: 0,
  auditCheckCount: 57,
  failedCheckCount: 0,
  failedCheckNames: [],
  stdoutCaptured: true,
  stderrCaptured: false,
  reviewArtifacts: [
    'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.json',
    'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/preflight-report.json',
    'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/',
    'resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target-masked/',
  ],
  notes: [
    'Visual audit command was executed before exporting this run summary.',
    'Use --run to execute npm run --silent observer:visual-audit before exporting this summary.',
  ],
};

export const CURRENT_SOURCE_APPROVAL_READINESS: DesignSourceApprovalReadinessReport = {
  schemaVersion: 'source-approval-readiness-report/v1',
  id: 'source-approval-readiness-initial-preview-scaffold',
  runId: '2026-07-09-module-priority-preview-scaffold',
  sourceApprovalId: 'source-apply-approval-initial-preview-scaffold',
  sourcePatchPlanId: 'source-plan-initial-preview-scaffold',
  approvalStatus: 'pending',
  approvedModes: [],
  readyForCoordinatorReview: true,
  destructiveApplyAllowed: false,
  destructiveRevertAllowed: false,
  requiredEvidence: [
    {
      id: 'approval-references-source-patch-plan',
      status: 'pass',
      artifact: 'source-apply-approval.json',
      summary: 'Approval packet references the current source patch plan.',
    },
    {
      id: 'review-artifacts-exist',
      status: 'pass',
      artifact: 'source-apply-approval.json',
      summary: 'Every coordinator review artifact exists.',
    },
    {
      id: 'dry-run-apply-passed',
      status: 'pass',
      artifact: 'source-apply-report.json',
      summary: 'Source apply dry-run passed.',
    },
    {
      id: 'dry-run-revert-passed',
      status: 'pass',
      artifact: 'source-revert-report.json',
      summary: 'Source revert dry-run passed.',
    },
    {
      id: 'approval-guard-blocks-pending-writes',
      status: 'pass',
      artifact: 'source-apply-guard-report.json',
      summary: 'Pending approval blocks destructive command shapes.',
    },
    {
      id: 'source-apply-work-preserves-dynamic-data',
      status: 'pass',
      artifact: 'source-apply-work-report.json',
      summary: 'Queue-promoted source work preserves dynamic runtime data.',
    },
    {
      id: 'dispatch-execution-is-dry-run',
      status: 'pass',
      artifact: 'design-dispatch-execution-report.json',
      summary: 'Dispatch execution remains non-mutating.',
    },
    {
      id: 'visual-audit-passed',
      status: 'pass',
      artifact: 'visual-audit-run.json',
      summary: 'Visual audit evidence passed.',
    },
    {
      id: 'score-delta-does-not-claim-source-apply',
      status: 'pass',
      artifact: 'score-delta-comparison.json',
      summary: 'Score delta does not claim source-applied movement.',
    },
    {
      id: 'destructive-writes-remain-gated',
      status: 'pass',
      artifact: 'source-apply-approval.json',
      summary: 'Destructive writes remain gated by approval.',
    },
  ],
  missingEvidence: [],
  passedEvidenceCount: 10,
  blockedEvidenceCount: 0,
  failedEvidenceCount: 0,
  recommendation: 'ready-for-coordinator-review',
  notes: [
    'This readiness report supports coordinator review but does not approve source writes.',
    'Approval remains controlled by source-apply-approval.json.',
  ],
};

export const CURRENT_SOURCE_APPROVAL_DECISION_PACKET: DesignSourceApprovalDecisionPacket = {
  schemaVersion: 'source-approval-decision-packet/v1',
  id: 'source-approval-decision-initial-preview-scaffold',
  runId: '2026-07-09-module-priority-preview-scaffold',
  sourceApprovalId: 'source-apply-approval-initial-preview-scaffold',
  sourceApprovalReadinessReportId: 'source-approval-readiness-initial-preview-scaffold',
  sourcePatchPlanId: 'source-plan-initial-preview-scaffold',
  currentApprovalStatus: 'pending',
  currentApprovedModes: [],
  packetStatus: 'ready-for-manual-decision',
  recommendedDecision: 'manual-review-required',
  availableDecisions: [
    {
      id: 'keep-pending',
      label: 'Keep pending',
      allowed: true,
      resultingStatus: 'pending',
      resultingApprovedModes: [],
      requiresManualCoordinatorAction: true,
      writesSource: false,
      reason: 'Evidence is ready, but coordinator may keep source writes blocked for more review.',
      reviewArtifacts: [],
    },
    {
      id: 'approve-apply',
      label: 'Approve apply',
      allowed: true,
      resultingStatus: 'approved',
      resultingApprovedModes: ['apply'],
      requiresManualCoordinatorAction: true,
      writesSource: false,
      reason:
        'Allows destructive source apply only after coordinator approval and explicit confirmation flags.',
      reviewArtifacts: [],
    },
    {
      id: 'approve-apply-and-revert',
      label: 'Approve apply and revert',
      allowed: true,
      resultingStatus: 'approved',
      resultingApprovedModes: ['apply', 'revert'],
      requiresManualCoordinatorAction: true,
      writesSource: false,
      reason: 'Allows destructive apply and revert after coordinator approval.',
      reviewArtifacts: [],
    },
    {
      id: 'reject',
      label: 'Reject source apply',
      allowed: true,
      resultingStatus: 'rejected',
      resultingApprovedModes: [],
      requiresManualCoordinatorAction: true,
      writesSource: false,
      reason: 'Closes this source apply path without writing source files.',
      reviewArtifacts: [],
    },
    {
      id: 'block',
      label: 'Block source apply',
      allowed: true,
      resultingStatus: 'blocked',
      resultingApprovedModes: [],
      requiresManualCoordinatorAction: true,
      writesSource: false,
      reason: 'Blocks destructive source writes until a later run replaces the approval packet.',
      reviewArtifacts: [],
    },
  ],
  notes: [
    'Decision options do not mutate approval state by themselves.',
    'Approve decisions require manual coordinator action.',
  ],
};

export const CURRENT_SOURCE_APPROVAL_UPDATE_PROPOSAL: DesignSourceApprovalUpdateProposal = {
  schemaVersion: 'source-approval-update-proposal/v1',
  id: 'source-approval-update-proposal-keep-pending',
  runId: '2026-07-09-module-priority-preview-scaffold',
  sourceApprovalId: 'source-apply-approval-initial-preview-scaffold',
  sourceApprovalDecisionPacketId: 'source-approval-decision-initial-preview-scaffold',
  sourcePatchPlanId: 'source-plan-initial-preview-scaffold',
  selectedDecisionId: 'keep-pending',
  proposalStatus: 'draft',
  writeTarget:
    'resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-approval.json',
  changeSummary: [
    { field: 'status', currentValue: 'pending', proposedValue: 'pending', changed: false },
    { field: 'approvedModes', currentValue: [], proposedValue: [], changed: false },
    { field: 'reviewedAt', currentValue: 'pending', proposedValue: 'pending', changed: false },
    { field: 'reviewArtifacts', currentValue: 10, proposedValue: 11, changed: true },
    { field: 'notes', currentValue: 2, proposedValue: 4, changed: true },
  ],
  requiresManualApply: true,
  writesSource: false,
  notes: [
    'This proposal does not write source-apply-approval.json.',
    'Coordinator action is required before approval state changes.',
  ],
};

export const CURRENT_SOURCE_APPROVAL_UPDATE_APPLY_REPORT: DesignSourceApprovalUpdateApplyReport = {
  schemaVersion: 'source-approval-update-apply-report/v1',
  id: 'source-approval-update-apply-report-keep-pending',
  runId: '2026-07-09-module-priority-preview-scaffold',
  sourceApprovalId: 'source-apply-approval-initial-preview-scaffold',
  sourceApprovalUpdateProposalId: 'source-approval-update-proposal-keep-pending',
  sourcePatchPlanId: 'source-plan-initial-preview-scaffold',
  mode: 'dry-run',
  status: 'pass',
  baselineMatchesCurrentApproval: true,
  changedFields: 2,
  totalFields: 5,
  requiresManualApply: true,
  destructiveWriteAllowed: false,
  wroteApproval: false,
  notes: ['Dry-run only. source-apply-approval.json was not modified.'],
};

export function summarizeRunGates(
  approval: DesignSourceApplyApproval,
  visualAudit: DesignVisualAuditRun,
  previewReview: DesignPreviewReviewReport = CURRENT_PREVIEW_REVIEW_REPORT,
  readiness: DesignSourceApprovalReadinessReport = CURRENT_SOURCE_APPROVAL_READINESS,
  decisionPacket: DesignSourceApprovalDecisionPacket = CURRENT_SOURCE_APPROVAL_DECISION_PACKET,
  updateProposal: DesignSourceApprovalUpdateProposal = CURRENT_SOURCE_APPROVAL_UPDATE_PROPOSAL,
  updateApplyReport: DesignSourceApprovalUpdateApplyReport = CURRENT_SOURCE_APPROVAL_UPDATE_APPLY_REPORT,
): DesignRunGateSummary {
  const destructiveApplyAllowed =
    approval.status === 'approved' && approval.approvedModes.includes('apply');
  const destructiveRevertAllowed =
    approval.status === 'approved' && approval.approvedModes.includes('revert');
  const visualAuditPassed = visualAudit.status === 'pass' && visualAudit.failedCheckCount === 0;
  const readinessReady =
    readiness.readyForCoordinatorReview &&
    readiness.failedEvidenceCount === 0 &&
    readiness.missingEvidence.length === 0;
  const allowedDecisionCount = decisionPacket.availableDecisions.filter(
    decision => decision.allowed,
  ).length;
  const changedProposalFieldCount = updateProposal.changeSummary.filter(
    change => change.changed,
  ).length;
  const previewAccepted = previewReview.summary.acceptedCount;
  const previewTotal = previewReview.summary.previewCount;
  const previewReady =
    previewReview.assertions.allPreviewPatchesReviewed &&
    previewReview.assertions.allAcceptedPreviewsReferenceSourcePlan &&
    previewReview.assertions.allPreviewPatchesReversible;
  return {
    previewReviewLabel: previewReady ? 'Preview Accepted' : 'Preview Review',
    previewReviewText: `${previewAccepted}/${previewTotal} accepted · ${previewReview.summary.pendingCount} pending · ${previewReview.summary.rejectedCount} rejected`,
    previewSourceApplyText: `${previewReview.summary.sourcePlannedCount} planned · ${previewReview.summary.sourceApplyBlockedCount} blocked by approval`,
    previewDynamicDataLabel: previewReview.assertions.dynamicDataPreserved
      ? 'runtime values preserved'
      : 'runtime value review required',
    approvalLabel:
      approval.status === 'approved'
        ? 'Approved'
        : approval.status === 'pending'
          ? 'Pending'
          : approval.status,
    destructiveApplyAllowed,
    destructiveRevertAllowed,
    visualAuditLabel: visualAudit.mode === 'executed' ? 'Executed' : 'Read Existing',
    visualAuditPassed,
    auditCheckText:
      visualAudit.auditCheckCount == null
        ? 'audit checks not captured'
        : `${visualAudit.auditCheckCount} checks / ${visualAudit.failedCheckCount} failed`,
    reviewArtifactCount: approval.reviewArtifacts.length + visualAudit.reviewArtifacts.length,
    readinessLabel: readinessReady ? 'Review Ready' : 'Evidence Review',
    readinessReady,
    readinessEvidenceText: `${readiness.passedEvidenceCount}/${readiness.requiredEvidence.length} evidence passed`,
    readinessRecommendation: readiness.recommendation,
    decisionLabel:
      decisionPacket.packetStatus === 'ready-for-manual-decision'
        ? 'Manual Decision'
        : 'Decision Waiting',
    decisionOptionText: `${allowedDecisionCount}/${decisionPacket.availableDecisions.length} decisions available`,
    decisionRecommendedAction: decisionPacket.recommendedDecision,
    proposalLabel: updateProposal.writesSource ? 'Proposal Writes Source' : 'Proposal Draft',
    proposalChangeText: `${changedProposalFieldCount}/${updateProposal.changeSummary.length} fields changed`,
    proposalSelectedDecision: updateProposal.selectedDecisionId,
    proposalApplyLabel: updateApplyReport.mode === 'dry-run' ? 'Apply Dry Run' : 'Approval Applied',
    proposalApplyText: `${updateApplyReport.changedFields}/${updateApplyReport.totalFields} fields checked`,
  };
}
