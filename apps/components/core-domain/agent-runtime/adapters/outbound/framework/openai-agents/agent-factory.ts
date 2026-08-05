import { Agent } from '@openai/agents';
import type { MCPServerStdio, MCPServerStreamableHttp, Handoff, OutputGuardrail, TextOutput } from '@openai/agents';
import type { AgentDefinition } from '../../../../domain/agent-definition/agent-definition.js';
import type { WorkArea } from '../../../../domain/preset/work-area.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../../../application/runtime-filesystem-sandbox.js';
import {
  ProviderHostEnforcementError,
  requireEmptyProviderHostMcpNames,
  requireProviderHostReady,
} from '../../../../application/model-execution/provider-host-enforcement.js';
import {
  StrictProviderHostMechanismAttestation,
  type ProviderHostMechanismAttestation,
} from '../../model-execution/provider-host-mechanism-attestation.js';
import type { AgentRuntimeContext } from './types.js';

export type WorkScopeContext = {
  workAreaId: string;
  guidance: string;
};

type OpenAIAgentFactory = (
  config: ConstructorParameters<typeof Agent<AgentRuntimeContext>>[0],
) => Agent<AgentRuntimeContext>;

const defaultOpenAIAgentFactory: OpenAIAgentFactory = config =>
  new Agent<AgentRuntimeContext>(config);

function failOpenAIRegistration(
  reason: 'provider_host_allowlist_nonempty' | 'provider_host_registration_unverifiable',
): never {
  throw new ProviderHostEnforcementError('openai_agents_sdk', reason);
}

function requireOwnEmptyArray(
  owner: object,
  key: 'tools' | 'mcpServers',
): void {
  try {
    const descriptor = Reflect.getOwnPropertyDescriptor(owner, key);
    if (!descriptor || !('value' in descriptor) || !Array.isArray(descriptor.value)) {
      failOpenAIRegistration('provider_host_registration_unverifiable');
    }
    const length = Reflect.getOwnPropertyDescriptor(descriptor.value, 'length');
    if (!length || !('value' in length) || typeof length.value !== 'number') {
      failOpenAIRegistration('provider_host_registration_unverifiable');
    }
    if (length.value !== 0) {
      failOpenAIRegistration('provider_host_allowlist_nonempty');
    }
  } catch (error) {
    if (error instanceof ProviderHostEnforcementError) throw error;
    failOpenAIRegistration('provider_host_registration_unverifiable');
  }
}

function requireOpenAIEmptyRegistration(agent: Agent<AgentRuntimeContext>): void {
  requireOwnEmptyArray(agent, 'tools');
  requireOwnEmptyArray(agent, 'mcpServers');
}

function ownString(agent: Agent<AgentRuntimeContext>, key: 'instructions'): string {
  try {
    const descriptor = Reflect.getOwnPropertyDescriptor(agent, key);
    if (
      !descriptor ||
      !('value' in descriptor) ||
      typeof descriptor.value !== 'string'
    ) {
      failOpenAIRegistration('provider_host_registration_unverifiable');
    }
    return descriptor.value;
  } catch (error) {
    if (error instanceof ProviderHostEnforcementError) throw error;
    failOpenAIRegistration('provider_host_registration_unverifiable');
  }
}

function cloneWithEmptyRegistration(
  base: Agent<AgentRuntimeContext>,
  config: Parameters<Agent<AgentRuntimeContext>['clone']>[0],
  attestation: ProviderHostMechanismAttestation,
): Agent<AgentRuntimeContext> {
  requireOpenAIEmptyRegistration(base);
  requireProviderHostReady(
    attestation.attestOpenAIAgents(),
    'openai_agents_sdk',
  );
  try {
    const clone = base.clone({
      ...config,
      tools: [],
      mcpServers: [],
    });
    requireOpenAIEmptyRegistration(clone);
    return clone;
  } catch (error) {
    if (error instanceof ProviderHostEnforcementError) throw error;
    failOpenAIRegistration('provider_host_registration_unverifiable');
  }
}

