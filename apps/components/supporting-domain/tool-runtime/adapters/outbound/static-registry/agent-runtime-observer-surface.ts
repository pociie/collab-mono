import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';

export const agentRuntimeObserverSurface: ToolSurfaceDescriptor = {
  id: 'agent-runtime-observer',
  appId: 'agent-runtime-observer',
  label: 'Agent Runtime Observer',
  description: '런타임 모듈 우선순위와 리팩터링 신호를 확인하는 관찰 도구입니다.',
  service: 'tools/agent-runtime-observer',
  urlEnvKey: 'VITE_AGENT_RUNTIME_OBSERVER_URL',
  providedServices: [
    {
      id: 'chat-gateway-rsc',
      label: 'Chat Gateway RSC',
      service: 'apps/components/chat-gateway',
      required: false,
      capabilities: ['rsc'],
      urlEnvKey: 'VITE_CHAT_GATEWAY_RSC_URL',
      urlFallback: 'http://127.0.0.1:13001',
      rscPath: '/chat.rsc',
      devProcess: 'chat-rsc',
    },
  ],
  providedInterfaces: [
    {
      id: 'agent-runtime-observer-preview-host',
      label: 'Live preview host',
      capability: 'design-preview-host',
    },
    {
      id: 'agent-runtime-observer-selectable-elements',
      label: '요소 선택',
      capability: 'selectable-elements',
    },
    {
      id: 'agent-runtime-observer-preview-apply',
      label: '미리보기 변경 적용',
      capability: 'preview-operation-apply',
    },
    {
      id: 'agent-runtime-observer-editable-model',
      label: '편집 가능한 디자인 모델',
      capability: 'editable-design-model',
    },
    {
      id: 'agent-runtime-observer-source-approval',
      label: '소스 적용 승인',
      capability: 'source-apply-approval',
    },
  ],
};
