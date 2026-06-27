import { describe, expect, it } from 'vitest';
import type { AgentRuntimeUserProfile } from '../application/runtime-agent-profile.js';
import {
  authAliasesForModelProvider,
  resolveChatRuntimeToolPolicy,
  selectRuntimeAgentClaim,
} from '../application/chat-runtime-policy.js';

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
  it('provider auth aliases preserve product-facing provider names', () => {
    expect(authAliasesForModelProvider('claude')).toEqual(['claude', 'anthropic']);
    expect(authAliasesForModelProvider('codex')).toEqual(['codex', 'openai']);
    expect(authAliasesForModelProvider('custom')).toEqual(['custom']);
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
});
