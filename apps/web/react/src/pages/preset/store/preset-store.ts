import { create } from 'zustand';
import type { CategoryId } from '../preset-view-model';
import {
  INITIAL_TEAM_AGENTS,
  INITIAL_PERSONAL_AGENTS,
  INITIAL_HARNESS_FLOWS,
  INITIAL_HARNESS_METRICS,
  INITIAL_MODEL_AUTH,
  initHarnessSettings,
  makeSkillFromMeta,
  makeMcpFromName,
  regenerateFlowArtifacts,
} from '../panels/engineering/types';
import type {
  Agent,
  HarnessFlow,
  HarnessSettings,
  HarnessMetric,
  ModelAuthMap,
  PresetTier,
} from '../panels/engineering/types';
import type {
  TeamAgentSettingsDto,
  PersonalAgentSettingsDto,
  TeamAgentPolicy,
  ModelProvider,
  LocalWorkflowDeclaration,
} from '@collab/app-admin';

interface PresetStore {
  // ── Server sync ─────────────────────────────────────────────────
  teamAgentPolicies: Map<string, TeamAgentPolicy>;
  modelProviders: ModelProvider[];
  settingsLoaded: boolean;
  hydrateFromServer(team: TeamAgentSettingsDto, personal: PersonalAgentSettingsDto): void;
  // ── Navigation ──────────────────────────────────────────────────
  activeCategory: CategoryId;
  engineeringTier: PresetTier;

  setActiveCategory: (id: CategoryId) => void;
  setEngineeringTier: (tier: PresetTier) => void;

  // ── Team — Agents ───────────────────────────────────────────────
  teamAgents: Agent[];
  updateTeamAgent: (agent: Agent) => void;
  addTeamAgent: () => void;
  removeTeamAgent: (id: string) => void;
  reorderTeamAgents: (sourceId: string, targetId: string) => void;

  // ── Harness ─────────────────────────────────────────────────────
  harnessFlows: HarnessFlow[];
  harnessSettings: HarnessSettings;
  harnessMetrics: HarnessMetric[];
  updateHarnessFlow: (id: string, patch: Partial<HarnessFlow>) => void;
  setHarnessSetting: (key: string, value: string | boolean) => void;
  toggleHarnessMetric: (id: string) => void;

  // ── Personal — Agents & Model Auth ──────────────────────────────
  personalAgents: Agent[];
  modelAuth: ModelAuthMap;

  updatePersonalAgent: (agent: Agent) => void;
  addPersonalAgent: () => void;
  removePersonalAgent: (id: string) => void;
  reorderPersonalAgents: (sourceId: string, targetId: string) => void;
  updateModelAuth: (modelId: string, patch: Partial<ModelAuthMap[string]>) => void;
}

function agentEntryToAgent(entry: TeamAgentSettingsDto['entries'][number]): Agent {
  const { agent } = entry;
  return {
    id: agent.id,
    name: agent.name ?? agent.id,
    color: '#6366f1',
    icon: 'settings' as const,
    role: agent.scope.join(', '),
    scope: agent.scope,
    instructions: agent.instructions ?? '',
    skills: (agent.skills ?? []).map(name => makeSkillFromMeta(name)),
    mcps: (agent.mcps ?? []).map(name => makeMcpFromName(name)),
    script: agent.initScript ?? '',
    enabled: true,
  };
}

function agentNameForId(id: string, agents: readonly Agent[]): string {
  if (id === 'orchestrator') return 'Orchestrator';
  if (id === 'dynamic-agent') return 'Dynamic Agent';
  return agents.find(agent => agent.id === id)?.name ?? id;
}

function flowFromDeclaration(
  declaration: LocalWorkflowDeclaration,
  agents: readonly Agent[],
  existing: readonly HarnessFlow[],
): HarnessFlow {
  const previous = existing.find(flow => flow.id === declaration.id);
  const fromAgent = agents.find(agent => agent.id === declaration.fromAgentId);
  const toAgent = agents.find(agent => agent.id === declaration.toAgentId);
  const base = previous ?? INITIAL_HARNESS_FLOWS[0];
  const flow: HarnessFlow = {
    ...base,
    id: declaration.id,
    from: agentNameForId(declaration.fromAgentId, agents),
    fromIcon: fromAgent?.icon ?? base.fromIcon,
    fromColor: fromAgent?.color ?? base.fromColor,
    to: agentNameForId(declaration.toAgentId, agents),
    toIcon: toAgent?.icon ?? base.toIcon,
    toColor: toAgent?.color ?? base.toColor,
    trigger: declaration.spec.trigger,
    handoff: declaration.spec.context,
    autoShare: declaration.spec.autoRoute,
    limits: {
      ...base.limits,
      maxSessionWait: declaration.policy.maxSessionWait,
      maxCoordination:
        declaration.policy.maxCoordination > 0
          ? `${declaration.policy.maxCoordination}회`
          : '제한 없음',
    },
    confidence: declaration.confidencePolicy ?? base.confidence,
    markdown: declaration.markdown ?? base.markdown,
    enabled: declaration.spec.autoRoute,
  };
  return regenerateFlowArtifacts(flow);
}

function mergeHarnessFlowsFromDeclarations(
  declarations: readonly LocalWorkflowDeclaration[],
  agents: readonly Agent[],
  existing: readonly HarnessFlow[],
): HarnessFlow[] {
  if (declarations.length === 0) return [...existing];
  const declared = declarations.map(declaration =>
    flowFromDeclaration(declaration, agents, existing),
  );
  const declaredIds = new Set(declared.map(flow => flow.id));
  return [...declared, ...existing.filter(flow => !declaredIds.has(flow.id))];
}

