import { describe, expect, it } from 'vitest';
import type { SourceStructureApplyPlan } from './sourceStructureApplyPlanModel';
import { sourceStructureApplyGuardReportFromApplyPlan } from './sourceStructureApplyGuardModel';

describe('source structure apply guard model', () => {
  it('records blocked apply and revert command shapes without allowing source writes', () => {
    const report = sourceStructureApplyGuardReportFromApplyPlan(applyPlanFixture(), {
      generatedAt: '2026-07-11T00:00:00.000Z',
    });

    expect(report).toMatchObject({
      schemaVersion: 'design-editor/source-structure-apply-guard-report/v1',
      runId: 'run-source-structure-apply-guard',
      sourceStructureApplyPlanId: 'source-structure-apply-plan-run-source-structure-apply-guard',
      status: 'blocked',
      sourceApplyAllowed: false,
      writesSource: false,
      mutatesSourceApplyWork: false,
      createsSourceApplyPacket: false,
      summary: {
        attemptedCommandCount: 2,
        blockedCommandCount: 2,
        sourceWriteCount: 0,
      },
      assertions: {
        referencesApplyPlan: true,
        applyPlanRequiresExplicitApproval: true,
        allApplyCommandsBlocked: true,
        allRevertCommandsBlocked: true,
        noSourceWrites: true,
        noSourceApplyWorkMutation: true,
        noSourceApplyPacketCreated: true,
        runtimeExpressionImpactStillGuarded: true,
        applicationSourceUnchanged: true,
      },
    });
    expect(report.attemptedCommands.map(command => command.mode)).toEqual(['apply', 'revert']);
    expect(
      report.attemptedCommands.every(command => command.command.endsWith('--write-source')),
    ).toBe(true);
  });
});

function applyPlanFixture(): SourceStructureApplyPlan {
  return {
    schemaVersion: 'design-editor/source-structure-apply-plan/v1',
    id: 'source-structure-apply-plan-run-source-structure-apply-guard',
    runId: 'run-source-structure-apply-guard',
    generatedAt: '2026-07-11T00:00:00.000Z',
    sourceStructurePatchDecisionPacketId:
      'source-structure-patch-decision-packet-run-source-structure-apply-guard',
    sourceStructurePatchProposalId:
      'source-structure-patch-proposal-run-source-structure-apply-guard',
    status: 'requires-explicit-approval',
    selectedDecisionId: 'approve-source-structure-patch-text',
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    createsSourceApplyPacket: false,
    plannedActions: [
      {
        id: 'source-structure-apply-action-operation-candidate-selected-detail-remove-action',
        proposalId: 'source-structure-patch-operation-candidate-selected-detail-remove-action',
        targetFile:
          'apps/tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx',
        lineStart: 125,
        lineEnd: 125,
        beforeSnippet:
          '            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>\n',
        afterSnippet: '',
        revertSnippet:
          '            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>\n',
        applyCommand:
          'source-structure apply source-structure-patch-operation-candidate-selected-detail-remove-action',
        revertCommand:
          'source-structure revert source-structure-patch-operation-candidate-selected-detail-remove-action',
        blockedCommands: [
          'source-structure apply source-structure-patch-operation-candidate-selected-detail-remove-action --write-source',
          'source-structure revert source-structure-patch-operation-candidate-selected-detail-remove-action --write-source',
        ],
        requiredApprovalEvidence: [],
        runtimeExpressionAcknowledgementRequired: true,
        dynamicDataPolicy: 'preserve-runtime-values-outside-selected-target',
        sourceApplyAllowed: false,
        writesSource: false,
        mutatesSourceApplyWork: false,
      },
    ],
    summary: {
      actionCount: 1,
      blockedCommandCount: 2,
      sourceWriteCount: 0,
    },
    assertions: {
      referencesPatchDecisionPacket: true,
      referencesPatchProposal: true,
      approveDecisionAvailable: true,
      noSourceWrites: true,
      noSourceApplyWorkMutation: true,
      noSourceApplyPacketCreated: true,
      allCommandsRemainBlocked: true,
      allActionsHaveRevertSnippet: true,
      runtimeExpressionImpactAcknowledgedByDecision: true,
    },
    notes: [],
  };
}
