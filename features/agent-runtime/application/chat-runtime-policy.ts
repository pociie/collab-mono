import type { AgentRuntimeUserProfile } from './runtime-agent-profile.js';
import type { WorkflowAIToolPolicy } from './ports/outbound/workflow-ai-client.js';

export type ChatRuntimeRoute = 'status_query' | 'workspace_edit_plan' | 'model_response';

export type ChatRuntimeAgentEntry = {
  readonly agent: {
    readonly id: string;
    readonly name?: string;
    readonly scope: readonly string[];
  };
};

export type ChatRuntimeWorkflowDeclaration = {
  readonly id: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly spec?: {
    readonly autoRoute?: boolean;
    readonly trigger?: string;
  };
};

export type ChatRuntimeTeamSettings = {
  readonly entries: readonly ChatRuntimeAgentEntry[];
  readonly declarations: readonly ChatRuntimeWorkflowDeclaration[];
};

export type ChatRuntimeAgentClaim<TAgentEntry extends ChatRuntimeAgentEntry = ChatRuntimeAgentEntry> = {
  readonly agent?: TAgentEntry;
  readonly workAreaIds: readonly string[];
  readonly flowIds: readonly string[];
  readonly primaryFlowId: string;
  readonly reason: string;
};

export const DYNAMIC_CHAT_RUNTIME_FLOW_ID = 'orchestrator-dynamic';

export const DEFAULT_CHAT_RUNTIME_TOOL_POLICY: WorkflowAIToolPolicy = {
  executionProfile: 'guided',
  webSearch: 'allowed',
  browserFetch: 'allowed',
  fileRead: 'workspaceOnly',
  shellCommand: 'disabled',
  workspaceEdit: 'proposalOnly',
  providerNativeTools: 'disabled',
};

function compactRoots(...roots: Array<string | undefined>): string[] {
  return [...new Set(roots.map(root => root?.trim()).filter((root): root is string => Boolean(root)))];
}

export function authAliasesForModelProvider(providerId: string | undefined): readonly string[] {
  if (!providerId) return [];
  if (providerId === 'claude') return ['claude', 'anthropic'];
  if (providerId === 'codex') return ['codex', 'openai'];
  if (providerId === 'ollama') return ['ollama', 'ollama-local'];
  return [providerId];
}

export function resolveChatRuntimeToolPolicy(
  base: WorkflowAIToolPolicy | undefined,
  workspacePath: string | undefined,
): WorkflowAIToolPolicy {
  const approvedRoots = compactRoots(...(base?.approvedRoots ?? []), workspacePath);
  return {
    ...DEFAULT_CHAT_RUNTIME_TOOL_POLICY,
    ...base,
    webSearch: 'allowed',
    browserFetch: 'allowed',
    approvedRoots,
    providerNativeTools: 'disabled',
  };
}

export function inferRequestedWorkAreas(route: ChatRuntimeRoute, content: string): string[] {
  const text = content.toLowerCase();
  const areas: string[] = [];
  if (/문서|prd|스펙|spec|요구사항|계획|기획|설명|docs?|readme/.test(text)) areas.push('plan', 'doc');
  if (/디자인|ui|ux|화면|스타일|css|레이아웃|시안/.test(text)) areas.push('design', 'front');
  if (/frontend|프론트|react|tsx|component|컴포넌트|브라우저/.test(text)) areas.push('front');
  if (/backend|백엔드|api|nestjs|service|controller|database|db|schema/.test(text)) areas.push('back');
  if (/ai|agent|모델|추론|데이터|분석|embedding|vector/.test(text)) areas.push('data');
  if (/ci|cd|배포|docker|infra|devops|pipeline|빌드|캐시/.test(text)) areas.push('devops');
  if (/리뷰|검토|review|테스트|test|검증|품질/.test(text)) areas.push('review');
  if (route === 'workspace_edit_plan') areas.push('front', 'back');
  if (route === 'status_query') areas.push('plan');
  return [...new Set(areas)];
}

