import type {
  ApprovalRequest,
  CoordinationRequest,
  ObserverData,
  RuntimeManifestSnapshot,
  RunTraceEvent,
  StaticModuleQuality,
} from '../observerModel';

import type { MonitoringMode } from '../components/OptionEBoard';

type WorkspaceReportKind = 'refactor-coupling' | 'context-evidence';

type LoadedReport = {
  kind: WorkspaceReportKind;
  label: string;
  path?: string;
  generatedAt?: string;
  value: unknown;
};

export async function loadWorkspaceObserverData(
  workspacePath: string,
  mode: MonitoringMode,
): Promise<ObserverData> {
  const requestedReports: WorkspaceReportKind[] = [
    ...(mode === 'combined' || mode === 'refactor' ? ['refactor-coupling' as const] : []),
    ...(mode === 'combined' || mode === 'harness' ? ['context-evidence' as const] : []),
  ];
  const loaded: LoadedReport[] = [];
  const errors: string[] = [];

  for (const reportKind of requestedReports) {
    const result = await fetchWorkspaceReport(workspacePath, reportKind);
    if (result.ok) {
      loaded.push(result.report);
    } else {
      errors.push(result.message);
    }
  }

  if (loaded.length === 0) {
    return {
      sourceLabel: 'No workspace reports found',
      sourceMode: 'empty',
      updatedAt: Date.now(),
      traces: [],
      manifests: [],
      coordinations: [],
      approvals: [],
      renderableComponents: [],
      staticModules: [],
      qualityProfiles: [],
      importErrors: errors,
      sourceReports: [],
    };
  }

  const staticReport = loaded.find(report => report.kind === 'refactor-coupling');
  const contextReport = loaded.find(report => report.kind === 'context-evidence');
  const contextProjection = contextReport
    ? adaptContextEvidenceReport(contextReport.value)
    : emptyContextProjection();
  const staticModules = staticReport ? adaptRefactorCouplingReport(staticReport.value) : [];
  const sourceMode: ObserverData['sourceMode'] =
    staticReport && contextReport ? 'combined' : staticReport ? 'static-report' : 'context-report';

  return {
    sourceLabel: `Local ${mode} workspace reports`,
    sourceMode,
    updatedAt: latestReportTime(loaded) ?? Date.now(),
    traces: contextProjection.traces,
    manifests: contextProjection.manifests,
    coordinations: contextProjection.coordinations,
    approvals: contextProjection.approvals,
    renderableComponents: [],
    staticModules,
    qualityProfiles: contextProjection.qualityProfiles,
    importErrors: errors,
    sourceReports: loaded.map(report => ({
      kind: report.kind,
      label: report.label,
      path: report.path,
      generatedAt: report.generatedAt,
    })),
  };
}

function emptyContextProjection(): {
  traces: RunTraceEvent[];
  manifests: RuntimeManifestSnapshot[];
  coordinations: CoordinationRequest[];
  approvals: ApprovalRequest[];
  qualityProfiles: Record<string, unknown>[];
} {
  return { traces: [], manifests: [], coordinations: [], approvals: [], qualityProfiles: [] };
}

async function fetchWorkspaceReport(
  workspacePath: string,
  reportKind: WorkspaceReportKind,
): Promise<{ ok: true; report: LoadedReport } | { ok: false; message: string }> {
  const params = new URLSearchParams({ workspacePath, report: reportKind });
  const response = await fetch(`/observer-workspace-report?${params.toString()}`, {
    cache: 'no-store',
  });
  if (response.status === 404) {
    return { ok: false, message: `${reportKind} report was not found for the selected workspace.` };
  }
  if (!response.ok) {
    return { ok: false, message: `${reportKind} report could not be loaded (${response.status}).` };
  }
  const payload = (await response.json()) as {
    missing?: boolean;
    error?: string;
    report?: LoadedReport;
    value?: unknown;
    path?: string;
    generatedAt?: string;
  };
  if (payload.missing) {
    return { ok: false, message: `${reportKind} report was not found for the selected workspace.` };
  }
  return {
    ok: true,
    report: {
      kind: reportKind,
      label:
        reportKind === 'refactor-coupling' ? 'Refactor coupling report' : 'Context evidence report',
      path: payload.path,
      generatedAt: payload.generatedAt,
      value: payload.value ?? payload.report ?? payload,
    },
  };
}

