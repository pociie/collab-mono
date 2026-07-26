import type { SourceStructureApplyPlan } from './sourceStructureApplyPlanModel';

export type SourceStructureApplyGuardReport = {
  schemaVersion: 'design-editor/source-structure-apply-guard-report/v1';
  id: string;
  runId: string;
  generatedAt: string;
  sourceStructureApplyPlanId: string;
  status: 'blocked';
  sourceApplyAllowed: false;
  writesSource: false;
  mutatesSourceApplyWork: false;
  createsSourceApplyPacket: false;
  attemptedCommands: Array<{
    id: string;
    actionId: string;
    command: string;
    mode: 'apply' | 'revert';
    status: 'blocked-missing-explicit-source-structure-approval';
    reason: string;
  }>;
  summary: {
    attemptedCommandCount: number;
    blockedCommandCount: number;
    sourceWriteCount: 0;
  };
  assertions: {
    referencesApplyPlan: boolean;
    applyPlanRequiresExplicitApproval: boolean;
    allApplyCommandsBlocked: boolean;
    allRevertCommandsBlocked: boolean;
    noSourceWrites: boolean;
    noSourceApplyWorkMutation: boolean;
    noSourceApplyPacketCreated: boolean;
    runtimeExpressionImpactStillGuarded: boolean;
    applicationSourceUnchanged: boolean;
  };
  notes: string[];
};

export function sourceStructureApplyGuardReportFromApplyPlan(
  applyPlan: SourceStructureApplyPlan,
  options: { generatedAt: string; id?: string },
): SourceStructureApplyGuardReport {
  const attemptedCommands = applyPlan.plannedActions.flatMap(action =>
    action.blockedCommands.map(command => ({
      id: `source-structure-apply-guard-${action.id}-${command.includes(' revert ') ? 'revert' : 'apply'}`,
      actionId: action.id,
      command,
      mode: command.includes(' revert ') ? ('revert' as const) : ('apply' as const),
      status: 'blocked-missing-explicit-source-structure-approval' as const,
      reason:
        'Source-structure apply/revert commands require a later explicit approval and apply packet before writes can be enabled.',
    })),
  );

  return {
    schemaVersion: 'design-editor/source-structure-apply-guard-report/v1',
    id: options.id ?? `source-structure-apply-guard-report-${applyPlan.runId}`,
    runId: applyPlan.runId,
    generatedAt: options.generatedAt,
    sourceStructureApplyPlanId: applyPlan.id,
    status: 'blocked',
    sourceApplyAllowed: false,
    writesSource: false,
    mutatesSourceApplyWork: false,
    createsSourceApplyPacket: false,
    attemptedCommands,
    summary: {
      attemptedCommandCount: attemptedCommands.length,
      blockedCommandCount: attemptedCommands.length,
      sourceWriteCount: 0,
    },
    assertions: {
      referencesApplyPlan:
        applyPlan.schemaVersion === 'design-editor/source-structure-apply-plan/v1',
      applyPlanRequiresExplicitApproval: applyPlan.status === 'requires-explicit-approval',
      allApplyCommandsBlocked: attemptedCommands
        .filter(command => command.mode === 'apply')
        .every(command => command.status === 'blocked-missing-explicit-source-structure-approval'),
      allRevertCommandsBlocked: attemptedCommands
        .filter(command => command.mode === 'revert')
        .every(command => command.status === 'blocked-missing-explicit-source-structure-approval'),
      noSourceWrites: true,
      noSourceApplyWorkMutation: true,
      noSourceApplyPacketCreated: true,
      runtimeExpressionImpactStillGuarded: applyPlan.plannedActions.every(
        action =>
          action.runtimeExpressionAcknowledgementRequired === false ||
          action.dynamicDataPolicy === 'preserve-runtime-values-outside-selected-target',
      ),
      applicationSourceUnchanged: true,
    },
    notes: [
      'This guard report is non-executing evidence; it records command shapes as blocked attempts only.',
      'A future source-structure apply tool must require explicit approval and snippet re-check evidence before writes are allowed.',
    ],
  };
}
