import type { PageProps } from '@/pages/types';
import {
  LayoutPlaceholder,
  PageHeader,
} from '@/features/display/ui/index';
import {
  AgentScopeMonitorSection,
  MissionHarnessInspectionSection,
} from '@/pages/subagent/sections';
import pageStyles from '@/pages/page-layout.module.css';
import styles from '@/pages/subagent/subagent.module.css';

const AGENTS = [
  ['Spec Agent', '요구사항 분석 중'],
  ['Code Agent', 'API 구현 진행'],
  ['Design Agent', '결제 화면 검토'],
  ['QA Agent', '시나리오 생성'],
] as const;

const SCOPES = [
  ['DOCS', 82, '문서 컨텍스트'],
  ['MISSION', 68, '작업 범위'],
  ['GOAL', 74, '완료 조건'],
  ['WORKFLOW', 61, '실행 품질'],
] as const;

const ScopeTelemetry = () => (
  <LayoutPlaceholder
    slotId="agent-scope-telemetry"
    title="Agent Scope Telemetry"
    description="에이전트별 DOCS, Mission, Goal, Workflow 범위와 부하"
    icon="activity"
  >
    <div className={styles.scopeGrid}>
      <div className={styles.agentRail}>
        {AGENTS.map(([name, state], index) => (
          <div
            className={`${styles.agent} ${index === 1 ? styles.agentActive : ''}`}
            key={name}
          >
            <strong>{name}</strong>
            <span>{state}</span>
          </div>
        ))}
      </div>

      {SCOPES.map(([scope, value, label], scopeIndex) => (
        <div className={styles.scopeColumn} key={scope}>
          <div className={styles.scopeHeader}>
            <strong>{scope}</strong>
            <span>{label}</span>
          </div>
          {AGENTS.map(([name], agentIndex) => {
            const metric = Math.max(22, value - agentIndex * 9 + scopeIndex * 3);
            return (
              <div className={styles.scopeMetric} key={name}>
                <strong>{metric}%</strong>
                <span>{agentIndex + 2} tasks · {(metric / 14).toFixed(1)}k</span>
                <div className={styles.scopeTrack}>
                  <i style={{ width: `${metric}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  </LayoutPlaceholder>
);

const MissionHarnessInspectionContent = () => (
  <div className={styles.graphStack}>
    <MissionHarnessInspectionSection
      slots={{
        'mission-graph': (
          <LayoutPlaceholder
            slotId="mission-graph"
            title="Mission Harness Graph"
            description="문서, Mission, Goal, Agent, Workflow 의존 관계"
            variant="canvas"
            icon="branch"
          />
        ),
        'agent-detail': (
          <LayoutPlaceholder
            slotId="agent-detail"
            title="Node & Quality Detail"
            description="선택 노드의 레이어 정보와 품질 게이트"
            variant="timeline"
            rows={10}
            icon="list"
          />
        ),
      }}
    />
  </div>
);

export default function SubagentPage(_: PageProps) {
  return (
    <div className={pageStyles.fullPage}>
      <PageHeader
        eyebrow="Agent Runtime"
        title="에이전트 모니터"
        description="현재 미션 · 결제 모듈 PRD · 활성 에이전트 4개 · spawn 11개"
      />

      <div className={pageStyles.content}>
        <AgentScopeMonitorSection
          slots={{
            'agent-scope-telemetry': <ScopeTelemetry />,
            'mission-graph-section': <MissionHarnessInspectionContent />,
          }}
        />
      </div>
    </div>
  );
}