export function adaptRefactorCouplingReport(value: unknown): StaticModuleQuality[] {
  const report = recordValue(value);
  const modules = arrayValue(report?.modules).filter(isRecord);
  return modules.map((module, index) => {
    const fileCount = numberValue(module.fileCount);
    const testFileCount = numberValue(module.testFileCount);
    const circularDependencyCount = numberValue(module.circularDependencyCount) ?? 0;
    return {
      id: stringValue(module.id) ?? stringValue(module.root) ?? `report-module-${index + 1}`,
      name:
        stringValue(module.packageName) ??
        stringValue(module.name) ??
        stringValue(module.id) ??
        `Report module ${index + 1}`,
      path: stringValue(module.root),
      moduleScore: numberValue(module.score),
      fanIn: numberValue(module.fanIn),
      fanOut: numberValue(module.fanOut),
      instability: numberValue(module.instability),
      hasCycle: circularDependencyCount > 0,
      hotspot: numberValue(module.hotspotCount),
      testFileCount,
      testRatio:
        fileCount && testFileCount !== undefined
          ? clamp(testFileCount / fileCount, 0, 1)
          : undefined,
      fitnessStatus: stringValue(module.fitnessStatus),
      generatedIgnoredCount: numberValue(module.generatedSourceFileCount),
      compatibilityWrapperCount: numberValue(module.compatibilityWrapperCount),
      deprecatedAliasCount: numberValue(module.deprecatedAliasCount),
      domainFileCount: numberValue(module.domainFileCount),
      applicationFileCount: numberValue(module.applicationFileCount),
      adapterFileCount: numberValue(module.adapterFileCount),
    };
  });
}

