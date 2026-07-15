import {
  budgetKindForContextKind,
  computeBudgetReport,
  CRITICAL_BUDGET_KINDS,
  type BudgetReport,
  type ContextBudgetKind,
} from './runtime-context-budget.js';

export type RuntimeContextInspectionAgentRole = 'orchestrator' | 'sub_agent';

export type RuntimeContextInspectionIntent =
  | 'workspace_edit'
  | 'status_query'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';

export type RuntimeContextInspectionStatus = 'sufficient' | 'warning' | 'insufficient';

export interface RuntimeContextInspectionLoadedItem {
  readonly kind: string;
  readonly label: string;
  readonly path?: string;
  readonly excerpt?: string;
}

export interface RuntimeContextInspectionToolPolicy {
  readonly workspaceEdit?: string;
  readonly providerNativeTools?: string;
}

export interface RuntimeContextInspectionHandoff {
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly trigger?: string;
  readonly context?: string;
}

export interface RuntimeContextFinding {
  readonly code: string;
  readonly message: string;
  readonly refLabel?: string;
}

export interface RuntimeContextInspectionInput {
  readonly agentRole: RuntimeContextInspectionAgentRole;
  readonly toolPolicy: RuntimeContextInspectionToolPolicy;
  readonly loadedContext: readonly RuntimeContextInspectionLoadedItem[];
  readonly handoff?: RuntimeContextInspectionHandoff;
  readonly budgetReport?: BudgetReport;
  readonly intent?: RuntimeContextInspectionIntent;
}

export interface RuntimeContextInspectionReport {
  readonly status: RuntimeContextInspectionStatus;
  readonly budget: {
    readonly usedByKind: Readonly<Record<string, number>>;
    readonly exceededKinds: readonly string[];
  };
  readonly missingContext: readonly RuntimeContextFinding[];
  readonly riskyContext: readonly RuntimeContextFinding[];
  readonly misplacedContext: readonly RuntimeContextFinding[];
  readonly recommendations: readonly string[];
  readonly traceSummary: string;
}

export interface RuntimeContextPayloadCoverageSnapshot {
  readonly instructionPayloadCount: number;
  readonly hasInstructionPayload: boolean;
  readonly workspaceDirectoryCount: number;
  readonly hasWorkspaceDirectory: boolean;
}

export interface RuntimeLoadedContextInventorySnapshot {
  readonly loadedContextCount: number;
}

export interface RuntimeContextInspectionPostureSnapshot {
  readonly status: string;
  readonly ready: boolean;
  readonly warnsContextReadiness: boolean;
  readonly requiresContextRecovery: boolean;
}

export interface RuntimeContextRecoveryEvidenceSnapshot {
  readonly inspected: boolean;
  readonly requiresContextRecovery: boolean;
  readonly status?: RuntimeContextInspectionStatus;
}

export interface RuntimeSubagentContextCarrySnapshot {
  readonly previousReplyCount: number;
  readonly conversationLimit: number;
  readonly exceedsConversationLimit: boolean;
}

export interface RuntimeContextRiskMaterialSnapshot {
  readonly status?: RuntimeContextInspectionStatus;
  readonly missingContextCount: number;
  readonly riskyContextCount: number;
  readonly misplacedContextCount: number;
}

const SENSITIVE_PATTERN = /(^|[/.])(?:\.env|\.ssh|secrets?|token|credentials?)\b/i;
const SUBAGENT_CONVERSATION_LIMIT = 3;
const PREVIOUS_REPLY_KINDS = new Set([
  'chat_message',
  'orchestrator_run',
  'sub_agent_run',
  'session_recall',
]);

const cloneFinding = (finding: RuntimeContextFinding): RuntimeContextFinding => ({ ...finding });

const cloneReport = (report: RuntimeContextInspectionReport): RuntimeContextInspectionReport => ({
  status: report.status,
  budget: {
    usedByKind: { ...report.budget.usedByKind },
    exceededKinds: [...report.budget.exceededKinds],
  },
  missingContext: report.missingContext.map(cloneFinding),
  riskyContext: report.riskyContext.map(cloneFinding),
  misplacedContext: report.misplacedContext.map(cloneFinding),
  recommendations: [...report.recommendations],
  traceSummary: report.traceSummary,
});

