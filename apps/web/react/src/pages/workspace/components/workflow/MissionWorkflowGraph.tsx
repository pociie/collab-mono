import { useMemo, useState } from 'react';
import type {
  MissionAgentAssignment,
  MissionOrchestrationPlan,
  MissionOrchestrationRuntimeProjection,
  MissionRuntimeAgentProjection,
} from '../../../../application/workflows/mission-orchestration-plan';
import { loopArchitecturePatternVisual } from '../../../../application/workflows/loop-architecture-visual-language';
import styles from '../../workspace.module.css';

const STATUS_LABELS: Record<string, string> = {
  planned: '배정 예정',
  queued: '대기열',
  running: '실행 중',
  waiting_context: '컨텍스트 대기',
  waiting_approval: '승인 대기',
  completed: '완료',
  fulfilled: '완료',
  failed: '실패',
  rejected: '거절',
  cancelled: '중단',
};

interface GraphPoint {
  readonly x: number;
  readonly y: number;
}

interface GraphAgent {
  readonly id: string;
  readonly architectureAgentId?: string;
  readonly label: string;
  readonly role: string;
  readonly responsibility: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly status: string;
  readonly source: 'planned' | 'runtime';
  readonly origin: MissionAgentAssignment['origin'] | 'runtime';
  readonly upstreamArchitectureAgentIds: readonly string[];
  readonly coordinationRole: MissionAgentAssignment['coordinationRole'];
  readonly topologyRole: string;
  readonly validationResponsibility?: string;
}

interface PositionedAgent {
  readonly agent: GraphAgent;
  readonly point: GraphPoint;
}

interface GraphConnection {
  readonly from: PositionedAgent;
  readonly to: PositionedAgent;
  readonly kind: 'handoff' | 'advice' | 'validation' | 'dispatch' | 'delegation';
}

function statusForAgent(
  agent: MissionAgentAssignment,
  plan: MissionOrchestrationPlan,
  runtime: MissionOrchestrationRuntimeProjection,
): string {
  if (agent.coordinationRole === 'aggregation_owner' && runtime.status === 'completed') {
    return 'completed';
  }
  const statuses: string[] = agent.goalIds.map(goalId => {
    const goal = plan.goals.find(candidate => candidate.id === goalId);
    return runtime.goalStatuses[goalId] ?? goal?.status ?? 'planned';
  });
  for (const status of [
    'failed',
    'rejected',
    'waiting_approval',
    'waiting_context',
    'running',
    'queued',
  ]) {
    if (statuses.includes(status)) return status;
  }
  if (
    statuses.length > 0 &&
    statuses.every(status => status === 'completed' || status === 'fulfilled')
  ) {
    return 'completed';
  }
  return statuses[0] ?? 'planned';
}

function graphAgentFromRuntime(
  runtimeAgent: MissionRuntimeAgentProjection,
  plannedAgent?: MissionAgentAssignment,
): GraphAgent {
  return {
    id: runtimeAgent.id,
    architectureAgentId: plannedAgent?.id,
    label: runtimeAgent.label,
    role: plannedAgent?.role ?? runtimeAgent.flowId ?? 'dynamic',
    responsibility: runtimeAgent.purpose,
    providerId: runtimeAgent.providerId ?? plannedAgent?.providerId,
    model: runtimeAgent.model ?? plannedAgent?.model,
    status: runtimeAgent.status,
    source: 'runtime',
    origin: plannedAgent?.origin ?? 'runtime',
    upstreamArchitectureAgentIds: plannedAgent?.upstreamAgentIds ?? [],
    coordinationRole: plannedAgent?.coordinationRole ?? 'member',
    topologyRole: 'Member',
    validationResponsibility: plannedAgent?.validationResponsibility,
  };
}

