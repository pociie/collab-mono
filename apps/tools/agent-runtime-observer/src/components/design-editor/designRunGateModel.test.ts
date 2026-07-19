import { describe, expect, it } from 'vitest';
import {
  CURRENT_PREVIEW_REVIEW_REPORT,
  CURRENT_SOURCE_APPROVAL_DECISION_PACKET,
  CURRENT_SOURCE_APPROVAL_READINESS,
  CURRENT_SOURCE_APPROVAL_UPDATE_APPLY_REPORT,
  CURRENT_SOURCE_APPROVAL_UPDATE_PROPOSAL,
  CURRENT_SOURCE_APPLY_APPROVAL,
  CURRENT_VISUAL_AUDIT_RUN,
  summarizeRunGates,
  updatePreviewReviewDecisionStatus,
  type DesignSourceApplyApproval,
} from './designRunGateModel';

describe('design run gate model', () => {
  it('summarizes pending approval and executed visual audit state', () => {
    const summary = summarizeRunGates(CURRENT_SOURCE_APPLY_APPROVAL, CURRENT_VISUAL_AUDIT_RUN);

    expect(summary).toMatchObject({
      approvalLabel: 'Pending',
      destructiveApplyAllowed: false,
      destructiveRevertAllowed: false,
      visualAuditLabel: 'Executed',
      visualAuditPassed: true,
      auditCheckText: '57 checks / 0 failed',
      reviewArtifactCount: 14,
      previewReviewLabel: 'Preview Accepted',
      previewReviewText: '6/6 accepted · 0 pending · 0 rejected',
      previewSourceApplyText: '6 planned · 6 blocked by approval',
      previewDynamicDataLabel: 'runtime values preserved',
      readinessLabel: 'Review Ready',
      readinessReady: true,
      readinessEvidenceText: '10/10 evidence passed',
      readinessRecommendation: 'ready-for-coordinator-review',
      decisionLabel: 'Manual Decision',
      decisionOptionText: '5/5 decisions available',
      decisionRecommendedAction: 'manual-review-required',
      proposalLabel: 'Proposal Draft',
      proposalChangeText: '2/5 fields changed',
      proposalSelectedDecision: 'keep-pending',
      proposalApplyLabel: 'Apply Dry Run',
      proposalApplyText: '2/5 fields checked',
    });
  });

  it('marks destructive modes allowed only when approved explicitly', () => {
    const approvedApply: DesignSourceApplyApproval = {
      ...CURRENT_SOURCE_APPLY_APPROVAL,
      status: 'approved',
      approvedModes: ['apply'],
    };

    expect(summarizeRunGates(approvedApply, CURRENT_VISUAL_AUDIT_RUN)).toMatchObject({
      approvalLabel: 'Approved',
      destructiveApplyAllowed: true,
      destructiveRevertAllowed: false,
    });
  });

  it('keeps readiness separate from destructive approval modes', () => {
    const summary = summarizeRunGates(
      CURRENT_SOURCE_APPLY_APPROVAL,
      CURRENT_VISUAL_AUDIT_RUN,
      CURRENT_PREVIEW_REVIEW_REPORT,
      CURRENT_SOURCE_APPROVAL_READINESS,
      CURRENT_SOURCE_APPROVAL_DECISION_PACKET,
      CURRENT_SOURCE_APPROVAL_UPDATE_PROPOSAL,
      CURRENT_SOURCE_APPROVAL_UPDATE_APPLY_REPORT,
    );

    expect(summary.readinessReady).toBe(true);
    expect(summary.destructiveApplyAllowed).toBe(false);
    expect(summary.destructiveRevertAllowed).toBe(false);
  });

  it('updates preview review counts before source approval changes', () => {
    const withRejectedChart = updatePreviewReviewDecisionStatus(
      CURRENT_PREVIEW_REVIEW_REPORT,
      'runtime-static-correlation',
      'rejected',
    );
    const withPendingTable = updatePreviewReviewDecisionStatus(
      withRejectedChart,
      'module-priority-table',
      'pending-review',
    );
    const summary = summarizeRunGates(
      CURRENT_SOURCE_APPLY_APPROVAL,
      CURRENT_VISUAL_AUDIT_RUN,
      withPendingTable,
    );

    expect(withPendingTable.summary).toMatchObject({
      previewCount: 6,
      acceptedCount: 4,
      pendingCount: 1,
      rejectedCount: 1,
      sourcePlannedCount: 4,
      sourceApplyBlockedCount: 4,
    });
    expect(withPendingTable.assertions.allPreviewPatchesReviewed).toBe(false);
    expect(summary.previewReviewLabel).toBe('Preview Review');
    expect(summary.previewReviewText).toBe('4/6 accepted · 1 pending · 1 rejected');
  });
});