export class RuntimeContextInspectionOutcome {
  private constructor(private readonly report: RuntimeContextInspectionReport) {}

  static from(report: RuntimeContextInspectionReport): RuntimeContextInspectionOutcome {
    return new RuntimeContextInspectionOutcome(cloneReport(report));
  }

  status(): RuntimeContextInspectionStatus {
    return this.report.status;
  }

  missingContextCount(): number {
    return this.report.missingContext.length;
  }

  riskyContextCount(): number {
    return this.report.riskyContext.length;
  }

  misplacedContextCount(): number {
    return this.report.misplacedContext.length;
  }

  riskMaterial(): RuntimeContextRiskMaterialSnapshot {
    return {
      status: this.status(),
      missingContextCount: this.missingContextCount(),
      riskyContextCount: this.riskyContextCount(),
      misplacedContextCount: this.misplacedContextCount(),
    };
  }

  exceededBudgetKindCount(): number {
    return this.report.budget.exceededKinds.length;
  }

  hasDeficiency(): boolean {
    return !this.readinessPosture().ready();
  }

  requiresContextRecovery(): boolean {
    return this.readinessPosture().requiresContextRecovery();
  }

  warnsContextReadiness(): boolean {
    return this.readinessPosture().warnsContextReadiness();
  }

  readinessPosture(): RuntimeContextInspectionPosture {
    return RuntimeContextInspectionPosture.fromStatus(this.status());
  }

  toReport(): RuntimeContextInspectionReport {
    return cloneReport(this.report);
  }
}

export class RuntimeContextRiskMaterialCandidate {
  private constructor(private readonly inspection?: RuntimeContextInspectionReport) {}

  static fromOptionalInspection(
    inspection?: RuntimeContextInspectionReport,
  ): RuntimeContextRiskMaterialCandidate {
    return new RuntimeContextRiskMaterialCandidate(
      inspection ? cloneReport(inspection) : undefined,
    );
  }

  material(): RuntimeContextRiskMaterialSnapshot | undefined {
    if (!this.inspection) return undefined;
    return RuntimeContextInspectionOutcome.from(this.inspection).riskMaterial();
  }
}

export class RuntimeContextInspectionPosture {
  private constructor(private readonly value: RuntimeContextInspectionPostureSnapshot) {}

  static fromStatus(status: string): RuntimeContextInspectionPosture {
    const warnsContextReadiness = status === 'warning';
    const requiresContextRecovery = status === 'insufficient';
    return new RuntimeContextInspectionPosture({
      status,
      ready: !warnsContextReadiness && !requiresContextRecovery,
      warnsContextReadiness,
      requiresContextRecovery,
    });
  }

  ready(): boolean {
    return this.value.ready;
  }

  warnsContextReadiness(): boolean {
    return this.value.warnsContextReadiness;
  }

  requiresContextRecovery(): boolean {
    return this.value.requiresContextRecovery;
  }

  snapshot(): RuntimeContextInspectionPostureSnapshot {
    return { ...this.value };
  }
}

export class RuntimeContextRecoveryEvidence {
  private constructor(private readonly value: RuntimeContextRecoveryEvidenceSnapshot) {}

  static fromInspection(
    inspection: RuntimeContextInspectionReport | undefined,
  ): RuntimeContextRecoveryEvidence {
    if (!inspection) {
      return new RuntimeContextRecoveryEvidence({
        inspected: false,
        requiresContextRecovery: false,
      });
    }

    const outcome = RuntimeContextInspectionOutcome.from(inspection);
    return new RuntimeContextRecoveryEvidence({
      inspected: true,
      status: outcome.status(),
      requiresContextRecovery: outcome.requiresContextRecovery(),
    });
  }

  inspected(): boolean {
    return this.value.inspected;
  }

  requiresContextRecovery(): boolean {
    return this.value.requiresContextRecovery;
  }

