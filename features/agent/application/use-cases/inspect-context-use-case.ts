// Context Inspection use-case — 결정론적 규칙으로 context 품질을 1차 판단한다.
//
// 설계 문서: resources/plan/context-engineering-context-inspection.md §4

import type {
  ContextFinding,
  ContextInspectionReport,
  ContextInspectionStatus,
  InspectContext,
  InspectContextInput,
  LoadedContextItem,
} from '../ports/inbound/inspect-context.js';
import {
  budgetKindForContextKind,
  computeBudgetReport,
  CRITICAL_BUDGET_KINDS,
  type BudgetReport,
  type ContextBudgetKind,
} from '../context-budget.js';

const SENSITIVE_PATTERN = /(^|[\/\.])(?:\.env|\.ssh|secrets?|token|credentials?)\b/i;
const SUBAGENT_CONVERSATION_LIMIT = 3;
const PREVIOUS_REPLY_KINDS = new Set([
  'chat_message',
  'orchestrator_run',
  'sub_agent_run',
  'session_recall',
]);

function isPreviousReply(item: LoadedContextItem): boolean {
  return PREVIOUS_REPLY_KINDS.has(item.kind);
}

function hasInstructionPayload(items: readonly LoadedContextItem[]): boolean {
  return items.some(item => Boolean(item.excerpt && item.excerpt.trim()));
}

function approximateBudgetReport(items: readonly LoadedContextItem[]): BudgetReport {
  return computeBudgetReport(
    items
      .map(item => {
        const kind = budgetKindForContextKind(item.kind);
        return kind ? { kind, chars: item.excerpt?.length ?? 0 } : null;
      })
      .filter((entry): entry is { kind: ContextBudgetKind; chars: number } => entry !== null),
  );
}

function deriveStatus(input: {
  missing: readonly ContextFinding[];
  risky: readonly ContextFinding[];
  misplaced: readonly ContextFinding[];
  exceededKinds: readonly string[];
}): ContextInspectionStatus {
  const criticalExceeded = input.exceededKinds.some(kind =>
    (CRITICAL_BUDGET_KINDS as readonly string[]).includes(kind),
  );
  if (input.missing.length > 0 || criticalExceeded) return 'insufficient';
  if (input.risky.length > 0 || input.misplaced.length > 0 || input.exceededKinds.length > 0) {
    return 'warning';
  }
  return 'sufficient';
}

export function createInspectContextUseCase(): InspectContext {
  return {
    conduct(input: InspectContextInput): ContextInspectionReport {
      const budget = input.budgetReport ?? approximateBudgetReport(input.loadedContext);

      const missingContext: ContextFinding[] = [];
      const riskyContext: ContextFinding[] = [];
      const misplacedContext: ContextFinding[] = [];

      // ── missing ──────────────────────────────────────────────────────────
      if (
        input.intent === 'workspace_edit' &&
        input.toolPolicy.workspaceEdit !== 'disabled' &&
        !input.loadedContext.some(item => item.kind === 'workspace_directory')
      ) {
        missingContext.push({
          code: 'edit_without_target_dir',
          message: '워크스페이스 편집 요청인데 대상 디렉터리(workspace_directory) 컨텍스트가 없습니다.',
        });
      }
      if (input.handoff && !hasInstructionPayload(input.loadedContext)) {
        missingContext.push({
          code: 'handoff_without_payload',
          message: 'handoff가 있지만 전달된 instruction/output 컨텍스트가 비어 있습니다.',
        });
      }

      // ── risky ────────────────────────────────────────────────────────────
      if (input.toolPolicy.providerNativeTools && input.toolPolicy.providerNativeTools !== 'disabled') {
        riskyContext.push({
          code: 'provider_native_tools_enabled',
          message: 'provider native tool이 활성화되어 있습니다. Collab Tool Runtime 뒤에 두는 것을 권장합니다.',
        });
      }
      for (const item of input.loadedContext) {
        if (SENSITIVE_PATTERN.test(item.path ?? '') || SENSITIVE_PATTERN.test(item.label)) {
          riskyContext.push({
            code: 'sensitive_ref',
            message: '민감 정보로 보이는 참조가 컨텍스트에 포함되어 있습니다.',
            refLabel: item.label,
          });
        }
      }

      // ── misplaced ────────────────────────────────────────────────────────
      if (input.agentRole === 'sub_agent') {
        const conversationCount = input.loadedContext.filter(isPreviousReply).length;
        if (conversationCount > SUBAGENT_CONVERSATION_LIMIT) {
          misplacedContext.push({
            code: 'subagent_carries_conversation',
            message: `Subagent에 이전 대화/응답 컨텍스트가 ${conversationCount}개로 과다합니다. 위임 작업에 필요한 최소만 전달하세요.`,
          });
        }
      }

      const status = deriveStatus({
        missing: missingContext,
        risky: riskyContext,
        misplaced: misplacedContext,
        exceededKinds: budget.exceededKinds,
      });

      const recommendations: string[] = [];
      for (const finding of missingContext) recommendations.push(`누락: ${finding.message}`);
      if (budget.exceededKinds.length > 0) {
        recommendations.push(
          `예산 초과(${budget.exceededKinds.join(', ')}): 요약/외부화로 줄이세요.`,
        );
      }
      for (const finding of misplacedContext) recommendations.push(`경계: ${finding.message}`);

      const traceSummary = (() => {
        if (status === 'sufficient') return 'Context 충분: 누락·경계오염·예산 초과 없음';
        const parts: string[] = [];
        if (missingContext.length) parts.push(`누락 ${missingContext.length}`);
        if (budget.exceededKinds.length) parts.push(`예산초과 ${budget.exceededKinds.length}`);
        if (riskyContext.length) parts.push(`위험 ${riskyContext.length}`);
        if (misplacedContext.length) parts.push(`경계오염 ${misplacedContext.length}`);
        return `Context ${status}: ${parts.join(' · ')}`;
      })();

      return {
        status,
        budget: {
          usedByKind: budget.usedByKind as Readonly<Record<string, number>>,
          exceededKinds: budget.exceededKinds,
        },
        missingContext,
        riskyContext,
        misplacedContext,
        recommendations,
        traceSummary,
      };
    },
  };
}