function graphAgents(
  plan: MissionOrchestrationPlan,
  runtime: MissionOrchestrationRuntimeProjection,
): readonly GraphAgent[] {
  const recentRuntimeAgents = runtime.agents
    .filter(agent => agent.status !== 'completed')
    .slice(-10);
  const runtimeByPlannedAgent = new Map<string, MissionRuntimeAgentProjection[]>();
  for (const runtimeAgent of recentRuntimeAgents) {
    if (!runtimeAgent.plannedAgentId) continue;
    runtimeByPlannedAgent.set(runtimeAgent.plannedAgentId, [
      ...(runtimeByPlannedAgent.get(runtimeAgent.plannedAgentId) ?? []),
      runtimeAgent,
    ]);
  }

  const boundAgents = plan.agents.flatMap(plannedAgent => {
    const runningAgents = runtimeByPlannedAgent.get(plannedAgent.id) ?? [];
    if (runningAgents.length > 0) {
      return runningAgents.map(runtimeAgent => graphAgentFromRuntime(runtimeAgent, plannedAgent));
    }
    const projected = {
      id: plannedAgent.id,
      architectureAgentId: plannedAgent.id,
      label: plannedAgent.id,
      role: plannedAgent.role,
      responsibility: plannedAgent.responsibility,
      providerId: plannedAgent.providerId,
      model: plannedAgent.model,
      status: statusForAgent(plannedAgent, plan, runtime),
      source: 'planned' as const,
      origin: plannedAgent.origin,
      upstreamArchitectureAgentIds: plannedAgent.upstreamAgentIds,
      coordinationRole: plannedAgent.coordinationRole,
      topologyRole: 'Member',
      validationResponsibility: plannedAgent.validationResponsibility,
    };
    return projected.status === 'completed' ? [] : [projected];
  });
  const unboundRuntimeAgents = recentRuntimeAgents
    .filter(runtimeAgent => !runtimeAgent.plannedAgentId)
    .map(runtimeAgent => graphAgentFromRuntime(runtimeAgent));
  return applyTopologyRoles(
    [...boundAgents, ...unboundRuntimeAgents],
    plan.topology.workflowPattern,
  );
}

function applyTopologyRoles(
  agents: readonly GraphAgent[],
  pattern: MissionOrchestrationPlan['topology']['workflowPattern'],
): readonly GraphAgent[] {
  const aggregationOwnerId = agents.find(
    agent => agent.coordinationRole === 'aggregation_owner',
  )?.id;

  return agents.map(agent => {
    let topologyRole = 'Member';
    const memberIndex = agents
      .filter(candidate => candidate.coordinationRole === 'member')
      .findIndex(candidate => candidate.id === agent.id);
    if (pattern === 'pipeline')
      topologyRole =
        agent.id === aggregationOwnerId ? 'Aggregation owner' : `Stage ${memberIndex + 1}`;
    if (pattern === 'fan_out_fan_in')
      topologyRole = agent.id === aggregationOwnerId ? 'Fan-in owner' : 'Contributor';
    if (pattern === 'expert_pool')
      topologyRole = agent.id === aggregationOwnerId ? 'Decision owner' : 'Expert advisor';
    if (pattern === 'generator_validator')
      topologyRole =
        agent.id === aggregationOwnerId
          ? 'Revision owner'
          : agent.role === 'review'
            ? 'Validator'
            : 'Generator';
    if (pattern === 'supervisor')
      topologyRole = agent.id === aggregationOwnerId ? 'Supervisor' : 'Supervised member';
    if (pattern === 'hierarchical_delegation')
      topologyRole = agent.id === aggregationOwnerId ? 'Root owner' : 'Delegated owner';
    return { ...agent, topologyRole };
  });
}

function architectureLevel(
  agentId: string,
  byId: ReadonlyMap<string, MissionAgentAssignment>,
  visiting = new Set<string>(),
): number {
  const agent = byId.get(agentId);
  if (!agent || agent.upstreamAgentIds.length === 0 || visiting.has(agentId)) return 0;
  const nextVisiting = new Set(visiting).add(agentId);
  return Math.max(
    0,
    ...agent.upstreamAgentIds.map(id => architectureLevel(id, byId, nextVisiting) + 1),
  );
}