  snapshot(): RuntimeContextRecoveryEvidenceSnapshot {
    return { ...this.value };
  }
}

export class RuntimeContextPayloadCoverage {
  private constructor(
    private readonly payloadCount: number,
    private readonly workspaceDirectoryCount: number,
  ) {}

  static inspect(items: readonly RuntimeContextInspectionLoadedItem[]): RuntimeContextPayloadCoverage {
    return new RuntimeContextPayloadCoverage(
      items.filter(item => RuntimeContextPayloadCoverage.hasPayload(item)).length,
      items.filter(item => RuntimeContextPayloadCoverage.isWorkspaceDirectory(item)).length,
    );
  }

  includesInstructionPayload(): boolean {
    return this.payloadCount > 0;
  }

  includesWorkspaceDirectory(): boolean {
    return this.workspaceDirectoryCount > 0;
  }

  missesHandoffInstructionPayload(handoff?: RuntimeContextInspectionHandoff): boolean {
    if (!handoff) return false;
    return !this.includesInstructionPayload();
  }

  snapshot(): RuntimeContextPayloadCoverageSnapshot {
    return {
      instructionPayloadCount: this.payloadCount,
      hasInstructionPayload: this.includesInstructionPayload(),
      workspaceDirectoryCount: this.workspaceDirectoryCount,
      hasWorkspaceDirectory: this.includesWorkspaceDirectory(),
    };
  }

  private static hasPayload(item: RuntimeContextInspectionLoadedItem): boolean {
    return Boolean(item.excerpt && item.excerpt.trim());
  }

  private static isWorkspaceDirectory(item: RuntimeContextInspectionLoadedItem): boolean {
    return item.kind === 'workspace_directory';
  }
}

export class RuntimeSubagentContextCarry {
  private constructor(
    private readonly previousReplyCountValue: number,
    private readonly conversationLimitValue: number,
  ) {}

  static inspect(input: {
    readonly loadedContext: readonly RuntimeContextInspectionLoadedItem[];
    readonly conversationLimit?: number;
  }): RuntimeSubagentContextCarry {
    return new RuntimeSubagentContextCarry(
      input.loadedContext.filter(item => RuntimeSubagentContextCarry.isPreviousReply(item)).length,
      input.conversationLimit ?? SUBAGENT_CONVERSATION_LIMIT,
    );
  }

  previousReplyCount(): number {
    return this.previousReplyCountValue;
  }

  conversationLimit(): number {
    return this.conversationLimitValue;
  }

  exceedsConversationLimit(): boolean {
    return this.previousReplyCountValue > this.conversationLimitValue;
  }

  snapshot(): RuntimeSubagentContextCarrySnapshot {
    return {
      previousReplyCount: this.previousReplyCount(),
      conversationLimit: this.conversationLimit(),
      exceedsConversationLimit: this.exceedsConversationLimit(),
    };
  }

  private static isPreviousReply(item: RuntimeContextInspectionLoadedItem): boolean {
    return PREVIOUS_REPLY_KINDS.has(item.kind);
  }
}

export class RuntimeLoadedContextInventory<TLoadedContext = unknown> {
  private constructor(private readonly loadedItemsValue: readonly TLoadedContext[]) {}

  static from<TLoadedContext = unknown>(input: {
    readonly loadedContext?: readonly TLoadedContext[];
  }): RuntimeLoadedContextInventory<TLoadedContext> {
    return new RuntimeLoadedContextInventory(
      (input.loadedContext ?? []).map(cloneLoadedContextMaterial),
    );
  }

  count(): number {
    return this.loadedItemsValue.length;
  }

  empty(): boolean {
    return this.count() === 0;
  }

  loadedItems(): readonly TLoadedContext[] {
    return this.loadedItemsValue.map(cloneLoadedContextMaterial);
  }

  snapshot(): RuntimeLoadedContextInventorySnapshot {
    return {
      loadedContextCount: this.count(),
    };
  }
}

export class RuntimeLoadedContextMaterial<TLoadedContext = unknown> {
  private constructor(private readonly inventoryValue: RuntimeLoadedContextInventory<TLoadedContext>) {}

