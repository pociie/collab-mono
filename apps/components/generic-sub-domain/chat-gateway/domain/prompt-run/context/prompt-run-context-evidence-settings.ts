import type {
  PromptRunContextEvidenceCandidateKind,
  PromptRunContextEvidenceInspectionSource,
  PromptRunContextEvidenceInspectionTrace,
  PromptRunContextEvidenceSettings,
} from './prompt-run-context-evidence-inspection-types.js';

export const fallbackEvidenceSources: PromptRunContextEvidenceSettings = {
  plan: [
    { kind: 'workspace_directory', label: 'Planning documents', path: 'resources/plan' },
    { kind: 'routing_knowledge', label: 'Plan routing knowledge', sourceRef: 'collab-plan-corpus' },
  ],
  front: [
    { kind: 'workspace_directory', label: 'Frontend workspace', path: 'apps/web' },
    {
      kind: 'metric_report',
      label: 'Metrix observer report',
      path: 'apps/web/metrix-observer/public/metrics/refactor-coupling-report.json',
    },
  ],
  test: [
    { kind: 'workspace_directory', label: 'E2E tests', path: 'e2e' },
    { kind: 'workspace_file', label: 'Workspace scripts', path: 'package.json' },
  ],
  runtime_trace: [
    {
      kind: 'runtime_inspection',
      label: 'Runtime inspection projection',
      sourceRef: 'inspect_runtime',
    },
    {
      kind: 'trace_event',
      label: 'Run trace events',
      sourceRef: 'run_status_snapshot.tracesByRunId',
    },
  ],
  domain_guideline: [
    {
      kind: 'workspace_file',
      label: 'TypeScript DDD skill',
      path: 'artifacts/agents/engineering/skill/source-driven-development/references/typescript-interface-usecase-design.md',
    },
  ],
  workspace_directory: [
    { kind: 'workspace_directory', label: 'Workspace directory context', sourceRef: '@folder' },
  ],
  workspace_file: [{ kind: 'workspace_file', label: 'Workspace file context', sourceRef: '@file' }],
  mission_doc: [
    { kind: 'workspace_setting', label: 'Mission document source', sourceRef: '@mission_doc' },
  ],
  handoff: [
    { kind: 'runtime_manifest', label: 'Runtime handoff manifest', sourceRef: 'runtime_manifest' },
    { kind: 'trace_event', label: 'Handoff trace events', sourceRef: 'handoff trace' },
  ],
  tool_result: [
    { kind: 'trace_event', label: 'Tool result trace', sourceRef: 'tool_result trace' },
  ],
};

export function isPromptRunContextEvidenceCandidateKind(
  value: unknown,
): value is PromptRunContextEvidenceCandidateKind {
  return (
    value === 'workspace_setting' ||
    value === 'workspace_file' ||
    value === 'workspace_directory' ||
    value === 'attached_file' ||
    value === 'runtime_inspection' ||
    value === 'runtime_manifest' ||
    value === 'trace_event' ||
    value === 'quality_profile' ||
    value === 'metric_report' ||
    value === 'routing_knowledge' ||
    value === 'coordination_response'
  );
}

function traceDetail(
  trace: PromptRunContextEvidenceInspectionTrace,
): Record<string, unknown> | undefined {
  return trace.detail && typeof trace.detail === 'object'
    ? (trace.detail as Record<string, unknown>)
    : undefined;
}

export function contextEvidenceSettingsFromTrace(
  trace: PromptRunContextEvidenceInspectionTrace,
): PromptRunContextEvidenceSettings | undefined {
  const raw = traceDetail(trace)?.contextEvidenceSettings;
  if (!raw || typeof raw !== 'object') return undefined;
  const settings: Record<string, readonly PromptRunContextEvidenceInspectionSource[]> = {};
  for (const [kind, sources] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(sources)) continue;
    const validSources = sources.flatMap((source): PromptRunContextEvidenceInspectionSource[] => {
      if (!source || typeof source !== 'object') return [];
      const item = source as Record<string, unknown>;
      if (!isPromptRunContextEvidenceCandidateKind(item.kind) || typeof item.label !== 'string')
        return [];
      return [
        {
          kind: item.kind,
          label: item.label,
          path: typeof item.path === 'string' ? item.path : undefined,
          sourceRef: typeof item.sourceRef === 'string' ? item.sourceRef : undefined,
          collection: typeof item.collection === 'string' ? item.collection : undefined,
          confidence: typeof item.confidence === 'number' ? item.confidence : undefined,
          policyStatus:
            item.policyStatus === 'needs_approval' ||
            item.policyStatus === 'blocked' ||
            item.policyStatus === 'allowed'
              ? item.policyStatus
              : undefined,
          budgetStatus:
            item.budgetStatus === 'compact_required' ||
            item.budgetStatus === 'over_budget' ||
            item.budgetStatus === 'within_budget'
              ? item.budgetStatus
              : undefined,
        },
      ];
    });
    if (validSources.length) settings[kind] = validSources;
  }
  return Object.keys(settings).length ? settings : undefined;
}

export function contextEvidenceSettingsFromTraces(
  traces: readonly PromptRunContextEvidenceInspectionTrace[],
): PromptRunContextEvidenceSettings {
  return (
    [...traces]
      .reverse()
      .map(contextEvidenceSettingsFromTrace)
      .find((settings): settings is PromptRunContextEvidenceSettings => Boolean(settings)) ??
    fallbackEvidenceSources
  );
}
