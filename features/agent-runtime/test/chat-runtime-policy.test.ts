import { describe, expect, it } from 'vitest';
import type { AgentRuntimeUserProfile } from '../application/runtime-agent-profile.js';
import {
  authAliasesForModelProvider,
  resolveChatRuntimeToolPolicy,
  selectRuntimeAgentClaim,
} from '../application/chat-runtime-policy.js';
import {
  ModelProviderAuthenticationAliases,
  ChatRuntimeAgentScopeCoverage,
  ChatRuntimeApprovedRoots,
  ChatRuntimeWorkAreaAssignment,
  ChatRuntimeWorkflowFlowSelection,
  RuntimeAgentProfileModelConnections,
  RuntimeAgentProfileSummary,
  RuntimeAgentProfileWorkAreas,
} from '../domain/runtime-session/index.js';

const profile: AgentRuntimeUserProfile = {
  kind: 'collab-agent-runtime-profile',
  version: 1,
  scope: 'personal',
  profileId: 'active',
  generatedAt: '2026-06-28T00:00:00.000Z',
  activeTeamId: 'product',
  activeProjectId: 'workspace',
  assignedWorkAreaIds: ['front'],
  modelConnections: [{ providerId: 'openai', authenticated: true }],
  overrides: [],
};

describe('chat runtime policy', () => {
  it('summarizes runtime profile evidence as a reusable domain value object', () => {
    const source = {
      ...profile,
      assignedWorkAreaIds: ['front', 'docs'],
      overrides: [{ agentRole: 'frontend' }],
      modelConnections: [
        { providerId: 'openai', authenticated: true },
        { providerId: 'anthropic', authenticated: false },
        { providerId: 'codex', authenticated: true },
      ],
    };
    const summary = RuntimeAgentProfileSummary.from(source);
    source.assignedWorkAreaIds.push('source-mutated');
    const snapshot = summary.snapshot();
    (snapshot.assignedWorkAreaIds as string[]).push('snapshot-mutated');

    expect(summary.authenticatedModelCount()).toBe(2);
    expect(summary.overrideCount()).toBe(1);
    expect(summary.assignedWorkAreaIds()).toEqual(['front', 'docs']);
    expect(summary.workAreaLabel()).toBe('front, docs');
    expect(summary.manifestEntry()).toEqual({
      activeTeamId: 'product',
      activeProjectId: 'workspace',
      assignedWorkAreaIds: ['front', 'docs'],
      overrideCount: 1,
      authenticatedModelCount: 2,
    });
    expect(summary.runtimeProfileLoadedText()).toContain('개인 override 1개, 인증 모델 2개');
    expect(RuntimeAgentProfileSummary.from(undefined).manifestEntry()).toBeUndefined();
    expect(RuntimeAgentProfileSummary.from(undefined).runtimeProfileLoadedText()).toBe(
      '개인 에이전트 런타임 프로필을 찾지 못해 Team/Preset API 설정만 기준으로 실행합니다.',
    );
  });

  it('expresses runtime profile work areas and authenticated model connections as read materials', () => {
    const workAreas = RuntimeAgentProfileWorkAreas.from(['front', 'docs']);
    const emptyWorkAreas = RuntimeAgentProfileWorkAreas.from();
    const modelConnections = RuntimeAgentProfileModelConnections.from([
      { authenticated: true },
      { authenticated: false },
      { authenticated: true },
    ]);
    const workAreaIds = workAreas.assignedWorkAreaIds() as string[];
    workAreaIds.push('mutated');

    expect(workAreas.assignedWorkAreaIds()).toEqual(['front', 'docs']);
    expect(workAreas.label()).toBe('front, docs');
    expect(emptyWorkAreas.label()).toBe('없음');
    expect(modelConnections.authenticatedCount()).toBe(2);
  });

  it('provider auth aliases preserve product-facing provider names', () => {
    const aliases = ModelProviderAuthenticationAliases.forProvider('codex');
    const aliasSnapshot = aliases.aliases() as string[];
    aliasSnapshot.push('mutated');

    expect(authAliasesForModelProvider('claude')).toEqual(['claude', 'anthropic']);
    expect(authAliasesForModelProvider('codex')).toEqual(['codex', 'openai']);
    expect(authAliasesForModelProvider('custom')).toEqual(['custom']);
    expect(aliases.aliases()).toEqual(['codex', 'openai']);
    expect(aliases.includes('openai')).toBe(true);
    expect(aliases.includes('anthropic')).toBe(false);
  });

  it('normalizes interactive tool policy without enabling native provider tools', () => {
    expect(resolveChatRuntimeToolPolicy({
      executionProfile: 'loosePersonal',
      webSearch: 'disabled',
      browserFetch: 'disabled',
      fileRead: 'disabled',
      shellCommand: 'disabled',
      workspaceEdit: 'disabled',
      providerNativeTools: 'allowed',
      approvedRoots: ['/workspace'],
    }, '/workspace/app')).toMatchObject({
      executionProfile: 'loosePersonal',
      webSearch: 'allowed',
      browserFetch: 'allowed',
      fileRead: 'disabled',
      workspaceEdit: 'disabled',
      providerNativeTools: 'disabled',
      approvedRoots: ['/workspace', '/workspace/app'],
    });
  });

  it('expresses approved runtime roots as normalized read material', () => {
    const roots = ChatRuntimeApprovedRoots.from(
      '/workspace',
      ' /workspace/app ',
      '',
      undefined,
      '/workspace',
    );
    const firstRead = roots.roots() as string[];
    firstRead.push('/mutated');

    expect(roots.roots()).toEqual(['/workspace', '/workspace/app']);
  });

  it('selects the assigned agent and relevant workflow flows for a routed request', () => {
    const claim = selectRuntimeAgentClaim('workspace_edit_plan', 'React 화면 리뷰와 수정 계획을 작성해줘', {
      entries: [
        { agent: { id: 'backend', name: 'Backend Agent', scope: ['back'] } },
        { agent: { id: 'frontend', name: 'Frontend Agent', scope: ['front'] } },
      ],
      declarations: [
        { id: 'front-review', fromAgentId: 'frontend', toAgentId: 'review', spec: { trigger: 'review' } },
        { id: 'disabled', fromAgentId: 'frontend', toAgentId: 'review', spec: { autoRoute: false, trigger: 'review' } },
      ],
    }, profile);

    expect(claim.agent?.agent.id).toBe('frontend');
    expect(claim.workAreaIds).toEqual(['front']);
    expect(claim.flowIds).toEqual(['orchestrator-dynamic', 'front-review']);
    expect(claim.primaryFlowId).toBe('front-review');
  });

  it('expresses work area assignment and agent scope coverage as reusable materials', () => {
    const assignedIntersection = ChatRuntimeWorkAreaAssignment.from({
      requested: ['front', 'back'],
      assigned: ['front'],
    });
    const assignedWithoutIntersection = ChatRuntimeWorkAreaAssignment.from({
      requested: ['front', 'back'],
      assigned: ['docs'],
    });
    const unassigned = ChatRuntimeWorkAreaAssignment.from({
      requested: ['front'],
    });
    const coverage = ChatRuntimeAgentScopeCoverage.from({
      agent: {
        id: 'frontend',
        scope: ['front'],
      },
    });

    expect(assignedIntersection.effectiveWorkAreas()).toEqual(['front']);
    expect(assignedWithoutIntersection.effectiveWorkAreas()).toEqual(['front', 'back']);
    expect(unassigned.effectiveWorkAreas()).toEqual(['front']);
    expect(coverage.matches(['front'])).toBe(true);
    expect(coverage.matches(['back'])).toBe(false);
    expect(coverage.matches([])).toBe(true);
    expect(coverage.hasAssignedCoverage(['front'])).toBe(true);
    expect(coverage.hasAssignedCoverage(['docs'])).toBe(false);
  });

  it('expresses workflow flow selection as reusable routing material', () => {
    const selection = ChatRuntimeWorkflowFlowSelection.from({
      claimedAgentId: 'frontend',
      declarations: [
        { id: 'front-review', fromAgentId: 'frontend', toAgentId: 'review' },
        { id: 'front-review', fromAgentId: 'frontend', toAgentId: 'review' },
        { id: 'disabled', fromAgentId: 'frontend', spec: { autoRoute: false } },
        { id: 'backend-review', fromAgentId: 'backend', toAgentId: 'review' },
      ],
    });
    const unclaimedSelection = ChatRuntimeWorkflowFlowSelection.from({
      declarations: [
        { id: 'front-review', fromAgentId: 'frontend', toAgentId: 'review' },
      ],
    });

    expect(selection.declarationFlowIds()).toEqual(['front-review']);
    expect(selection.runtimeFlowIds()).toEqual(['orchestrator-dynamic', 'front-review']);
    expect(selection.primaryFlowId()).toBe('front-review');
    expect(unclaimedSelection.declarationFlowIds()).toEqual([]);
    expect(unclaimedSelection.runtimeFlowIds()).toEqual(['orchestrator-dynamic']);
    expect(unclaimedSelection.primaryFlowId()).toBe('orchestrator-dynamic');
  });
});