  static from<TLoadedContext = unknown>(input: {
    readonly loadedContext?: readonly TLoadedContext[];
  }): RuntimeLoadedContextMaterial<TLoadedContext> {
    return new RuntimeLoadedContextMaterial(RuntimeLoadedContextInventory.from(input));
  }

  loadedItems(): readonly TLoadedContext[] {
    return this.inventoryValue.loadedItems();
  }

  inspectionLoadedItems(): readonly TLoadedContext[] {
    return this.loadedItems();
  }

  inventory(): RuntimeLoadedContextInventory<TLoadedContext> {
    return RuntimeLoadedContextInventory.from({
      loadedContext: this.loadedItems(),
    });
  }

  confidenceInventory(): RuntimeLoadedContextInventory<TLoadedContext> {
    return this.inventory();
  }

  count(): number {
    return this.inventoryValue.count();
  }

  empty(): boolean {
    return this.inventoryValue.empty();
  }

  snapshot(): RuntimeLoadedContextInventorySnapshot {
    return this.inventoryValue.snapshot();
  }
}

const cloneLoadedContextMaterial = <TLoadedContext>(item: TLoadedContext): TLoadedContext =>
  cloneUnknown(item) as TLoadedContext;

function cloneUnknown(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item));
  }

  if (value instanceof Date) {
    return new Date(value.getTime());
  }

  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneUnknown(entry)]),
    );
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function approximateBudgetReport(items: readonly RuntimeContextInspectionLoadedItem[]): BudgetReport {
  return computeBudgetReport(
    items
      .map(item => {
        const kind = budgetKindForContextKind(item.kind);
        return kind ? { kind, chars: item.excerpt?.length ?? 0 } : null;
      })
      .filter((entry): entry is { kind: ContextBudgetKind; chars: number } => entry !== null),
  );
}

function statusFor(input: {
  readonly missing: readonly RuntimeContextFinding[];
  readonly risky: readonly RuntimeContextFinding[];
  readonly misplaced: readonly RuntimeContextFinding[];
  readonly exceededKinds: readonly string[];
}): RuntimeContextInspectionStatus {
  const criticalExceeded = input.exceededKinds.some(kind =>
    (CRITICAL_BUDGET_KINDS as readonly string[]).includes(kind),
  );
  if (input.missing.length > 0 || criticalExceeded) return 'insufficient';
  if (input.risky.length > 0 || input.misplaced.length > 0 || input.exceededKinds.length > 0) {
    return 'warning';
  }
  return 'sufficient';
}

export class RuntimeContextInspection {
  private constructor(private readonly report: RuntimeContextInspectionReport) {}

  static assess(input: RuntimeContextInspectionInput): RuntimeContextInspection {
    const budget = input.budgetReport ?? approximateBudgetReport(input.loadedContext);
    const missingContext = RuntimeContextInspection.missingContext(input);
    const riskyContext = RuntimeContextInspection.riskyContext(input);
    const misplacedContext = RuntimeContextInspection.misplacedContext(input);
    const status = statusFor({
      missing: missingContext,
      risky: riskyContext,
      misplaced: misplacedContext,
      exceededKinds: budget.exceededKinds,
    });

    return new RuntimeContextInspection({
      status,
      budget: {
        usedByKind: { ...budget.usedByKind } as Readonly<Record<string, number>>,
        exceededKinds: [...budget.exceededKinds],
      },
      missingContext,
      riskyContext,
      misplacedContext,
      recommendations: RuntimeContextInspection.recommendations({
        missingContext,
        misplacedContext,
        exceededKinds: budget.exceededKinds,
      }),
      traceSummary: RuntimeContextInspection.traceSummary({
        status,
        missingContext,
        riskyContext,
        misplacedContext,
        exceededKinds: budget.exceededKinds,
      }),
    });
  }

  inspectionOutcome(): RuntimeContextInspectionOutcome {
    return RuntimeContextInspectionOutcome.from(this.report);
  }

