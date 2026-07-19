import { describe, expect, it } from 'vitest';
import {
  RuntimeContextInspection,
  RuntimeContextInspectionPosture,
  RuntimeContextRecoveryEvidence,
  RuntimeLoadedContextInventory,
  RuntimeLoadedContextMaterial,
  RuntimeContextPayloadCoverage,
  RuntimeSubagentContextCarry,
} from './runtime-context-inspection.js';

describe('RuntimeContextInspection', () => {
  it('assesses missing target directory and critical budget overflow as insufficient context', () => {
    const inspection = RuntimeContextInspection.assess({
      agentRole: 'orchestrator',
      intent: 'workspace_edit',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      loadedContext: [
        { kind: 'workspace_file', label: 'src/App.tsx', excerpt: 'x'.repeat(40_001) },
      ],
    });
    const outcome = inspection.inspectionOutcome();
    const report = outcome.toReport();

    expect(outcome.status()).toBe('insufficient');
    expect(outcome.hasDeficiency()).toBe(true);
    expect(outcome.requiresContextRecovery()).toBe(true);
    expect(outcome.missingContextCount()).toBe(1);
    expect(outcome.riskyContextCount()).toBe(0);
    expect(outcome.misplacedContextCount()).toBe(0);
    expect(outcome.exceededBudgetKindCount()).toBe(1);
    expect(inspection.toReport()).toEqual(report);
    expect(report.status).toBe('insufficient');
    expect(report.missingContext).toMatchObject([
      { code: 'edit_without_target_dir' },
    ]);
    expect(report.budget.exceededKinds).toEqual(['explicitFileRefs']);
    expect(report.recommendations).toEqual(expect.arrayContaining([
      expect.stringContaining('누락:'),
      expect.stringContaining('예산 초과(explicitFileRefs)'),
    ]));
    expect(report.traceSummary).toContain('Context insufficient');
  });

  it('represents whether inspected context requires recovery', () => {
    const sufficient = RuntimeContextInspection.assess({
      agentRole: 'orchestrator',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      loadedContext: [
        { kind: 'workspace_directory', label: 'src', excerpt: 'tree' },
      ],
    }).inspectionOutcome();
    const warning = RuntimeContextInspection.assess({
      agentRole: 'orchestrator',
      toolPolicy: { workspaceEdit: 'proposalOnly', providerNativeTools: 'allowed' },
      loadedContext: [
        { kind: 'workspace_directory', label: 'src', excerpt: 'tree' },
      ],
    }).inspectionOutcome();
    const insufficient = RuntimeContextInspection.assess({
      agentRole: 'orchestrator',
      intent: 'workspace_edit',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      loadedContext: [],
    }).inspectionOutcome();

    expect(sufficient.hasDeficiency()).toBe(false);
    expect(sufficient.requiresContextRecovery()).toBe(false);
    expect(sufficient.warnsContextReadiness()).toBe(false);
    expect(warning.hasDeficiency()).toBe(true);
    expect(warning.requiresContextRecovery()).toBe(false);
    expect(warning.warnsContextReadiness()).toBe(true);
    expect(insufficient.hasDeficiency()).toBe(true);
    expect(insufficient.requiresContextRecovery()).toBe(true);
    expect(insufficient.warnsContextReadiness()).toBe(false);
    expect(warning.readinessPosture().snapshot()).toEqual({
      status: 'warning',
      ready: false,
      warnsContextReadiness: true,
      requiresContextRecovery: false,
    });
    expect(RuntimeContextInspectionPosture.fromStatus('custom').snapshot()).toEqual({
      status: 'custom',
      ready: true,
      warnsContextReadiness: false,
      requiresContextRecovery: false,
    });
  });

  it('represents context recovery evidence from optional inspection reports', () => {
    const missingInspection = RuntimeContextRecoveryEvidence.fromInspection(undefined);
    const sufficientInspection = RuntimeContextRecoveryEvidence.fromInspection(RuntimeContextInspection.assess({
      agentRole: 'orchestrator',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      loadedContext: [
        { kind: 'workspace_directory', label: 'src', excerpt: 'tree' },
      ],
    }).toReport());
    const insufficientInspection = RuntimeContextRecoveryEvidence.fromInspection(RuntimeContextInspection.assess({
      agentRole: 'orchestrator',
      intent: 'workspace_edit',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      loadedContext: [],
    }).toReport());

    expect(missingInspection.inspected()).toBe(false);
    expect(missingInspection.requiresContextRecovery()).toBe(false);
    expect(missingInspection.snapshot()).toEqual({
      inspected: false,
      requiresContextRecovery: false,
    });
    expect(sufficientInspection.snapshot()).toEqual({
      inspected: true,
      status: 'sufficient',
      requiresContextRecovery: false,
    });
    expect(insufficientInspection.snapshot()).toEqual({
      inspected: true,
      status: 'insufficient',
      requiresContextRecovery: true,
    });
  });

  it('classifies risky and misplaced context without leaking mutable report collections', () => {
    const inspection = RuntimeContextInspection.assess({
      agentRole: 'sub_agent',
      toolPolicy: { workspaceEdit: 'disabled', providerNativeTools: 'allowed' },
      loadedContext: [
        { kind: 'workspace_directory', label: 'src', excerpt: 'tree' },
        { kind: 'workspace_file', label: '.env', path: '/workspace/.env', excerpt: 'TOKEN=secret' },
        { kind: 'chat_message', label: 'message 1', excerpt: 'a' },
        { kind: 'orchestrator_run', label: 'run 1', excerpt: 'b' },
        { kind: 'sub_agent_run', label: 'run 2', excerpt: 'c' },
        { kind: 'session_recall', label: 'recall', excerpt: 'd' },
      ],
    });
    const report = inspection.toReport();

    expect(report.status).toBe('warning');
    expect(report.riskyContext.map(finding => finding.code)).toEqual([
      'provider_native_tools_enabled',
      'sensitive_ref',
    ]);
    expect(report.misplacedContext).toMatchObject([
      { code: 'subagent_carries_conversation' },
    ]);

    (report.riskyContext as Array<{ code: string; message: string }>).push({
      code: 'mutated',
      message: 'mutated',
    });

    expect(inspection.toReport().riskyContext.map(finding => finding.code)).toEqual([
      'provider_native_tools_enabled',
      'sensitive_ref',
    ]);
  });

  it('keeps inspection outcome reports isolated from internal collections', () => {
    const inspection = RuntimeContextInspection.assess({
      agentRole: 'sub_agent',
      toolPolicy: { workspaceEdit: 'disabled', providerNativeTools: 'allowed' },
      loadedContext: [
        { kind: 'workspace_file', label: '.env', path: '/workspace/.env', excerpt: 'TOKEN=secret' },
      ],
    });
    const report = inspection.inspectionOutcome().toReport();

    (report.riskyContext as Array<{ code: string; message: string }>).push({
      code: 'mutated',
      message: 'mutated',
    });
    (report.budget.exceededKinds as string[]).push('mutated');

    const nextReport = inspection.inspectionOutcome().toReport();

    expect(nextReport.riskyContext.map(finding => finding.code)).toEqual([
      'provider_native_tools_enabled',
      'sensitive_ref',
    ]);
    expect(nextReport.budget.exceededKinds).toEqual([]);
  });

  it('owns provided budget reports after assessment', () => {
    const budgetReport = {
      usedByKind: {
        explicitFileRefs: 40_001,
      },
      exceededKinds: ['explicitFileRefs'],
    } as const;
    const inspection = RuntimeContextInspection.assess({
      agentRole: 'orchestrator',
      intent: 'workspace_edit',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      loadedContext: [
        { kind: 'workspace_directory', label: 'src', excerpt: 'tree' },
      ],
      budgetReport,
    });

    (budgetReport.usedByKind as Record<string, number>).explicitFileRefs = 0;
    (budgetReport.exceededKinds as unknown as string[]).push('mutated');

    expect(inspection.inspectionOutcome().toReport().budget).toEqual({
      usedByKind: {
        explicitFileRefs: 40_001,
      },
      exceededKinds: ['explicitFileRefs'],
    });
  });

  it('requires instruction payload for handoff inspection', () => {
    const report = RuntimeContextInspection.assess({
      agentRole: 'sub_agent',
      toolPolicy: { workspaceEdit: 'disabled' },
      handoff: { fromAgentId: 'orchestrator', toAgentId: 'frontend' },
      loadedContext: [
        { kind: 'workspace_directory', label: 'src', excerpt: '   ' },
      ],
    }).toReport();

    expect(report.status).toBe('insufficient');
    expect(report.missingContext).toMatchObject([
      { code: 'handoff_without_payload' },
    ]);
  });

  it('represents loaded instruction payload coverage as a reusable value object', () => {
    const coverage = RuntimeContextPayloadCoverage.inspect([
      { kind: 'workspace_directory', label: 'src', excerpt: '   ' },
      { kind: 'chat_message', label: 'instruction', excerpt: 'continue the refactor' },
      { kind: 'workspace_file', label: 'empty file', excerpt: '' },
    ]);

    expect(coverage.includesInstructionPayload()).toBe(true);
    expect(coverage.missesHandoffInstructionPayload({
      fromAgentId: 'orchestrator',
      toAgentId: 'frontend',
    })).toBe(false);
    expect(coverage.snapshot()).toEqual({
      instructionPayloadCount: 1,
      hasInstructionPayload: true,
      workspaceDirectoryCount: 1,
      hasWorkspaceDirectory: true,
    });
  });

  it('detects handoff payload deficiency through the payload coverage value object', () => {
    const coverage = RuntimeContextPayloadCoverage.inspect([
      { kind: 'workspace_directory', label: 'src', excerpt: '   ' },
    ]);

    expect(coverage.includesInstructionPayload()).toBe(false);
    expect(coverage.missesHandoffInstructionPayload()).toBe(false);
    expect(coverage.missesHandoffInstructionPayload({
      fromAgentId: 'orchestrator',
      toAgentId: 'frontend',
    })).toBe(true);
    expect(coverage.snapshot()).toEqual({
      instructionPayloadCount: 0,
      hasInstructionPayload: false,
      workspaceDirectoryCount: 1,
      hasWorkspaceDirectory: true,
    });
  });

  it('describes subagent conversation carry as reusable context material', () => {
    const loadedContext = [
      { kind: 'chat_message', label: 'message-1' },
      { kind: 'orchestrator_run', label: 'run-1' },
      { kind: 'sub_agent_run', label: 'sub-1' },
      { kind: 'session_recall', label: 'session-1' },
      { kind: 'workspace_file', label: 'src/App.tsx' },
    ];
    const carry = RuntimeSubagentContextCarry.inspect({
      loadedContext,
      conversationLimit: 3,
    });
    loadedContext.push({ kind: 'chat_message', label: 'mutated' });

    expect(carry.previousReplyCount()).toBe(4);
    expect(carry.conversationLimit()).toBe(3);
    expect(carry.exceedsConversationLimit()).toBe(true);
    expect(carry.snapshot()).toEqual({
      previousReplyCount: 4,
      conversationLimit: 3,
      exceedsConversationLimit: true,
    });
  });

  it('counts loaded context material through a reusable inventory value object', () => {
    const loadedContext = [
      { kind: 'workspace_directory', label: 'src' },
      { kind: 'workspace_file', label: 'src/App.tsx' },
    ];
    const inventory = RuntimeLoadedContextInventory.from({ loadedContext });
    loadedContext.push({ kind: 'mission_doc', label: 'mission' });

    expect(inventory.count()).toBe(2);
    expect(inventory.empty()).toBe(false);
    expect(inventory.loadedItems()).toEqual([
      { kind: 'workspace_directory', label: 'src' },
      { kind: 'workspace_file', label: 'src/App.tsx' },
    ]);
    expect(inventory.snapshot()).toEqual({ loadedContextCount: 2 });
    expect(RuntimeLoadedContextInventory.from({}).loadedItems()).toEqual([]);
    expect(RuntimeLoadedContextInventory.from({}).empty()).toBe(true);
  });

  it('keeps loaded context material isolated from nested mutations', () => {
    const loadedAt = new Date('2026-07-01T00:00:00.000Z');
    const loadedContext = [
      {
        kind: 'workspace_file',
        label: 'src/App.tsx',
        metadata: {
          tags: ['source'],
          loadedAt,
        },
      },
    ];
    const inventory = RuntimeLoadedContextInventory.from({ loadedContext });

    loadedContext[0].metadata.tags.push('source-mutated');
    loadedAt.setUTCFullYear(2030);

    const firstRead = inventory.loadedItems();
    firstRead[0].metadata.tags.push('read-mutated');
    firstRead[0].metadata.loadedAt.setUTCFullYear(2031);

    expect(inventory.loadedItems()).toEqual([
      {
        kind: 'workspace_file',
        label: 'src/App.tsx',
        metadata: {
          tags: ['source'],
          loadedAt: new Date('2026-07-01T00:00:00.000Z'),
        },
      },
    ]);
  });

  it('provides loaded context material for inspection and confidence collaborators', () => {
    const loadedContext = [
      { kind: 'workspace_directory', label: 'src' },
      { kind: 'workspace_file', label: 'src/App.tsx' },
    ];
    const material = RuntimeLoadedContextMaterial.from({ loadedContext });
    const loadedItems = material.loadedItems() as Array<{ kind: string; label: string }>;
    const inventoryItems = material.inventory().loadedItems() as Array<{ kind: string; label: string }>;
    const inspectionItems = material.inspectionLoadedItems() as Array<{ kind: string; label: string }>;
    const confidenceItems = material.confidenceInventory().loadedItems() as Array<{ kind: string; label: string }>;

    expect(material.count()).toBe(2);
    expect(material.empty()).toBe(false);
    expect(material.snapshot()).toEqual({ loadedContextCount: 2 });
    expect(loadedItems).toEqual(loadedContext);
    expect(inventoryItems).toEqual(loadedContext);
    expect(inspectionItems).toEqual(loadedContext);
    expect(confidenceItems).toEqual(loadedContext);

    loadedItems[0]!.label = 'mutated-loaded-item';
    inventoryItems[1]!.label = 'mutated-inventory-item';
    inspectionItems[0]!.label = 'mutated-inspection-item';
    confidenceItems[1]!.label = 'mutated-confidence-item';

    expect(material.loadedItems()).toEqual(loadedContext);
    expect(material.inventory().loadedItems()).toEqual(loadedContext);
    expect(material.inspectionLoadedItems()).toEqual(loadedContext);
    expect(material.confidenceInventory().loadedItems()).toEqual(loadedContext);
  });
});
