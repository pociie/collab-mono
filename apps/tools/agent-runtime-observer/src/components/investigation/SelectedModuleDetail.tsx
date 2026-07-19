import { useState } from 'react';
import type { ModulePriorityView, ObserverData, ObserverViewModel } from '../../observerModel';
import {
  EmptyState,
  formatPercent,
  InlineStatus,
  moduleIssues,
  modulePathTitle,
  moduleRiskLabel,
  moduleSecondaryLabel,
} from './investigationUtils';

export function SelectedModuleDetail({
  module,
  viewModel,
  sourceMode,
  sourceLabel,
}: {
  module?: ModulePriorityView;
  viewModel: ObserverViewModel;
  sourceMode: ObserverData['sourceMode'];
  sourceLabel: string;
}) {
  const issues = module ? moduleIssues(module, viewModel) : [];
  const [activeTab, setActiveTab] = useState<DetailTabId>('overview');
  const tabs = detailTabs();
  const activePanelId = `selected-module-detail-${activeTab}`;

  return (
    <section
      id="selected-module-detail"
      className="panel selected-module-detail-panel"
      data-component="selected-module-detail"
      aria-labelledby="selected-module-title"
    >
      <div className="panel-header selected-detail-header">
        <div className="selected-identity-block" data-component="selected-detail-identity">
          <p className="section-kicker">선택 모듈 상세</p>
          <h2 id="selected-module-title" data-slot="selected-identity">
            <span data-slot="selected-name">{module?.name ?? '선택된 모듈 없음'}</span>
            {module && <InlineStatus value={moduleRiskLabel(module)} tone={module.tone} />}
          </h2>
          <span data-slot="selected-secondary" title={module ? modulePathTitle(module) : undefined}>
            {module
              ? moduleSecondaryLabel(module)
              : 'module row를 선택하면 상세 판단이 연결됩니다.'}
          </span>
        </div>
        <button
          type="button"
          className="selected-detail-overflow-action"
          data-component="selected-detail-overflow-action"
          data-slot="selected-overflow-action"
          aria-label="선택 모듈 상세 작업"
        >
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
      </div>
      {!module ? (
        <EmptyState
          title={detailEmptyCopy(sourceMode, sourceLabel).title}
          description={detailEmptyCopy(sourceMode, sourceLabel).description}
          compact
        />
      ) : (
        <>
          <div
            className="detail-tabs"
            data-component="selected-detail-tabs"
            data-slot="detail-tabs"
            role="tablist"
            aria-label="선택 모듈 상세 보기"
          >
            {tabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                id={`selected-module-tab-${tab.id}`}
                className={tab.id === activeTab ? 'active' : undefined}
                role="tab"
                aria-selected={tab.id === activeTab}
                aria-controls={`selected-module-detail-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div
            id={activePanelId}
            className="selected-detail-tab-panel"
            data-component="selected-detail-tab-panel"
            role="tabpanel"
            aria-labelledby={`selected-module-tab-${activeTab}`}
            tabIndex={0}
          >
            <SelectedDetailTabContent
              activeTab={activeTab}
              module={module}
              viewModel={viewModel}
              issues={issues}
              sourceMode={sourceMode}
              sourceLabel={sourceLabel}
            />
          </div>
        </>
      )}
    </section>
  );
}

type DetailTabId = 'overview' | 'dependencies' | 'codeMetrics' | 'history' | 'issues';

function detailTabs(): Array<{ id: DetailTabId; label: string }> {
  return [
    { id: 'overview', label: '개요' },
    { id: 'dependencies', label: '의존성' },
    { id: 'codeMetrics', label: '코드 메트릭' },
    { id: 'history', label: '변경 이력' },
    { id: 'issues', label: '관련 이슈' },
  ];
}

function SelectedDetailTabContent(props: {
  activeTab: DetailTabId;
  module: ModulePriorityView;
  viewModel: ObserverViewModel;
  issues: ReturnType<typeof moduleIssues>;
  sourceMode: ObserverData['sourceMode'];
  sourceLabel: string;
}) {
  if (props.activeTab === 'overview') {
    return (
      <>
        <div className="detail-decision-row">
          <article className={`module-verdict tone-${props.module.tone}`}>
            <span>적합도</span>
            <strong data-slot="selected-verdict">
              {props.module.fitnessStatus ?? moduleRiskLabel(props.module)}
            </strong>
            <em>
              priority {Math.round(props.module.priorityScore)} · {props.sourceLabel}
            </em>
          </article>
          <article className="workflow-bridge">
            <span>제안 작업</span>
            <strong data-slot="proposed-action">{props.module.recommendedAction}</strong>
            <em>runtime evidence와 refactor recommendation이 이 작업 후보를 뒷받침합니다.</em>
          </article>
        </div>
        <FactGrid
          rows={[
            ['경로', modulePathTitle(props.module)],
            [
              'wrapper / alias',
              `${props.module.compatibilityWrapperCount ?? 0} / ${props.module.deprecatedAliasCount ?? 0}`,
            ],
            ['최근 판단', props.module.fitnessStatus ?? moduleRiskLabel(props.module)],
            ['소스 상태', sourceModeLabel(props.sourceMode)],
            ['의존성 비용', `${props.module.fanIn ?? 0} in / ${props.module.fanOut ?? 0} out`],
            [
              '테스트 비율',
              `${props.module.testFileCount ?? 0} files · ${formatPercent(props.module.testRatio ?? 0)}`,
            ],
          ]}
        />
        <IssueList issues={props.issues.slice(0, 1)} />
      </>
    );
  }

  if (props.activeTab === 'dependencies') {
    return (
      <>
        <FactGrid
          rows={[
            ['Fan-in', String(props.module.fanIn ?? 0)],
            ['Fan-out', String(props.module.fanOut ?? 0)],
            ['Cycle', props.module.hasCycle ? 'detected' : 'not detected'],
            [
              'Instability',
              props.module.instability === undefined
                ? 'not collected'
                : props.module.instability.toFixed(2),
            ],
          ]}
        />
        <IssueList
          issues={[
            {
              label: props.module.hasCycle ? 'Cycle risk' : 'Boundary risk',
              detail: props.module.hasCycle
                ? '순환 의존성이 감지되어 리팩토링 전 분리 순서를 먼저 잡아야 합니다.'
                : 'fan-in/fan-out 값을 기준으로 영향 범위와 경계 안정성을 확인합니다.',
              tone: props.module.hasCycle ? 'danger' : 'neutral',
            },
            {
              label: 'Dependency cost',
              detail: `${props.module.fanIn ?? 0} inbound, ${props.module.fanOut ?? 0} outbound references are included in the static report.`,
              tone:
                (props.module.fanIn ?? 0) > 10 || (props.module.fanOut ?? 0) > 10 ? 'warn' : 'good',
            },
          ]}
        />
      </>
    );
  }

  if (props.activeTab === 'codeMetrics') {
    return (
      <>
        <FactGrid
          rows={[
            ['Hotspot', String(props.module.hotspot ?? 0)],
            ['테스트 비율', formatPercent(props.module.testRatio ?? 0)],
            ['테스트 파일', String(props.module.testFileCount ?? 0)],
            [
              'wrapper / alias',
              `${props.module.compatibilityWrapperCount ?? 0} / ${props.module.deprecatedAliasCount ?? 0}`,
            ],
            ['migration debt', String(props.module.architectureDebtSignal ?? 0)],
            ['generated ignored', String(props.module.generatedIgnoredCount ?? 0)],
          ]}
        />
        <IssueList
          issues={
            props.issues.length > 0
              ? props.issues
              : [
                  {
                    label: 'Code metrics',
                    detail: '현재 module에는 추가 code metric 이슈가 없습니다.',
                    tone: 'good',
                  },
                ]
          }
        />
      </>
    );
  }

  if (props.activeTab === 'history') {
    const relatedEvents = props.viewModel.trace.timeline
      .filter(
        event =>
          event.summary.toLowerCase().includes(props.module.name.toLowerCase()) ||
          JSON.stringify(event.detail ?? {})
            .toLowerCase()
            .includes(props.module.id.toLowerCase()),
      )
      .slice(0, 5);
    if (relatedEvents.length === 0) {
      return (
        <EmptyState
          title="변경 이력 evidence가 없습니다."
          description="현재 source에는 이 module에 직접 연결된 runtime/change event가 수집되지 않았습니다."
          compact
        />
      );
    }
    return (
      <div
        className="issue-list"
        data-component="selected-detail-issue-list"
        data-slot="key-issues"
      >
        {relatedEvents.map(event => (
          <article
            key={event.id}
            className="issue-row tone-info"
            data-component="selected-detail-issue-row"
          >
            <span data-slot="issue-label">{event.type}</span>
            <p data-slot="issue-detail">{event.summary}</p>
          </article>
        ))}
      </div>
    );
  }

  const recommendations = props.viewModel.workflow.proposals.slice(0, 3);
  return (
    <>
      <IssueList
        issues={
          props.issues.length > 0
            ? props.issues
            : [
                {
                  label: '관련 이슈 없음',
                  detail: '현재 module risk issue가 수집되지 않았습니다.',
                  tone: 'good',
                },
              ]
        }
      />
      {recommendations.length > 0 && (
        <div
          className="issue-list selected-related-proposals"
          data-component="selected-detail-issue-list"
          data-slot="key-issues"
        >
          {recommendations.map(proposal => (
            <article
              key={proposal.id}
              className={`issue-row tone-${proposal.tone}`}
              data-component="selected-detail-issue-row"
            >
              <span data-slot="issue-label">{proposal.title}</span>
              <p data-slot="issue-detail">{proposal.rationale}</p>
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function FactGrid({ rows }: { rows: Array<[string, string]> }) {
  return (
    <dl className="fact-grid" data-component="selected-detail-fact-grid" data-slot="fact-grid">
      {rows.map(([label, value]) => (
        <div key={label} data-component="selected-detail-fact">
          <dt>{label}</dt>
          <dd data-slot="selected-fact-value" title={value}>
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function IssueList({ issues }: { issues: Array<{ label: string; detail: string; tone: string }> }) {
  return (
    <div className="issue-list" data-component="selected-detail-issue-list" data-slot="key-issues">
      {issues.map((issue, index) => (
        <article
          key={`${issue.label}-${index}`}
          className={`issue-row tone-${issue.tone}`}
          data-component="selected-detail-issue-row"
        >
          <span data-slot="issue-label">{issue.label}</span>
          <p data-slot="issue-detail">{issue.detail}</p>
        </article>
      ))}
    </div>
  );
}

function sourceModeLabel(sourceMode: ObserverData['sourceMode']) {
  if (sourceMode === 'combined') return 'combined workspace reports';
  if (sourceMode === 'static-report') return 'static report only';
  if (sourceMode === 'context-report') return 'context report only';
  if (sourceMode === 'live') return 'live gateway';
  if (sourceMode === 'imported') return 'imported report';
  return 'not collected';
}

function detailEmptyCopy(sourceMode: ObserverData['sourceMode'], sourceLabel: string) {
  if (sourceLabel === 'No workspace reports found') {
    return {
      title: '선택할 module report가 없습니다.',
      description:
        '선택한 workspace에서 refactor-coupling report를 찾지 못해 상세 판단을 비워 두었습니다.',
    };
  }
  if (sourceMode === 'context-report') {
    return {
      title: 'module 상세 소스가 없습니다.',
      description: 'context evidence만 로드되어 정적 module 상세를 표시할 수 없습니다.',
    };
  }
  if (sourceMode === 'empty') {
    return {
      title: '모듈 상세를 표시할 수 없습니다.',
      description:
        'workspace analysis 또는 static module report import 후 우선순위 행을 선택하세요.',
    };
  }
  return {
    title: '모듈 상세를 표시할 수 없습니다.',
    description: '정적 구조 리포트를 import하고 우선순위 행을 선택하세요.',
  };
}