export const usePresetStore = create<PresetStore>()((set, get) => ({
  // Server sync
  teamAgentPolicies: new Map(),
  modelProviders: [],
  settingsLoaded: false,

  hydrateFromServer: (team, personal) => {
    const teamAgents =
      team.entries.length > 0 ? team.entries.map(agentEntryToAgent) : get().teamAgents;
    const policyMap = new Map(team.entries.map(e => [e.agent.id, e.policy]));
    const modelProviders = team.modelProviders;
    const harnessFlows = mergeHarnessFlowsFromDeclarations(
      team.declarations,
      teamAgents,
      get().harnessFlows,
    );

    // Map server ModelAuthEntry → local ModelAuthMap (key = providerId)
    const authFromPersonal: ModelAuthMap = { ...get().modelAuth };
    for (const entry of personal.modelAuth) {
      const key = entry.providerId;
      authFromPersonal[key] = {
        value: '',
        verified: entry.credentialStatus === 'ready' || entry.authenticated === true,
        selectedModel:
          entry.selectedModel ?? team.modelProviders.find(p => p.id === key)?.models[0] ?? '',
        connectionRef: entry.connectionRef,
        credentialStatus: entry.credentialStatus,
        capabilities: entry.capabilities,
        availableModels: entry.availableModels,
        modelCatalogRevision: entry.modelCatalogRevision,
        toolPolicy: entry.toolPolicy ?? authFromPersonal[key]?.toolPolicy,
        connectionMethod: entry.connectionMethod,
        checkedAt: entry.checkedAt,
      };
    }

    set({
      teamAgents,
      teamAgentPolicies: policyMap,
      modelProviders,
      harnessFlows,
      modelAuth: personal.modelAuth.length > 0 ? authFromPersonal : get().modelAuth,
      settingsLoaded: true,
    });
  },

  // Navigation
  activeCategory: 'general',
  engineeringTier: 'team',
  setActiveCategory: id => set({ activeCategory: id }),
  setEngineeringTier: tier => set({ engineeringTier: tier }),

  // Team Agents
  teamAgents: INITIAL_TEAM_AGENTS,
  updateTeamAgent: agent =>
    set(s => ({
      teamAgents: s.teamAgents.map(a => (a.id === agent.id ? agent : a)),
    })),
  addTeamAgent: () =>
    set(s => ({
      teamAgents: [
        ...s.teamAgents,
        {
          id: `agent-${Date.now()}`,
          name: '새 에이전트',
          color: '#6366f1',
          icon: 'settings' as const,
          role: '역할을 입력하세요',
          scope: [],
          instructions: '',
          skills: [],
          mcps: [],
          script: '',
          enabled: true,
        },
      ],
    })),
  removeTeamAgent: id => set(s => ({ teamAgents: s.teamAgents.filter(a => a.id !== id) })),
  reorderTeamAgents: (sourceId, targetId) =>
    set(s => {
      const sourceIndex = s.teamAgents.findIndex(agent => agent.id === sourceId);
      const targetIndex = s.teamAgents.findIndex(agent => agent.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return s;
      const teamAgents = [...s.teamAgents];
      const [source] = teamAgents.splice(sourceIndex, 1);
      teamAgents.splice(targetIndex, 0, source);
      return { teamAgents };
    }),

  // Harness
  harnessFlows: INITIAL_HARNESS_FLOWS,
  harnessSettings: initHarnessSettings(),
  harnessMetrics: INITIAL_HARNESS_METRICS,
  updateHarnessFlow: (id, patch) =>
    set(s => ({
      harnessFlows: s.harnessFlows.map(f => (f.id === id ? { ...f, ...patch } : f)),
    })),
  setHarnessSetting: (key, value) =>
    set(s => ({
      harnessSettings: { ...s.harnessSettings, [key]: value },
    })),
  toggleHarnessMetric: id =>
    set(s => ({
      harnessMetrics: s.harnessMetrics.map(m => (m.id === id ? { ...m, enabled: !m.enabled } : m)),
    })),

  // Personal
  personalAgents: INITIAL_PERSONAL_AGENTS,
  modelAuth: INITIAL_MODEL_AUTH,

  updatePersonalAgent: agent =>
    set(s => ({
      personalAgents: s.personalAgents.map(a => (a.id === agent.id ? agent : a)),
    })),
  addPersonalAgent: () =>
    set(s => ({
      personalAgents: [
        ...s.personalAgents,
        {
          id: `pa-${Date.now()}`,
          name: '새 개인 에이전트',
          color: '#6366f1',
          icon: 'settings' as const,
          role: '역할을 입력하세요',
          scope: [],
          instructions: '',
          skills: [],
          mcps: [],
          script: '',
          enabled: true,
        },
      ],
    })),
  removePersonalAgent: id =>
    set(s => ({ personalAgents: s.personalAgents.filter(a => a.id !== id) })),
  reorderPersonalAgents: (sourceId, targetId) =>
    set(s => {
      const sourceIndex = s.personalAgents.findIndex(agent => agent.id === sourceId);
      const targetIndex = s.personalAgents.findIndex(agent => agent.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return s;
      const personalAgents = [...s.personalAgents];
      const [source] = personalAgents.splice(sourceIndex, 1);
      personalAgents.splice(targetIndex, 0, source);
      return { personalAgents };
    }),
  updateModelAuth: (modelId, patch) =>
    set(s => ({
      modelAuth: { ...s.modelAuth, [modelId]: { ...s.modelAuth[modelId], ...patch } },
    })),
}));