function agentMatchesWorkArea(entry: ChatRuntimeAgentEntry, workAreaIds: readonly string[]): boolean {
  if (workAreaIds.length === 0) return true;
  return entry.agent.scope.some(scope => workAreaIds.includes(scope));
}

function selectClaimedAgent<TAgentEntry extends ChatRuntimeAgentEntry>(
  entries: readonly TAgentEntry[],
  workAreaIds: readonly string[],
  profile: AgentRuntimeUserProfile | undefined,
): TAgentEntry | undefined {
  if (entries.length === 0) return undefined;
  const assigned = new Set(profile?.assignedWorkAreaIds ?? []);
  const candidates = entries.filter(entry => agentMatchesWorkArea(entry, workAreaIds));
  return candidates.find(entry => entry.agent.scope.some(scope => assigned.has(scope)))
    ?? candidates[0]
    ?? entries[0];
}

function selectDeclarationFlows(
  declarations: readonly ChatRuntimeWorkflowDeclaration[],
  claimedAgentId: string | undefined,
  content: string,
): string[] {
  const enabled = declarations.filter(declaration => declaration.spec?.autoRoute !== false);
  const claimed = claimedAgentId
    ? enabled.filter(declaration => (
      declaration.fromAgentId === claimedAgentId || declaration.toAgentId === claimedAgentId
    ))
    : [];
  const review = /리뷰|review|검토|테스트|test|검증|품질/.test(content)
    ? enabled.filter(declaration => /review|검토|리뷰/i.test(`${declaration.id} ${declaration.toAgentId} ${declaration.spec?.trigger ?? ''}`))
    : [];
  return [...new Set([...claimed, ...review].map(declaration => declaration.id))];
}

export function selectRuntimeAgentClaim<TAgentEntry extends ChatRuntimeAgentEntry>(
  route: ChatRuntimeRoute,
  content: string,
  settings: {
    readonly entries: readonly TAgentEntry[];
    readonly declarations: readonly ChatRuntimeWorkflowDeclaration[];
  },
  profile: AgentRuntimeUserProfile | undefined,
): ChatRuntimeAgentClaim<TAgentEntry> {
  const requested = inferRequestedWorkAreas(route, content);
  const assigned = profile?.assignedWorkAreaIds ?? [];
  const workAreaIds = assigned.length > 0
    ? requested.filter(area => assigned.includes(area))
    : requested;
  const effectiveAreas = workAreaIds.length > 0 ? workAreaIds : requested;
  const agent = selectClaimedAgent(settings.entries, effectiveAreas, profile);
  const declarationFlows = selectDeclarationFlows(settings.declarations, agent?.agent.id, content);
  const flowIds = [...new Set([DYNAMIC_CHAT_RUNTIME_FLOW_ID, ...declarationFlows])];
  const primaryFlowId = declarationFlows[0] ?? DYNAMIC_CHAT_RUNTIME_FLOW_ID;
  const reason = agent
    ? `${agent.agent.name ?? agent.agent.id}가 ${effectiveAreas.length ? effectiveAreas.join(', ') : '일반'} 범주를 담당합니다.`
    : '설정된 팀 agent가 없어 Dynamic Agent로 처리합니다.';
  return { agent, workAreaIds: effectiveAreas, flowIds, primaryFlowId, reason };
}

export function summarizeAgentRuntimeProfile(profile: AgentRuntimeUserProfile | undefined): string {
  if (!profile) return '개인 에이전트 런타임 프로필을 찾지 못해 Team/Preset API 설정만 기준으로 실행합니다.';
  const authenticated = profile.modelConnections.filter(entry => entry.authenticated).length;
  const workAreas = profile.assignedWorkAreaIds.length > 0
    ? profile.assignedWorkAreaIds.join(', ')
    : '없음';
  return [
    '개인 에이전트 런타임 프로필을 로드했습니다.',
    `활성 팀/프로젝트: ${profile.activeTeamId || '미지정'} / ${profile.activeProjectId || '미지정'}.`,
    `담당 범주: ${workAreas}.`,
    `개인 override ${profile.overrides.length}개, 인증 모델 ${authenticated}개를 참고합니다.`,
  ].join(' ');
}