function positionAgents(
  agents: readonly GraphAgent[],
  plan: MissionOrchestrationPlan,
): readonly PositionedAgent[] {
  const architectureById = new Map(plan.agents.map(agent => [agent.id, agent]));
  const levelled = agents.map((agent, index) => ({
    agent,
    index,
    level: agent.architectureAgentId
      ? architectureLevel(agent.architectureAgentId, architectureById)
      : 0,
  }));
  const maxLevel = Math.max(0, ...levelled.map(item => item.level));
  const spreadColumn = (
    columnAgents: readonly GraphAgent[],
    x: number,
    startY = 22,
    endY = 78,
  ): PositionedAgent[] =>
    columnAgents.map((agent, index) => ({
      agent,
      point: {
        x,
        y:
          columnAgents.length === 1
            ? 50
            : startY + (index / (columnAgents.length - 1)) * (endY - startY),
      },
    }));

  if (plan.topology.workflowPattern === 'fan_out_fan_in') {
    const owner = agents.find(agent => agent.topologyRole === 'Fan-in owner');
    const contributors = agents.filter(agent => agent.id !== owner?.id);
    return [...spreadColumn(contributors, 25), ...(owner ? spreadColumn([owner], 75) : [])];
  }

  if (plan.topology.workflowPattern === 'expert_pool') {
    const owner = agents.find(agent => agent.topologyRole === 'Decision owner');
    const advisors = agents.filter(agent => agent.id !== owner?.id);
    return [...spreadColumn(advisors, 25), ...(owner ? spreadColumn([owner], 75) : [])];
  }

  if (plan.topology.workflowPattern === 'generator_validator') {
    const owner = agents.find(agent => agent.topologyRole === 'Revision owner');
    const validators = agents.filter(agent => agent.topologyRole === 'Validator');
    const generators = agents.filter(agent => agent.topologyRole !== 'Validator');
    return [
      ...spreadColumn(
        generators.filter(agent => agent.id !== owner?.id),
        18,
      ),
      ...spreadColumn(validators, 50),
      ...(owner ? spreadColumn([owner], 82) : []),
    ];
  }

  if (plan.topology.workflowPattern === 'supervisor') {
    const supervisor = agents.find(agent => agent.topologyRole === 'Supervisor');
    const members = agents.filter(agent => agent.id !== supervisor?.id);
    const rows = Math.max(1, Math.ceil(members.length / 2));
    return [
      ...(supervisor ? [{ agent: supervisor, point: { x: 50, y: 16 } }] : []),
      ...members.map((agent, index) => ({
        agent,
        point: {
          x: index % 2 === 0 ? 25 : 75,
          y: rows === 1 ? 68 : 52 + (Math.floor(index / 2) / (rows - 1)) * 34,
        },
      })),
    ];
  }

  if (plan.topology.workflowPattern === 'hierarchical_delegation' && maxLevel === 0) {
    const root = agents.find(agent => agent.topologyRole === 'Root owner');
    const children = agents.filter(agent => agent.id !== root?.id);
    const columns = Math.min(3, Math.max(1, children.length));
    const rows = Math.max(1, Math.ceil(children.length / columns));
    return [
      ...(root ? [{ agent: root, point: { x: 50, y: 20 } }] : []),
      ...children.map((agent, index) => ({
        agent,
        point: {
          x: columns === 1 ? 50 : 25 + ((index % columns) / (columns - 1)) * 50,
          y: rows === 1 ? 70 : 56 + (Math.floor(index / columns) / (rows - 1)) * 30,
        },
      })),
    ];
  }

  if (plan.topology.workflowPattern === 'pipeline' && maxLevel === 0) {
    return agents.map((agent, index) => ({
      agent,
      point: {
        x: agents.length === 1 ? 50 : 20 + (index / (agents.length - 1)) * 60,
        y: 50,
      },
    }));
  }

  const grouped = new Map<number, GraphAgent[]>();
  for (const item of levelled) {
    grouped.set(item.level, [...(grouped.get(item.level) ?? []), item.agent]);
  }
  return levelled.map(({ agent, level }) => {
    const peers = grouped.get(level) ?? [agent];
    const peerIndex = peers.findIndex(candidate => candidate.id === agent.id);
    return {
      agent,
      point: {
        x: maxLevel === 0 ? 50 : 25 + (level / maxLevel) * 50,
        y: ((peerIndex + 1) / (peers.length + 1)) * 100,
      },
    };
  });
}

function connectionPath(from: GraphPoint, to: GraphPoint): string {
  const bend = Math.max(5, Math.abs(to.x - from.x) * 0.45);
  return `M ${from.x} ${from.y} C ${from.x + bend} ${from.y}, ${to.x - bend} ${to.y}, ${to.x} ${to.y}`;
}

