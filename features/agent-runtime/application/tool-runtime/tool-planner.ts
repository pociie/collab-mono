import type { WorkflowAIChatMessage } from '../ports/outbound/workflow-ai-client.js';
import type { AgentToolPlan, AgentToolPlanItem } from './tool-runtime.js';
import { resolveAgentToolPolicy } from './tool-policy.js';
import type { WorkflowAIToolPolicy } from '../ports/outbound/workflow-ai-client.js';

const BROWSER_FETCH_HOST_PATTERNS = [
  /(^|\.)weather\.naver\.com$/i,
  /(^|\.)notion\.site$/i,
  /(^|\.)notion\.so$/i,
  /(^|\.)figma\.com$/i,
];

function lastUserMessage(messages: readonly WorkflowAIChatMessage[]): string {
  return [...messages].reverse().find(message => message.role === 'user')?.content ?? '';
}

function urlsIn(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s<>)"'`]+/g) ?? [];
  return [...new Set(matches.map(value => value.replace(/[.,;!?]+$/, '')))];
}

function impliedUrls(text: string): string[] {
  const urls = urlsIn(text);
  if (/weather\.naver\.com|네이버\s*날씨|날씨\.naver/i.test(text)) {
    urls.push('https://weather.naver.com/');
  }
  return [...new Set(urls)];
}

function safeGetUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function browserFetchRequested(text: string): boolean {
  return /브라우저|렌더링|동적\s*페이지|자바스크립트|javascript|js\s*렌더/i.test(text);
}

function browserFetchUsefulFor(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return BROWSER_FETCH_HOST_PATTERNS.some(pattern => pattern.test(host));
  } catch {
    return false;
  }
}

export function planAgentTools(input: {
  readonly messages: readonly WorkflowAIChatMessage[];
  readonly toolPolicy?: WorkflowAIToolPolicy;
}): AgentToolPlan {
  const policy = resolveAgentToolPolicy(input.toolPolicy);
  const request = lastUserMessage(input.messages);
  const urls = impliedUrls(request).filter(safeGetUrl).slice(0, 3);
  const items: AgentToolPlanItem[] = policy.webSearch === 'allowed'
    ? urls.map(url => ({
        capability: 'web.fetch' as const,
        target: url,
        reason: '사용자 요청에 공개 웹 URL 또는 웹 조회 의도가 포함되어 있습니다.',
      }))
    : [];

  if (policy.browserFetch === 'allowed') {
    for (const url of urls) {
      if (browserFetchRequested(request) || browserFetchUsefulFor(url)) {
        items.push({
          capability: 'browser.fetch',
          target: url,
          reason: '브라우저 렌더링이 필요한 URL이거나 사용자가 브라우저 기반 조회를 요청했습니다.',
        });
      }
    }
  }

  return { items };
}