export function adaptContextEvidenceReport(value: unknown): {
  traces: RunTraceEvent[];
  manifests: RuntimeManifestSnapshot[];
  coordinations: CoordinationRequest[];
  approvals: ApprovalRequest[];
  qualityProfiles: Record<string, unknown>[];
} {
  const report = recordValue(value);
  const generatedAt = timestampValue(report?.generatedAt);
  const summary = recordValue(report?.summary);
  const routeContract = recordValue(report?.routeContract);
  const modelSelection = recordValue(routeContract?.modelSelection);
  const toolPolicy = recordValue(routeContract?.toolPolicy);
  const approvalPolicy = recordValue(routeContract?.approvalPolicy);
  const routeTraceConfidence = numberValue(recordValue(routeContract?.trace)?.confidence);
  const missingKinds = stringArray(recordValue(routeContract?.contextPlan)?.missingKinds);
  const actions = arrayValue(report?.actions).filter(isRecord);
  const runtimeQuality = recordValue(report?.runtimeQuality);
  const runId = 'context-evidence-report';
  const traces: RunTraceEvent[] = [];

  if (routeContract) {
    traces.push({
      id: 'context-report-routing',
      runId,
      ts: generatedAt,
      type: 'routing_decision',
      status: 'success',
      summary: `Route ${stringValue(routeContract.routeKind) ?? 'unknown'} / ${stringValue(routeContract.topology) ?? 'unknown'} selected ${selectedAgentIds(routeContract).length} agents.`,
      detail: {
        contract: routeContract,
        policyAdjustmentCount: 0,
        outcome: missingKinds.length > 0 ? 'context_requested' : 'ready',
        evidenceRefs: ['context-evidence-report'],
      },
    });
  }

  traces.push({
    id: 'context-report-inspection',
    runId,
    ts: generatedAt - 1,
    type: 'context_inspection',
    status: missingKinds.length > 0 ? 'failed' : 'success',
    summary:
      missingKinds.length > 0
        ? `${missingKinds.length} required context kinds are missing from the context evidence report.`
        : 'Context evidence report did not flag missing required context kinds.',
    detail: {
      status: missingKinds.length > 0 ? 'insufficient' : 'sufficient',
      missingContext: missingKinds.map(kind => ({
        code: `missing-${kind}`,
        message: `${kind} context is required but not materialized.`,
        refLabel: 'context evidence report',
      })),
      riskyContext: [],
      misplacedContext: [],
      budget: { usedByKind: {}, exceededKinds: [] },
      recommendations: actions
        .map(action => stringValue(action.action))
        .filter((item): item is string => Boolean(item)),
      evidenceRefs: ['context-evidence-report'],
    },
  });

  traces.push({
    id: 'context-report-sufficiency',
    runId,
    ts: generatedAt - 2,
    type: 'context_sufficiency',
    status: missingKinds.length > 0 ? 'failed' : 'success',
    summary:
      missingKinds.length > 0
        ? 'Context sufficiency is incomplete for the reported route contract.'
        : 'Context sufficiency is complete for the reported route contract.',
    detail: {
      status: missingKinds.length > 0 ? 'insufficient' : 'sufficient',
      missingContextCandidates: missingKinds,
      reviewed: true,
      rationale: stringValue(recordValue(routeContract?.trace)?.reasoning),
      evidenceRefs: ['context-evidence-report'],
    },
  });

  if (routeTraceConfidence !== undefined) {
    traces.push({
      id: 'context-report-routing-confidence',
      runId,
      ts: generatedAt - 3,
      type: 'confidence',
      status: routeTraceConfidence >= 0.75 ? 'success' : 'failed',
      summary: `Routing confidence ${Math.round(routeTraceConfidence * 100)}% from context evidence report.`,
      detail: {
        score: routeTraceConfidence,
        threshold: 0.75,
        decision: missingKinds.length > 0 ? 'request_context' : 'continue',
        missingContext: missingKinds,
        risks: missingKinds.length > 0 ? ['missing route context'] : [],
        recommendedAgents: routeContract ? selectedAgentIds(routeContract) : [],
        requiredApprovals: [],
        evidenceRefs: ['context-evidence-report'],
      },
    });
  }

  const eventSummary = recordValue(report?.eventSummary);
  if (eventSummary) {
    traces.push(
      ...Object.entries(eventSummary).map(
        ([type, count], index) =>
          ({
            id: `context-report-event-${type}`,
            runId,
            ts: generatedAt - 10 - index,
            type,
            status: 'success',
            summary: `${type} observed ${Number(count) || 0} times in context evidence report.`,
            detail: { count, evidenceRefs: ['context-evidence-report'] },
          }) satisfies RunTraceEvent,
      ),
    );
  }

  return {
    traces,
    manifests: routeContract
      ? [
          contextReportManifest({
            report,
            routeContract,
            modelSelection,
            toolPolicy,
            generatedAt,
          }),
        ]
      : [],
    coordinations: arrayValue(report?.coordinations)
      .filter(isRecord)
      .map((coordination, index) => ({
        id: stringValue(coordination.id) ?? `context-report-coordination-${index + 1}`,
        kind: stringValue(coordination.kind) ?? 'context_request',
        status: stringValue(coordination.status) ?? 'open',
        title:
          stringValue(coordination.title) ?? stringValue(coordination.kind) ?? 'Context request',
        summary:
          stringValue(coordination.unresolvedReason) ??
          stringValue(coordination.lastResponseSummary) ??
          'Context evidence coordination request.',
        recommendedAction: stringValue(coordination.recommendedAction) ?? 'review',
        responses: Array.from(
          { length: numberValue(coordination.responseCount) ?? 0 },
          (_, responseIndex) => ({ id: responseIndex + 1 }),
        ),
        createdAt: generatedAt,
        updatedAt: generatedAt,
      })),
    approvals:
      approvalPolicy && booleanValue(approvalPolicy.required)
        ? [
            {
              id: stringValue(approvalPolicy.id) ?? 'context-report-approval-policy',
              title: 'Route approval policy',
              summary:
                stringValue(approvalPolicy.reason) ??
                `${stringValue(approvalPolicy.approvalKind) ?? 'approval'} is required by the context evidence route contract.`,
              status: 'pending',
              requestedAt: generatedAt,
              detail: {
                approvalPolicy,
                evidenceRefs: ['context-evidence-report', 'routeContract.approvalPolicy'],
              },
            },
          ]
        : [],
    qualityProfiles: [
      ...arrayValue(runtimeQuality?.profiles).filter(isRecord),
      {
        urgentSignals: contextReportSignals(summary, runtimeQuality),
        pendingProposals: contextReportProposals(actions),
      },
    ],
  };
}

