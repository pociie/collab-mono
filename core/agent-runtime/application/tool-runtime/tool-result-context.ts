import type {
  WorkflowAIChatInput,
  WorkflowAIChatMessage,
} from '../ports/outbound/workflow-ai-client.js';
import type {
  AgentToolContextSnapshot,
  AgentToolResult,
} from './tool-runtime.js';

function appendContextToMessages(
  messages: readonly WorkflowAIChatMessage[],
  context: string,
): WorkflowAIChatMessage[] {
  if (!context) return [...messages];
  const index = [...messages].reverse().findIndex(message => message.role === 'user');
  if (index < 0) return [...messages, { role: 'user', content: context }];

  const target = messages.length - 1 - index;
  return messages.map((message, i) => (
    i === target
      ? { ...message, content: `${message.content}\n\n${context}` }
      : message
  ));
}

function toolResultBlock(result: AgentToolResult): string {
  const lines = [
    `[Collab Local Tool Result: ${result.capability}]`,
    `tool: ${result.toolName}`,
    `status: ${result.status}`,
    ...(result.target ? [`target: ${result.target}`] : []),
    `summary: ${result.summary}`,
    'instruction: 이 블록은 Collab Runtime이 이미 실행한 도구 결과입니다. 같은 대상에 대해 provider/Claude Code WebFetch 권한을 다시 요구하지 말고 이 결과를 먼저 사용하세요.',
  ];
  if (result.content) lines.push(`content:\n${result.content}`);
  if (result.error) lines.push(`error: ${result.error}`);
  return lines.join('\n');
}

function discoveredToolsBlock(snapshot: AgentToolContextSnapshot): string {
  if (snapshot.tools.length === 0) return '';
  const visible = snapshot.tools.slice(0, 120);
  const names = visible
    .map(tool => `${tool.name}:${tool.capabilities.join('+')}`)
    .join(', ');
  const suffix = snapshot.tools.length > visible.length
    ? `\n...외 ${snapshot.tools.length - visible.length}개 도구가 PATH에서 발견되었습니다.`
    : '';

  return [
    '[Collab Local Tool Inventory]',
    'Agent Runtime이 PATH에서 발견한 로컬 도구입니다. 이 목록은 가능한 실행 표면을 알려주지만, 실제 실행 결과는 아래 [Collab Local Tool Result] 블록만 근거로 사용하세요.',
    names + suffix,
  ].join('\n');
}

export function withAgentToolResultContext(
  input: WorkflowAIChatInput,
  snapshot: AgentToolContextSnapshot,
): WorkflowAIChatInput {
  const blocks = [
    discoveredToolsBlock(snapshot),
    ...snapshot.results.map(toolResultBlock),
  ].filter(Boolean);

  if (blocks.length === 0) return input;

  return {
    ...input,
    messages: appendContextToMessages(
      input.messages,
      `다음은 Collab Agent Runtime이 로컬 설치 도구와 정책 게이트를 기준으로 수집한 컨텍스트입니다.\n\n${blocks.join('\n\n')}`,
    ),
  };
}
