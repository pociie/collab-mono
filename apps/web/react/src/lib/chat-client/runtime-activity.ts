import type {
  ChatTraceEventDto,
  OrchestratorRunDto,
  RunTraceEventDto,
  SubAgentRunDto,
} from './chat-session-contract';

export type RuntimeSectionKind = 'orchestrator' | 'sub_agent';

export type RuntimeActivitySection = {
  id: string;
  label: string;
  kind: RuntimeSectionKind;
  status: string;
  reasoning?: string;
  events: ChatTraceEventDto[];
  active: boolean;
};

export const RUN_TRACE_LABEL: Record<string, string> = {
  instruction_created: '지시 생성',
  routing_decision: '라우팅 결정',
  context_resolved: '컨텍스트 연결',
  model_started: '모델 실행',
  reasoning_delta: '추론',
  tool_call: '도구 호출',
  tool_result: '도구 결과',
  web_fetch: '웹 요청',
  file_plan: '편집 계획',
  file_edit: '파일 수정',
  verification: '검증',
  handoff: '핸드오프',
  continuation_loaded: '이어받기 상태',
  handoff_package_created: '핸드오프 패키지',
  handoff_context_filtered: '핸드오프 컨텍스트 필터',
  handoff_revision_recorded: '핸드오프 리비전',
  handoff_reload_loaded: '핸드오프 리로드 적용',
  handoff_reload_deferred: '핸드오프 리로드 보류',
  handoff_reload_requested: '핸드오프 리로드 요청',
  guardrail: '가드레일',
  context_assembly: '컨텍스트 조립',
  runtime_tools_projected: '런타임 도구 투영',
  context_inspection: '컨텍스트 점검',
  context_compaction: '컨텍스트 축약',
  context_sufficiency: '컨텍스트 충분성',
  confidence: '실행 신뢰도',
  dynamic_workflow_plan: '동적 워크플로 계획',
  consensus: 'Agent 합의',
  output_created: '산출물 생성',
  error: '오류',
};

type GitDiffFile = Array<{
  path: string;
  additions?: number;
  deletions?: number;
  binary?: boolean;
  status?: string;
  patch?: string;
}>;

type DetailRecord = Record<string, unknown>;

