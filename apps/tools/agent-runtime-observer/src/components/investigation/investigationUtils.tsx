import type {
  ModulePriorityView,
  ObserverViewModel,
  RunTraceEvent,
  Tone,
} from '../../observerModel';

export type RecommendationItem = {
  label: string;
  title: string;
  rationale: string;
  tone: Tone;
  impact: string;
  effort: string;
  evidenceRefs: string[];
};

export function InlineStatus({ value, tone }: { value: string; tone: Tone }) {
  return <span className={`inline-status tone-${tone}`}>{value}</span>;
}

export function EmptyState({
  title,
  description,
  compact = false,
}: {
  title: string;
  description: string;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'empty-state compact' : 'empty-state'}>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

export function moduleIssues(
  module: ModulePriorityView,
  viewModel: ObserverViewModel,
): Array<{ label: string; detail: string; tone: Tone }> {
  const issues: Array<{ label: string; detail: string; tone: Tone }> = [];
  if (module.hasCycle)
    issues.push({
      label: '순환 의존',
      detail: 'cycle을 먼저 제거해야 영향 범위를 통제할 수 있습니다.',
      tone: 'danger',
    });
  if ((module.testRatio ?? 0) < 0.3)
    issues.push({
      label: '낮은 테스트 비율',
      detail: '리팩토링 전 characterization test 보강이 필요합니다.',
      tone: 'danger',
    });
  if (module.architectureDebtSignal > 30)
    issues.push({
      label: '아키텍처 부채',
      detail: 'compatibility wrapper, deprecated alias, adapter 비중을 확인하세요.',
      tone: 'warn',
    });
  if (viewModel.confidence.decision !== 'unknown' && viewModel.confidence.confidenceGap < 0) {
    issues.push({
      label: '실행 신뢰도',
      detail: `${formatPercent(viewModel.confidence.score)} confidence가 threshold보다 낮습니다.`,
      tone: viewModel.confidence.tone,
    });
  }
  if (module.recommendedAction)
    issues.push({ label: '추천 작업', detail: module.recommendedAction, tone: module.tone });
  return issues.length > 0
    ? issues
    : [
        {
          label: '주요 이슈 없음',
          detail: '현재 선택된 모듈은 관찰 유지 후보입니다.',
          tone: 'good',
        },
      ];
}

export function relatedEvents(
  events: RunTraceEvent[],
  selectedModule?: ModulePriorityView,
): RunTraceEvent[] {
  if (!selectedModule) return events;
  const tokens = [selectedModule.id, selectedModule.name, selectedModule.path]
    .filter(Boolean)
    .map(value => String(value).toLowerCase());
  const matched = events.filter(event => {
    const haystack =
      `${event.type} ${event.summary} ${event.runId} ${JSON.stringify(event.detail ?? '')}`.toLowerCase();
    return tokens.some(token => haystack.includes(token));
  });
  const runStateEvents = events.filter(event =>
    ['run_started', 'run_updated', 'run_status'].includes(event.type),
  );
  const merged = [...matched, ...runStateEvents]
    .filter((event, index, list) => list.findIndex(item => item.id === event.id) === index)
    .sort((a, b) => b.ts - a.ts);
  return merged.length > 0 ? merged : events;
}

export function timelineEventPresentation(event: RunTraceEvent) {
  const sourceLabel = evidenceSourceLabel(event);
  const titleBySource: Record<string, string> = {
    'Runtime Risk': '신뢰도 기준 미달',
    Coordination: '열린 조율 요청',
    'Static Analysis': '순환 감지',
    'Test Coverage': '낮은 테스트 비율',
    'Code Metrics': '높은 복잡도',
    Inspection: '점검 근거',
    'Runtime Trace': '런타임 관찰',
  };
  return {
    sourceLabel,
    title: titleBySource[sourceLabel] ?? readableEventType(event.type),
    summary: event.summary,
    timeLabel: new Date(event.ts).toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
  };
}

export function refactorRecommendations(
  viewModel: ObserverViewModel,
  selectedModule?: ModulePriorityView,
): RecommendationItem[] {
  const coordinationItems = viewModel.routing.coordinations.slice(0, 2).map(coordination => ({
    label: '조율',
    title: coordination.title,
    rationale: `${coordination.summary} 추천 작업: ${coordination.recommendedAction}.`,
    tone: coordination.tone,
    impact: coordination.tone === 'danger' ? '높음' : '중간',
    effort: coordination.blockerScore > 1 ? '큼' : '중간',
    evidenceRefs: ['coordination', coordination.kind],
  }));
  const workflowItems = viewModel.workflow.proposals.slice(0, 2).map(proposal => ({
    label: '워크플로 작업',
    title: proposal.title,
    rationale: proposal.rationale,
    tone: proposal.tone,
    impact: proposal.tone === 'danger' ? '높음' : '중간',
    effort: '중간',
    evidenceRefs: ['workflow', proposal.id],
  }));
  const selectedItems = selectedModule
    ? [
        {
          label: '선택 모듈',
          title: selectedModule.recommendedAction,
          rationale: `${selectedModule.name} has priority ${Math.round(selectedModule.priorityScore)} with ${formatPercent(selectedModule.testRatio ?? 0)} test ratio.`,
          tone: selectedModule.tone,
          impact:
            selectedModule.priorityScore >= 80
              ? '높음'
              : selectedModule.priorityScore >= 45
                ? '중간'
                : '낮음',
          effort: selectedModule.hasCycle
            ? '큼'
            : selectedModule.architectureDebtSignal > 30
              ? '중간'
              : '작음',
          evidenceRefs: [
            selectedModule.name,
            fileNameFromPath(selectedModule.path) ?? selectedModule.id,
          ],
        },
      ]
    : [];
  const confidenceItems = viewModel.confidence.requiredApprovals.slice(0, 1).map(item => ({
    label: '승인 게이트',
    title: item,
    rationale: '필수 승인이 실행 신뢰도 회복을 막고 있습니다.',
    tone: 'warn' as Tone,
    impact: '높음',
    effort: '작음',
    evidenceRefs: ['confidence', 'approval'],
  }));
  const items = [...selectedItems, ...coordinationItems, ...workflowItems, ...confidenceItems];
  return items.length > 0
    ? items
    : [
        {
          label: '다음 단계',
          title: '런타임 및 정적 품질 근거 가져오기',
          rationale:
            '작업 우선순위를 정하려면 trace, confidence, context, module quality 데이터가 필요합니다.',
          tone: 'neutral',
          impact: '중간',
          effort: '작음',
          evidenceRefs: ['runtime-json', 'static-report'],
        },
      ];
}

export function moduleRiskLabel(module: ModulePriorityView) {
  if (module.architectureDebtSignal >= 45 || module.hasCycle || (module.testRatio ?? 0) < 0.25)
    return '심각';
  if (module.architectureDebtSignal >= 30 || (module.hotspot ?? 0) >= 5) return '높음';
  if (module.architectureDebtSignal >= 15 || (module.testRatio ?? 0) < 0.5) return '중간';
  return '낮음';
}

export function modulePathTitle(module: ModulePriorityView) {
  return displayModulePath(module.path) ?? module.name;
}

export function moduleSecondaryLabel(module: ModulePriorityView) {
  return `${compactModuleArea(module.path)} · ${moduleRoleStatus(module)}`;
}

export function toneFromTraceStatus(status: RunTraceEvent['status'], type: string): Tone {
  if (status === 'failed' || type.includes('error') || type.includes('guardrail')) return 'danger';
  if (status === 'running' || type.includes('coordination') || type.includes('context'))
    return 'warn';
  if (type.includes('confidence') || type.includes('routing')) return 'info';
  return 'neutral';
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function formatNumber(value: number | undefined, digits: number): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '-';
}

function evidenceSourceLabel(event: RunTraceEvent) {
  const haystack =
    `${event.type} ${event.summary} ${JSON.stringify(event.detail ?? '')}`.toLowerCase();
  if (haystack.includes('coordination') || haystack.includes('routing')) return 'Coordination';
  if (
    haystack.includes('test') ||
    haystack.includes('coverage') ||
    haystack.includes('characterization')
  )
    return 'Test Coverage';
  if (
    haystack.includes('metric') ||
    haystack.includes('complexity') ||
    haystack.includes('fan-in') ||
    haystack.includes('fanout')
  )
    return 'Code Metrics';
  if (['verification', 'tool_result', 'tool_call'].includes(event.type)) return 'Runtime Risk';
  if (['context_resolved', 'web_fetch'].includes(event.type)) return 'Inspection';
  if (event.type.includes('static') || haystack.includes('module')) return 'Static Analysis';
  return 'Runtime Trace';
}

function displayModulePath(path?: string) {
  if (!path) return undefined;
  const marker = '/collab-mono/';
  const index = path.indexOf(marker);
  if (index >= 0) return path.slice(index + marker.length);
  const parts = path.split('/').filter(Boolean);
  if (path.startsWith('/')) return parts.slice(-Math.min(4, parts.length)).join('/');
  return parts.length > 4 ? parts.slice(0, 4).join('/') : path;
}

function compactModuleArea(path?: string) {
  const displayPath = displayModulePath(path);
  if (!displayPath) return 'workspace module';
  const parts = displayPath.split('/').filter(Boolean);
  if (parts[0] === 'apps' && parts[1] === 'web' && parts[2]) {
    return [parts[2], parts[3]].filter(Boolean).join('/');
  }
  if (parts[0] === 'packages' && parts[1]) {
    return [parts[1], parts[2], parts[3]].filter(Boolean).join('/');
  }
  return parts.length > 2 ? parts.slice(0, 3).join('/') : displayPath;
}

function moduleRoleStatus(module: ModulePriorityView) {
  const status = module.fitnessStatus?.trim();
  if (status) return status.length > 18 ? `${status.slice(0, 18)}...` : status;
  if (module.hasCycle) return 'cycle';
  if ((module.testRatio ?? 0) < 0.3) return 'needs tests';
  if (module.architectureDebtSignal >= 30) return 'high debt';
  return 'stable';
}

function readableEventType(type: string) {
  return type
    .split('_')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function fileNameFromPath(path?: string) {
  if (!path) return undefined;
  const parts = path.split('/').filter(Boolean);
  return parts[parts.length - 1];
}