  toReport(): RuntimeContextInspectionReport {
    return this.inspectionOutcome().toReport();
  }

  private static missingContext(input: RuntimeContextInspectionInput): RuntimeContextFinding[] {
    const findings: RuntimeContextFinding[] = [];
    const payloadCoverage = RuntimeContextPayloadCoverage.inspect(input.loadedContext);
    if (
      input.intent === 'workspace_edit' &&
      input.toolPolicy.workspaceEdit !== 'disabled' &&
      !payloadCoverage.includesWorkspaceDirectory()
    ) {
      findings.push({
        code: 'edit_without_target_dir',
        message: '워크스페이스 편집 요청인데 대상 디렉터리(workspace_directory) 컨텍스트가 없습니다.',
      });
    }
    if (payloadCoverage.missesHandoffInstructionPayload(input.handoff)) {
      findings.push({
        code: 'handoff_without_payload',
        message: 'handoff가 있지만 전달된 instruction/output 컨텍스트가 비어 있습니다.',
      });
    }
    return findings;
  }

  private static riskyContext(input: RuntimeContextInspectionInput): RuntimeContextFinding[] {
    const findings: RuntimeContextFinding[] = [];
    if (input.toolPolicy.providerNativeTools && input.toolPolicy.providerNativeTools !== 'disabled') {
      findings.push({
        code: 'provider_native_tools_enabled',
        message: 'provider native tool이 활성화되어 있습니다. Collab Tool Runtime 뒤에 두는 것을 권장합니다.',
      });
    }
    for (const item of input.loadedContext) {
      if (SENSITIVE_PATTERN.test(item.path ?? '') || SENSITIVE_PATTERN.test(item.label)) {
        findings.push({
          code: 'sensitive_ref',
          message: '민감 정보로 보이는 참조가 컨텍스트에 포함되어 있습니다.',
          refLabel: item.label,
        });
      }
    }
    return findings;
  }

  private static misplacedContext(input: RuntimeContextInspectionInput): RuntimeContextFinding[] {
    if (input.agentRole !== 'sub_agent') return [];
    const contextCarry = RuntimeSubagentContextCarry.inspect({
      loadedContext: input.loadedContext,
    });
    if (!contextCarry.exceedsConversationLimit()) return [];
    return [{
      code: 'subagent_carries_conversation',
      message: `Subagent에 이전 대화/응답 컨텍스트가 ${contextCarry.previousReplyCount()}개로 과다합니다. 위임 작업에 필요한 최소만 전달하세요.`,
    }];
  }

  private static recommendations(input: {
    readonly missingContext: readonly RuntimeContextFinding[];
    readonly misplacedContext: readonly RuntimeContextFinding[];
    readonly exceededKinds: readonly string[];
  }): readonly string[] {
    return [
      ...input.missingContext.map(finding => `누락: ${finding.message}`),
      ...(input.exceededKinds.length > 0
        ? [`예산 초과(${input.exceededKinds.join(', ')}): 요약/외부화로 줄이세요.`]
        : []),
      ...input.misplacedContext.map(finding => `경계: ${finding.message}`),
    ];
  }

  private static traceSummary(input: {
    readonly status: RuntimeContextInspectionStatus;
    readonly missingContext: readonly RuntimeContextFinding[];
    readonly riskyContext: readonly RuntimeContextFinding[];
    readonly misplacedContext: readonly RuntimeContextFinding[];
    readonly exceededKinds: readonly string[];
  }): string {
    if (input.status === 'sufficient') return 'Context 충분: 누락·경계오염·예산 초과 없음';
    const parts: string[] = [];
    if (input.missingContext.length) parts.push(`누락 ${input.missingContext.length}`);
    if (input.exceededKinds.length) parts.push(`예산초과 ${input.exceededKinds.length}`);
    if (input.riskyContext.length) parts.push(`위험 ${input.riskyContext.length}`);
    if (input.misplacedContext.length) parts.push(`경계오염 ${input.misplacedContext.length}`);
    return `Context ${input.status}: ${parts.join(' · ')}`;
  }
}