function graphConnections(
  positionedAgents: readonly PositionedAgent[],
  plan: MissionOrchestrationPlan,
): readonly GraphConnection[] {
  const byArchitectureId = new Map<string, PositionedAgent[]>();
  for (const item of positionedAgents) {
    if (!item.agent.architectureAgentId) continue;
    byArchitectureId.set(item.agent.architectureAgentId, [
      ...(byArchitectureId.get(item.agent.architectureAgentId) ?? []),
      item,
    ]);
  }
  const declaredTopology = plan.topology.architecture.relations.flatMap(relation => {
    const fromCandidates = byArchitectureId.get(relation.fromAgentId);
    const toCandidates = byArchitectureId.get(relation.toAgentId);
    const from = fromCandidates?.[fromCandidates.length - 1];
    const to = toCandidates?.[toCandidates.length - 1];
    return from && to ? [{ from, to, kind: relation.kind }] : [];
  });
  if (declaredTopology.length > 0) return declaredTopology;

  const pattern = plan.topology.workflowPattern;
  const role = (name: string) => positionedAgents.find(item => item.agent.topologyRole === name);

  if (pattern === 'fan_out_fan_in') {
    const owner = role('Fan-in owner');
    return owner
      ? positionedAgents
          .filter(item => item.agent.id !== owner.agent.id)
          .map(from => ({ from, to: owner, kind: 'handoff' as const }))
      : [];
  }
  if (pattern === 'expert_pool') {
    const owner = role('Decision owner');
    return owner
      ? positionedAgents
          .filter(item => item.agent.id !== owner.agent.id)
          .map(from => ({ from, to: owner, kind: 'advice' as const }))
      : [];
  }
  if (pattern === 'generator_validator') {
    const validator = role('Validator');
    const owner = role('Revision owner');
    if (!validator) return [];
    const validations = positionedAgents
      .filter(item => item.agent.id !== validator.agent.id && item.agent.id !== owner?.agent.id)
      .map(from => ({ from, to: validator, kind: 'validation' as const }));
    return owner
      ? [...validations, { from: validator, to: owner, kind: 'handoff' as const }]
      : validations;
  }
  if (pattern === 'supervisor') {
    const supervisor = role('Supervisor');
    return supervisor
      ? positionedAgents
          .filter(item => item.agent.id !== supervisor.agent.id)
          .map(to => ({ from: supervisor, to, kind: 'dispatch' as const }))
      : [];
  }

  const declared = positionedAgents.flatMap(to =>
    to.agent.upstreamArchitectureAgentIds.flatMap(upstreamId => {
      const upstreamCandidates = byArchitectureId.get(upstreamId);
      const upstream = upstreamCandidates?.[upstreamCandidates.length - 1];
      return upstream ? [{ from: upstream, to, kind: 'handoff' as const }] : [];
    }),
  );
  if (declared.length > 0) return declared;

  if (pattern === 'hierarchical_delegation') {
    const root = role('Root owner');
    return root
      ? positionedAgents
          .filter(item => item.agent.id !== root.agent.id)
          .map(to => ({ from: root, to, kind: 'delegation' as const }))
      : [];
  }
  if (pattern === 'pipeline') {
    const owner = role('Aggregation owner');
    const stages = positionedAgents.filter(item => item.agent.id !== owner?.agent.id);
    const handoffs = stages.slice(1).map((to, index) => ({
      from: stages[index]!,
      to,
      kind: 'handoff' as const,
    }));
    return owner && stages.length > 0
      ? [...handoffs, { from: stages[stages.length - 1]!, to: owner, kind: 'handoff' as const }]
      : handoffs;
  }
  return positionedAgents.slice(1).map((to, index) => ({
    from: positionedAgents[index]!,
    to,
    kind: 'handoff' as const,
  }));
}

