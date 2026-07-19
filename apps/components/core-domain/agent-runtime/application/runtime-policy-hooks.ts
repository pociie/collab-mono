import type {
  HandoffPackageStartPermission,
  HandoffPackageSnapshot,
} from '../domain/handoff/index.js';
import {
  HandoffPackageStartReadiness,
} from '../domain/handoff/index.js';
import {
  ToolGuardDecisionPosture,
} from '../domain/tooling/index.js';
import {
  PolicyHookCatalog,
  PolicyHookDispatch,
  PolicyHookDispatchEvent,
  type PolicyHookDecisionKind,
  type PolicyHookDecisionSnapshot,
  type PolicyHookDispatchSummarySnapshot,
  type PolicyHookEvent,
} from '../domain/decision-gate/index.js';
import type {
  AgentToolPlanItem,
  AgentToolResult,
} from './tool-runtime/index.js';
import {
  blockedToolResult,
  validateToolInput,
  validateToolResult,
} from './tool-runtime/index.js';
import {
  type RuntimeClock,
  SystemRuntimeClock,
} from './runtime-clock.js';

export type RuntimePolicyHookEvent = PolicyHookEvent;

export type RuntimePolicyHookDecision = PolicyHookDecisionKind;

export type RuntimePolicyHookResult = PolicyHookDecisionSnapshot;

export type RuntimePolicyHookDispatchSummary = PolicyHookDispatchSummarySnapshot;

export type BuiltinRuntimePolicyHook = {
  readonly id: string;
  readonly name: string;
  readonly event: RuntimePolicyHookEvent;
  readonly execution: 'pure_validator';
  readonly description: string;
  readonly capabilities: readonly string[];
  readonly defaultDecision: RuntimePolicyHookDecision;
};

export type ToolUseGuardResult = {
  readonly hookResults: readonly RuntimePolicyHookResult[];
  readonly summary: RuntimePolicyHookDispatchSummary;
  readonly allowed: boolean;
  readonly blockedResult?: AgentToolResult;
};

export type ToolResultGuardResult = {
  readonly hookResults: readonly RuntimePolicyHookResult[];
  readonly summary: RuntimePolicyHookDispatchSummary;
  readonly result: AgentToolResult;
};

export type RuntimePolicyHookDispatchInput =
  | {
      readonly event: 'before_subagent_start';
      readonly requiresHandoff: boolean;
      readonly handoffPackage?: HandoffPackageSnapshot;
    }
  | {
      readonly event: 'before_tool_use';
      readonly toolPlanItem: AgentToolPlanItem;
    }
  | {
      readonly event: 'after_tool_result';
      readonly toolResult: AgentToolResult;
    };

export type RuntimePolicyHookDispatch = {
  readonly event: RuntimePolicyHookEvent;
  readonly hookResults: readonly RuntimePolicyHookResult[];
  readonly summary: RuntimePolicyHookDispatchSummary;
  readonly allowed?: boolean;
  readonly blockedResult?: AgentToolResult;
  readonly result?: AgentToolResult;
};

export const BUILTIN_RUNTIME_POLICY_HOOKS: readonly BuiltinRuntimePolicyHook[] = [
  {
    id: 'builtin.validate-handoff-package',
    name: 'validateHandoffPackage',
    event: 'before_subagent_start',
    execution: 'pure_validator',
    description: '수신 agent 시작 전 handoff package와 초기 context refs가 충분한지 검증합니다.',
    capabilities: ['handoff.validate', 'context.validate'],
    defaultDecision: 'block',
  },
  {
    id: 'builtin.validate-tool-input',
    name: 'validateToolInput',
    event: 'before_tool_use',
    execution: 'pure_validator',
    description: 'tool/MCP 호출 전 URL, path, shell 성격의 입력을 검증합니다.',
    capabilities: ['tool.input.validate', 'url.validate'],
    defaultDecision: 'block',
  },
  {
    id: 'builtin.validate-tool-result',
    name: 'validateToolResult',
    event: 'after_tool_result',
    execution: 'pure_validator',
    description: 'tool 결과가 context로 들어가기 전 prompt injection, secret, size cap을 검증합니다.',
    capabilities: ['tool.result.validate', 'prompt-injection.detect'],
    defaultDecision: 'modify',
  },
  {
    id: 'builtin.validate-workspace-edit-approval',
    name: 'validateWorkspaceEditApproval',
    event: 'before_workspace_edit',
    execution: 'pure_validator',
    description: 'workspace edit 적용 전 승인과 대상 경로를 검증합니다.',
    capabilities: ['workspace.edit.validate', 'approval.validate'],
    defaultDecision: 'block',
  },
  {
    id: 'builtin.validate-output-contract',
    name: 'validateOutputContract',
    event: 'before_response_commit',
    execution: 'pure_validator',
    description: '최종 응답이 route별 output contract를 만족하는지 검증합니다.',
    capabilities: ['output.validate'],
    defaultDecision: 'warn',
  },
];

export function builtinRuntimePolicyHookRefs(event?: RuntimePolicyHookEvent): readonly BuiltinRuntimePolicyHook[] {
  return PolicyHookCatalog.from(BUILTIN_RUNTIME_POLICY_HOOKS).refs({ event });
}

function hookDispatchSummary(
  event: RuntimePolicyHookEvent,
  hookResults: readonly RuntimePolicyHookResult[],
  startedAt: number,
  clock: RuntimeClock,
): RuntimePolicyHookDispatchSummary {
  return PolicyHookDispatch.from({
    event,
    decisions: hookResults,
    durationMs: clock.nowMs() - startedAt,
  }).summary();
}

