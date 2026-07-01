import { describe, expect, it } from 'vitest';
import {
  PromptRoute,
} from '../index.js';

describe('PromptRoute', () => {
  it('keeps workspace edit as a workspace runtime route and context intent', () => {
    const route = PromptRoute.fromConversationRoute('workspace_edit_plan');

    expect(route.runtimeRoute()).toBe('workspace_edit_plan');
    expect(route.contextIntent()).toBe('workspace_edit');
    expect(route.label()).toBe('워크스페이스 파일 작성');
    expect(route.answerTarget().kind).toBe('workspace_edit_approval');
  });

  it('keeps status query as a read-only runtime route', () => {
    const route = PromptRoute.fromConversationRoute('status_query');

    expect(route.runtimeRoute()).toBe('status_query');
    expect(route.contextIntent()).toBe('status_query');
    expect(route.label()).toBe('작업 상태 보고');
    expect(route.answerTarget().kind).toBe('status_report');
  });

  it('maps non-runtime-specific conversation routes to model response execution', () => {
    const route = PromptRoute.fromConversationRoute('context_request');

    expect(route.runtimeRoute()).toBe('model_response');
    expect(route.contextIntent()).toBe('model_response');
    expect(route.label()).toBe('컨텍스트 보강 요청');
    expect(route.answerTarget().kind).toBe('model_reply');
  });
});