export function MissionWorkflowGraph({
  plan,
  runtime,
  preparing = false,
  previewing = false,
}: {
  plan: MissionOrchestrationPlan;
  runtime: MissionOrchestrationRuntimeProjection;
  preparing?: boolean;
  previewing?: boolean;
}) {
  const [selectedAgentId, setSelectedAgentId] = useState<string>();
  const agents = useMemo(() => graphAgents(plan, runtime), [plan, runtime]);
  const positionedAgents = useMemo(() => positionAgents(agents, plan), [agents, plan]);
  const connections = useMemo(
    () => graphConnections(positionedAgents, plan),
    [positionedAgents, plan],
  );
  const agentsPerColumn = new Map<number, number>();
  for (const { point } of positionedAgents) {
    const column = Math.round(point.x);
    agentsPerColumn.set(column, (agentsPerColumn.get(column) ?? 0) + 1);
  }
  const maximumColumnSize = Math.max(1, ...agentsPerColumn.values());
  const graphHeight = Math.max(
    260,
    plan.topology.workflowPattern === 'pipeline'
      ? maximumColumnSize * 104 + 112
      : maximumColumnSize * 132 + 128,
  );
  const selectedAgent = agents.find(agent => agent.id === selectedAgentId);
  const patternVisual = loopArchitecturePatternVisual(plan.topology.workflowPattern);
  const liveAgentCount = runtime.agents.filter(agent =>
    ['queued', 'running', 'waiting_context', 'waiting_approval'].includes(agent.status),
  ).length;

  return (
    <section className={styles.missionWorkflowGraph} aria-label="AI 미션 워크플로우 그래프">
      <header className={styles.missionWorkflowGraphHeader}>
        <div>
          <strong>AI 미션 워크플로우</strong>
          <span>{patternVisual.label}</span>
          <span>
            {plan.topology.topologyRequirement === 'architecture_and_swarm'
              ? plan.topology.swarm?.selectionMode === 'static'
                ? 'Static Swarm'
                : 'Dynamic Swarm'
              : 'Agent Architecture'}
          </span>
        </div>
        <div>
          {previewing && <span data-state="preview">변경 미리보기</span>}
          {runtime.routingRequestCount > 0 && (
            <span data-state="routing">{runtime.routingRequestCount} 요청 라우팅 중</span>
          )}
          <span data-state={plan.judgement.status}>
            {plan.judgement.status === 'ai_qualified_candidate'
              ? '검증된 AI 후보'
              : plan.judgement.status === 'qualified_candidate'
                ? '검증된 후보'
                : '검증 대기 후보'}
          </span>
          <span>
            {preparing
              ? '분석 중'
              : liveAgentCount > 0
                ? `${liveAgentCount} Live · ${agents.length} Agents`
                : `${agents.length} Agents`}
          </span>
        </div>
      </header>

      <div className={styles.missionTopologyDecisionRail}>
        <article data-decision="workflow">
          <header>
            <span>01</span>
            <small>Workflow pattern</small>
            <em>PRIMARY</em>
          </header>
          <strong>{patternVisual.label}</strong>
          <p>{patternVisual.coordinationLabel}</p>
        </article>
        <article data-decision="architecture">
          <header>
            <span>02</span>
            <small>Agent Architecture</small>
            <em>{plan.topology.architecture.proposalSource === 'ai' ? 'AI 후보' : '투영 후보'}</em>
          </header>
          <strong>{plan.topology.architecture.label}</strong>
          <p>
            {plan.topology.architecture.patternBinding} ·{' '}
            {plan.topology.architecture.agentIds.length} agents ·{' '}
            {plan.topology.architecture.roleIds.length} roles
          </p>
          <code title={plan.topology.architecture.id}>{plan.topology.architecture.id}</code>
        </article>
        <article data-decision="swarm" data-active={plan.topology.swarm ? 'true' : 'false'}>
          <header>
            <span>03</span>
            <small>Agent Swarm</small>
            <em>{plan.topology.swarm ? 'RUNTIME POLICY' : 'NOT REQUIRED'}</em>
          </header>
          <strong>
            {plan.topology.swarm
              ? plan.topology.swarm.selectionMode === 'bounded_dynamic'
                ? 'Bounded Dynamic Swarm'
                : 'Static Swarm'
              : 'Architecture only'}
          </strong>
          <p>
            {plan.topology.swarm
              ? `${plan.topology.swarm.coordinationPattern} · max ${plan.topology.swarm.maximumConcurrency}`
              : '별도 Swarm 동작 정책을 활성화하지 않음'}
          </p>
        </article>
        <article data-decision="framework">
          <header>
            <span>04</span>
            <small>Mastra projection</small>
            <em>
              {plan.topology.frameworkProjection.support === 'runtime_adapter_available'
                ? 'ADAPTER READY'
                : 'PROJECTION ONLY'}
            </em>
          </header>
          <strong>
            {plan.topology.frameworkProjection.surface === 'supervisor_agent'
              ? 'Supervisor Agent'
              : 'Workflow'}
          </strong>
          <p>{plan.topology.frameworkProjection.primitives.join(' · ')}</p>
        </article>
      </div>

      <div
        className={styles.missionWorkflowCanvas}
        data-pattern={plan.topology.workflowPattern}
        data-swarm={plan.topology.swarm ? 'true' : 'false'}
        data-swarm-selection={plan.topology.swarm?.selectionMode ?? 'none'}
        style={{ height: graphHeight }}
      >
        <div className={styles.missionGraphArchitectureBoundary} aria-hidden="true">
          <span>{patternVisual.boundaryLabel}</span>
        </div>
        {plan.topology.swarm && (
          <div className={styles.missionGraphSwarmBoundary} aria-hidden="true">
            <span>
              {plan.topology.swarm.selectionMode === 'static'
                ? 'Static Swarm'
                : 'Bounded Dynamic Swarm'}
            </span>
          </div>
        )}

        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <marker
              id="mission-workflow-arrow"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="4"
              markerHeight="4"
              orient="auto-start-reverse"
            >
              <path d="M0,0 L8,4 L0,8 Z" fill="var(--primary)" />
            </marker>
          </defs>
          {connections.map(connection => (
            <path
              key={`${connection.from.agent.id}-${connection.to.agent.id}-${connection.kind}`}
              className={`${styles.missionWorkflowEdge} ${styles.missionWorkflowHandoffEdge}`}
              data-kind={connection.kind}
              d={connectionPath(connection.from.point, connection.to.point)}
            />
          ))}
        </svg>

        {positionedAgents.map(({ agent, point }) => (
          <button
            key={agent.id}
            type="button"
            className={styles.missionGraphAgentNode}
            data-source={agent.source}
            data-origin={agent.origin}
            data-topology-role={agent.topologyRole.toLowerCase().split(' ').join('-')}
            data-state={agent.status}
            data-selected={selectedAgentId === agent.id ? 'true' : 'false'}
            onClick={() =>
              setSelectedAgentId(current => (current === agent.id ? undefined : agent.id))
            }
            style={{ left: `${point.x}%`, top: `${point.y}%` }}
            title={agent.responsibility}
          >
            <span>
              {agent.source === 'runtime'
                ? 'LIVE AGENT'
                : agent.origin === 'dynamic_blueprint'
                  ? 'DYNAMIC BLUEPRINT'
                  : agent.origin === 'aggregation_owner'
                    ? 'AGGREGATION OWNER'
                    : 'TEAM AGENT'}{' '}
              · {agent.role.toUpperCase()} · {agent.topologyRole}
            </span>
            <strong>{agent.label}</strong>
            <small>{agent.id}</small>
            <div className={styles.missionGraphAgentMeta}>
              <span>
                {[agent.providerId, agent.model].filter(Boolean).join(' · ') || 'model 대기'}
              </span>
              <em>{STATUS_LABELS[agent.status] ?? agent.status}</em>
            </div>
          </button>
        ))}
      </div>

      {selectedAgent && (
        <aside className={styles.missionGraphAgentInspector} aria-live="polite">
          <header>
            <span>{selectedAgent.topologyRole}</span>
            <strong>{selectedAgent.label}</strong>
            <small>{selectedAgent.id}</small>
          </header>
          <div>
            <p>{selectedAgent.responsibility}</p>
            {selectedAgent.validationResponsibility && (
              <p>
                <b>검증 책임</b> {selectedAgent.validationResponsibility}
              </p>
            )}
          </div>
        </aside>
      )}

      <footer className={styles.missionWorkflowGraphLegend}>
        <span className={styles.missionGraphLegendItem}>
          <i data-kind="handoff" /> handoff
        </span>
        <span className={styles.missionGraphLegendItem}>
          <i data-kind="advice" /> advice
        </span>
        <span className={styles.missionGraphLegendItem}>
          <i data-kind="validation" /> validation
        </span>
        <span className={styles.missionGraphLegendItem}>
          <i data-kind="dispatch" /> dispatch
        </span>
        <span>배치: {patternVisual.label} Architecture</span>
        {plan.topology.swarm && (
          <span>
            {plan.topology.swarm.selectionMode === 'static'
              ? '이중 실선: Static Swarm 경계'
              : '이중 점선: Dynamic Swarm 경계'}
          </span>
        )}
        <span>{patternVisual.coordinationLabel}</span>
        {plan.topology.decision.missingEvidence.length > 0 && (
          <span>미확인 근거: {plan.topology.decision.missingEvidence.join(', ')}</span>
        )}
        <strong>report-only candidate · Mastra {plan.topology.frameworkProjection.version}</strong>
      </footer>
    </section>
  );
}