function isRecord(value: unknown): value is DetailRecord {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function stringField(detail: unknown, keys: readonly string[]): string | undefined {
  if (!isRecord(detail)) return undefined;
  for (const key of keys) {
    const value = detail[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return undefined;
}

function stringArrayField(detail: unknown, keys: readonly string[]): string[] | undefined {
  if (!isRecord(detail)) return undefined;
  for (const key of keys) {
    const value = detail[key];
    if (Array.isArray(value)) {
      const strings = value.filter((item): item is string => typeof item === 'string');
      if (strings.length > 0) return strings;
    }
  }
  return undefined;
}

function pathArrayField(detail: unknown, keys: readonly string[]): string[] | undefined {
  const direct = stringArrayField(detail, keys);
  if (direct) return direct;
  if (!isRecord(detail)) return undefined;
  for (const key of keys) {
    const value = detail[key];
    if (!Array.isArray(value)) continue;
    const paths = value
      .map(item => {
        if (typeof item === 'string') return item;
        if (isRecord(item)) {
          const path = item.path ?? item.name ?? item.label ?? item.id;
          return typeof path === 'string' ? path : undefined;
        }
        return undefined;
      })
      .filter((path): path is string => Boolean(path));
    if (paths.length > 0) return paths;
  }
  return undefined;
}

function traceStatus(trace: RunTraceEventDto): 'running' | 'success' | 'failed' {
  if (trace.status === 'failed') return 'failed';
  if (trace.status === 'running') return 'running';
  return 'success';
}

function workspaceFileAction(value: string | undefined): 'create' | 'update' | 'skip' {
  if (value === 'create' || value === 'update' || value === 'skip') return value;
  return 'update';
}

export function runTraceLabel(event: RunTraceEventDto): string {
  const label = RUN_TRACE_LABEL[event.type] ?? event.type;
  const status = event.status ? ` · ${event.status}` : '';
  return `${label}${status} · ${event.summary}`;
}

export function runTraceToChatEvent(trace: RunTraceEventDto): ChatTraceEventDto {
  if (trace.type === 'verification' && Array.isArray(trace.detail)) {
    return {
      type: 'git_diff',
      status: trace.status === 'failed' ? 'failed' : 'success',
      summary: trace.summary,
      files: trace.detail as GitDiffFile,
    };
  }

  if (trace.type === 'tool_call' || trace.type === 'tool_result') {
    return {
      type: 'tool',
      toolName:
        stringField(trace.detail, ['toolName', 'name', 'tool']) ??
        RUN_TRACE_LABEL[trace.type] ??
        trace.type,
      status: traceStatus(trace),
      summary: stringField(trace.detail, ['summary', 'result', 'reason']) ?? trace.summary,
      detail: trace.detail,
    };
  }

  if (trace.type === 'web_fetch') {
    return {
      type: 'web',
      action: stringField(trace.detail, ['action']) === 'rendered' ? 'rendered' : 'fetched',
      url: stringField(trace.detail, ['url', 'target']) ?? trace.summary,
      status: trace.status ?? 'success',
      summary: trace.summary,
      detail: trace.detail,
    };
  }

  if (trace.type === 'file_plan') {
    const files = pathArrayField(trace.detail, ['files', 'paths']);
    return {
      type: 'workspace_edit_plan',
      summary: trace.summary,
      fileCount: files?.length ?? 0,
      paths: files,
      detail: trace.detail,
    };
  }

  if (trace.type === 'file_edit') {
    return {
      type: 'workspace_file_edit',
      action: workspaceFileAction(stringField(trace.detail, ['action'])),
      path: stringField(trace.detail, ['path', 'filePath']) ?? trace.summary,
      status: traceStatus(trace),
      summary: trace.summary,
      patch: stringField(trace.detail, ['patch', 'diff']),
      detail: trace.detail,
    };
  }

  if (trace.type === 'verification') {
    return {
      type: 'verification',
      command: stringField(trace.detail, ['command', 'cmd']) ?? 'verification',
      status: traceStatus(trace),
      summary: stringField(trace.detail, ['summary', 'stdout', 'stderr']) ?? trace.summary,
      detail: trace.detail,
    };
  }

  if (trace.type === 'context_resolved') {
    const paths = pathArrayField(trace.detail, ['paths', 'refs', 'contextRefs']);
    if (paths) {
      return {
        type: 'file',
        action: 'explored',
        count: paths.length,
        paths,
        summary: trace.summary,
        detail: trace.detail,
      };
    }
  }

  return {
    type: 'step',
    label: RUN_TRACE_LABEL[trace.type] ?? trace.type,
    content: trace.summary,
    detail: trace.detail,
  };
}

export function isRuntimeActiveStatus(status: string): boolean {
  return status === 'queued' || status === 'running' || status === 'waiting_approval';
}

export function runtimeSectionsForRequest(input: {
  orchestratorRuns: Record<string, OrchestratorRunDto>;
  subAgentRuns: Record<string, SubAgentRunDto>;
  runTraceEvents: Record<string, RunTraceEventDto[]>;
}): Record<string, RuntimeActivitySection[]> {
  const result: Record<string, RuntimeActivitySection[]> = {};
  const sortedOrchestrators = Object.values(input.orchestratorRuns).sort(
    (a, b) => a.createdAt - b.createdAt,
  );

  for (const orchestrator of sortedOrchestrators) {
    const sections = result[orchestrator.requestRefId] ?? [];
    sections.push({
      id: orchestrator.id,
      label: '요청 분석',
      kind: 'orchestrator',
      status: orchestrator.status,
      reasoning: orchestrator.reasoningStream,
      events: (input.runTraceEvents[orchestrator.id] ?? [])
        .filter(trace => trace.type !== 'reasoning_delta')
        .map(runTraceToChatEvent),
      active: isRuntimeActiveStatus(orchestrator.status),
    });

    for (const subId of orchestrator.subAgentRunIds) {
      const sub = input.subAgentRuns[subId];
      if (!sub) continue;
      sections.push({
        id: sub.id,
        label: sub.label,
        kind: 'sub_agent',
        status: sub.status,
        reasoning: sub.reasoningStream,
        events: (input.runTraceEvents[sub.id] ?? [])
          .filter(trace => trace.type !== 'reasoning_delta')
          .map(runTraceToChatEvent),
        active: isRuntimeActiveStatus(sub.status),
      });
    }

    result[orchestrator.requestRefId] = sections;
  }

  return result;
}