function permissionBeforeSubagentStart(input: {
  readonly requiresHandoff: boolean;
  readonly handoffPackage?: HandoffPackageSnapshot;
}): HandoffPackageStartPermission {
  return HandoffPackageStartReadiness.from(input).permission();
}

function hookResultFromHandoffPermission(permission: HandoffPackageStartPermission): RuntimePolicyHookResult {
  return {
    hookName: 'validateHandoffPackage',
    event: 'before_subagent_start',
    decision: permission.decision(),
    reason: permission.reason(),
    traceLabels: permission.traceLabels(),
  };
}

export function validateBeforeSubagentStart(input: {
  readonly requiresHandoff: boolean;
  readonly handoffPackage?: HandoffPackageSnapshot;
}): readonly RuntimePolicyHookResult[] {
  const permission = permissionBeforeSubagentStart(input);
  return [hookResultFromHandoffPermission(permission)];
}

export function runBeforeToolUseHooks(item: AgentToolPlanItem): ToolUseGuardResult {
  const dispatched = dispatchRuntimePolicyHooks({ event: 'before_tool_use', toolPlanItem: item });
  return {
    hookResults: dispatched.hookResults,
    summary: dispatched.summary,
    allowed: dispatched.allowed ?? true,
    blockedResult: dispatched.blockedResult,
  };
}

export function runAfterToolResultHooks(result: AgentToolResult): ToolResultGuardResult {
  const dispatched = dispatchRuntimePolicyHooks({ event: 'after_tool_result', toolResult: result });
  return {
    hookResults: dispatched.hookResults,
    summary: dispatched.summary,
    result: dispatched.result ?? result,
  };
}

export function dispatchRuntimePolicyHooks(
  input: RuntimePolicyHookDispatchInput,
  options?: { readonly clock?: RuntimeClock },
): RuntimePolicyHookDispatch {
  const clock = options?.clock ?? new SystemRuntimeClock();
  const startedAt = clock.nowMs();

  return PolicyHookDispatchEvent.from(input.event).selectRuntimeDispatch({
    beforeSubagentStart: () => new BeforeSubagentStartHookDispatcher(startedAt, clock).dispatch(
      input as Extract<RuntimePolicyHookDispatchInput, { readonly event: 'before_subagent_start' }>,
    ),
    beforeToolUse: () => new BeforeToolUseHookDispatcher(startedAt, clock).dispatch(
      input as Extract<RuntimePolicyHookDispatchInput, { readonly event: 'before_tool_use' }>,
    ),
    afterToolResult: () => new AfterToolResultHookDispatcher(startedAt, clock).dispatch(
      input as Extract<RuntimePolicyHookDispatchInput, { readonly event: 'after_tool_result' }>,
    ),
  });
}

class BeforeSubagentStartHookDispatcher {
  constructor(
    private readonly startedAt: number,
    private readonly clock: RuntimeClock,
  ) {}

  dispatch(
    input: Extract<RuntimePolicyHookDispatchInput, { readonly event: 'before_subagent_start' }>,
  ): RuntimePolicyHookDispatch {
    const permission = permissionBeforeSubagentStart({
      requiresHandoff: input.requiresHandoff,
      handoffPackage: input.handoffPackage,
    });
    const hookResults = [hookResultFromHandoffPermission(permission)];
    return {
      event: input.event,
      hookResults,
      summary: hookDispatchSummary(input.event, hookResults, this.startedAt, this.clock),
      allowed: permission.allowed(),
    };
  }
}

class BeforeToolUseHookDispatcher {
  constructor(
    private readonly startedAt: number,
    private readonly clock: RuntimeClock,
  ) {}

  dispatch(
    input: Extract<RuntimePolicyHookDispatchInput, { readonly event: 'before_tool_use' }>,
  ): RuntimePolicyHookDispatch {
    const guard = validateToolInput(input.toolPlanItem);
    const guardPosture = ToolGuardDecisionPosture.from(guard);
    const hookResults = [hookResultFromToolGuard(guard)];
    return {
      event: input.event,
      hookResults,
      summary: hookDispatchSummary(input.event, hookResults, this.startedAt, this.clock),
      allowed: guardPosture.allowsToolUse(),
      blockedResult: blockedToolUseResult(input.toolPlanItem, guard, guardPosture),
    };
  }
}

function hookResultFromToolGuard(guard: ReturnType<typeof validateToolInput>): RuntimePolicyHookResult {
  return {
    hookName: 'validateToolInput',
    event: 'before_tool_use',
    decision: guard.decision,
    reason: guard.reason,
    traceLabels: guard.labels,
  };
}

function blockedToolUseResult(
  item: AgentToolPlanItem,
  guard: ReturnType<typeof validateToolInput>,
  guardPosture: ToolGuardDecisionPosture,
): AgentToolResult | undefined {
  return guardPosture.selectToolUse({
    blocked: () => blockedToolResult(item, guard),
    allowed: () => undefined,
  });
}

class AfterToolResultHookDispatcher {
  constructor(
    private readonly startedAt: number,
    private readonly clock: RuntimeClock,
  ) {}

  dispatch(
    input: Extract<RuntimePolicyHookDispatchInput, { readonly event: 'after_tool_result' }>,
  ): RuntimePolicyHookDispatch {
    const guard = validateToolResult(input.toolResult);
    const hookResults = [hookResultFromToolResultGuard(guard)];
    return {
      event: input.event,
      hookResults,
      summary: hookDispatchSummary(input.event, hookResults, this.startedAt, this.clock),
      result: guard.result,
    };
  }
}

function hookResultFromToolResultGuard(guard: ReturnType<typeof validateToolResult>): RuntimePolicyHookResult {
  return {
    hookName: 'validateToolResult',
    event: 'after_tool_result',
    decision: guard.decision,
    reason: guard.reason,
    traceLabels: guard.labels,
  };
}
