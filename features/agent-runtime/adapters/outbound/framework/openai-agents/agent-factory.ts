import { Agent } from '@openai/agents';
import type { MCPServerStdio, MCPServerStreamableHttp, Handoff, OutputGuardrail, TextOutput } from '@openai/agents';
import type { AgentDefinition } from '../../../../domain/agent-definition/agent-definition.js';
import type { WorkArea } from '../../../../domain/preset/work-area.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../../../application/runtime-filesystem-sandbox.js';
import type { AgentRuntimeContext } from './types.js';

export type WorkScopeContext = {
  workAreaId: string;
  guidance: string;
};

// 1단계: AgentDefinition → 기본 SDK Agent (model, mcpServers 상류 주입)
export const createBaseAgent = (
  def: AgentDefinition,
  model: string,
  mcpServers: (MCPServerStdio | MCPServerStreamableHttp)[],
): Agent<AgentRuntimeContext> =>
  new Agent<AgentRuntimeContext>({
    name: def.name,
    instructions: def.instructions || `You are ${def.name}. ${def.role}`,
    model,
    mcpServers,
    handoffDescription: def.role,
  });

// 2단계: 현재 미션 WorkArea scope 적용 — instructions에 도메인 지침 추가
export const withWorkScope = (
  base: Agent<AgentRuntimeContext>,
  scope: WorkScopeContext,
): Agent<AgentRuntimeContext> =>
  base.clone({
    instructions: `${base.instructions}\n\n${scope.guidance}`,
  });

// 3단계: WorkflowDeclaration 기반 handoff() + QualityGate 주입
export const withHandoffs = (
  base: Agent<AgentRuntimeContext>,
  handoffs: Handoff<AgentRuntimeContext, TextOutput>[],
  outputGuardrails?: OutputGuardrail<TextOutput, AgentRuntimeContext>[],
): Agent<AgentRuntimeContext> =>
  base.clone({
    handoffs,
    ...(outputGuardrails ? { outputGuardrails } : {}),
  });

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