function contextReportManifest({
  report,
  routeContract,
  modelSelection,
  toolPolicy,
  generatedAt,
}: {
  report: Record<string, unknown> | undefined;
  routeContract: Record<string, unknown>;
  modelSelection: Record<string, unknown> | undefined;
  toolPolicy: Record<string, unknown> | undefined;
  generatedAt: number;
}): RuntimeManifestSnapshot {
  return {
    id: stringValue(routeContract.id) ?? 'context-report-route-manifest',
    runId: 'context-evidence-report',
    providerId: stringValue(modelSelection?.providerId),
    model: stringValue(modelSelection?.modelId) ?? stringValue(modelSelection?.model),
    toolPolicy: toolPolicy ? brief(toolPolicy) : undefined,
    loadedContext: [
      ...arrayValue(report?.requirements)
        .filter(isRecord)
        .map(item => ({
          kind: stringValue(item.kind) ?? stringValue(item.id),
          label: stringValue(item.id) ?? stringValue(item.kind),
          excerpt: stringValue(item.reason),
        })),
      ...arrayValue(report?.candidates)
        .filter(isRecord)
        .map(item => ({
          kind: stringValue(item.kind) ?? stringValue(item.source),
          label: stringValue(item.label) ?? stringValue(item.id),
          path: stringValue(item.sourceRef),
          excerpt: stringValue(item.reason),
        })),
    ],
    handoff: {
      generatedAt,
      routeContractId: stringValue(routeContract.id),
      routeKind: stringValue(routeContract.routeKind),
      topology: stringValue(routeContract.topology),
      approvalPolicy: recordValue(routeContract.approvalPolicy),
      policy: toolPolicy,
    },
  };
}

function contextReportProposals(actions: Record<string, unknown>[]): Record<string, unknown>[] {
  return actions.map((action, index) => ({
    id: stringValue(action.id) ?? `context-report-action-${index + 1}`,
    targetKind: stringValue(action.source) ?? 'context evidence',
    rationale: [stringValue(action.title), stringValue(action.detail), stringValue(action.action)]
      .filter(Boolean)
      .join(' · '),
    confidence: stringValue(action.priority) === 'now' ? 85 : 65,
    signalIds: [stringValue(action.source), stringValue(action.priority)].filter(Boolean),
  }));
}

function contextReportSignals(
  summary: Record<string, unknown> | undefined,
  runtimeQuality: Record<string, unknown> | undefined,
): Record<string, unknown>[] {
  return [
    {
      metricId: 'workflow.context_requested_count',
      status: (numberValue(summary?.contextRequestedCount) ?? 0) > 0 ? 'warn' : 'success',
      currentValue: numberValue(summary?.contextRequestedCount) ?? 0,
      threshold: '< 1',
      trend: 'snapshot',
    },
    {
      metricId: 'workflow.pending_proposal_count',
      status: (numberValue(runtimeQuality?.pendingProposalCount) ?? 0) > 0 ? 'warn' : 'success',
      currentValue: numberValue(runtimeQuality?.pendingProposalCount) ?? 0,
      threshold: '< 1',
      trend: 'snapshot',
    },
  ];
}

function selectedAgentIds(routeContract: Record<string, unknown>): string[] {
  return arrayValue(routeContract.selectedAgents)
    .filter(isRecord)
    .map(agent => stringValue(agent.agentId) ?? stringValue(agent.id) ?? stringValue(agent.role))
    .filter((item): item is string => Boolean(item));
}

function latestReportTime(reports: LoadedReport[]): number | undefined {
  const times = reports.map(report => timestampValue(report.generatedAt)).filter(time => time > 0);
  return times.length > 0 ? Math.max(...times) : undefined;
}

function timestampValue(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const time = Date.parse(value);
    if (Number.isFinite(time)) return time;
  }
  return Date.now();
}

function stringArray(value: unknown): string[] {
  return arrayValue(value).map(String);
}

function recordValue(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(recordValue(value));
}

function arrayValue(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function booleanValue(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function brief(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    const json = JSON.stringify(value);
    return json.length > 140 ? `${json.slice(0, 137)}...` : json;
  } catch {
    return String(value);
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