// 1단계: AgentDefinition → 기본 SDK Agent (model, mcpServers 상류 주입)
export const createBaseAgent = (
  def: AgentDefinition,
  model: string,
  mcpServers: (MCPServerStdio | MCPServerStreamableHttp)[],
  agentFactory: OpenAIAgentFactory = defaultOpenAIAgentFactory,
  attestation: ProviderHostMechanismAttestation =
    new StrictProviderHostMechanismAttestation(),
): Agent<AgentRuntimeContext> => {
  requireEmptyProviderHostMcpNames('openai_mcp', mcpServers);
  requireProviderHostReady(
    attestation.attestOpenAIAgents(),
    'openai_agents_sdk',
  );
  let agent: Agent<AgentRuntimeContext>;
  try {
    agent = agentFactory({
      name: def.name,
      instructions: def.instructions || `You are ${def.name}. ${def.role}`,
      model,
      tools: [],
      mcpServers: [],
      handoffDescription: def.role,
    });
  } catch {
    failOpenAIRegistration('provider_host_registration_unverifiable');
  }
  requireOpenAIEmptyRegistration(agent);
  return agent;
};

// 2단계: 현재 미션 WorkArea scope 적용 — instructions에 도메인 지침 추가
export const withWorkScope = (
  base: Agent<AgentRuntimeContext>,
  scope: WorkScopeContext,
  attestation: ProviderHostMechanismAttestation =
    new StrictProviderHostMechanismAttestation(),
): Agent<AgentRuntimeContext> => {
  requireOpenAIEmptyRegistration(base);
  return cloneWithEmptyRegistration(base, {
    instructions: `${ownString(base, 'instructions')}\n\n${scope.guidance}`,
  }, attestation);
};

// 3단계: WorkflowDeclaration 기반 handoff() + QualityGate 주입
export const withHandoffs = (
  base: Agent<AgentRuntimeContext>,
  handoffs: Handoff<AgentRuntimeContext, TextOutput>[],
  outputGuardrails?: OutputGuardrail<TextOutput, AgentRuntimeContext>[],
  attestation: ProviderHostMechanismAttestation =
    new StrictProviderHostMechanismAttestation(),
): Agent<AgentRuntimeContext> =>
  cloneWithEmptyRegistration(base, {
    handoffs,
    ...(outputGuardrails ? { outputGuardrails } : {}),
  }, attestation);

// WorkArea[] → WorkScopeContext 생성 헬퍼
export const buildWorkScopeContext = (
  areas: WorkArea[],
  sandbox?: RuntimeFilesystemSandboxPolicy,
): WorkScopeContext => {
  const labels = areas.map(a => a.label).join(', ');
  const ids    = areas.map(a => a.id).join(', ');
  const workspaceMount = sandbox?.mounts.find(mount => mount.kind === 'workspace');
  const writableMounts = sandbox?.mounts
    .filter(mount => mount.access === 'agent_write')
    .map(mount => `${mount.kind}: ${mount.root}`)
    .join(', ');
  const runtimeMounts = sandbox?.mounts
    .filter(mount => mount.kind === 'artifact' || mount.kind === 'session' || mount.kind === 'temp')
    .map(mount => `${mount.kind} (${mount.access}): ${mount.root}`)
    .join(', ');
  const fileGuidance = sandbox
    ? [
        `Workspace mount: ${workspaceMount?.root ?? sandbox.workspaceRoot ?? '(none)'}.`,
        `Writable mounts: ${writableMounts || '(none; propose changes only)'}.`,
        `Runtime mounts: ${runtimeMounts || '(none)'}.`,
        'Use SDK-native file, patch, and shell tools only within mounts that match the operation.',
      ].join(' ')
    : 'Use the current runtime work scope for file reads and edits.';
  return {
    workAreaId: ids,
    guidance: `Current work areas: ${labels || '(none)'}. Work area ids: ${ids || '(none)'}. ${fileGuidance}`,
  };
};
