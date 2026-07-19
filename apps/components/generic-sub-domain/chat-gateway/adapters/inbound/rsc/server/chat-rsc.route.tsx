import type { ReactNode } from 'react';
import { renderToReadableStream } from '@vitejs/plugin-rsc/rsc';
import {
  ApprovalCard,
  CoordinationCard,
  RunStatusCard,
  TraceTimelineCard,
  WorkflowModificationCard,
} from './chat-rsc-components.js';

export interface ChatRscRouteOptions {
  readonly routePath: string;
}

export async function handleChatRscRoute(
  url: URL,
  options: ChatRscRouteOptions,
): Promise<Response> {
  if (url.pathname !== options.routePath) {
    return new Response('Chat RSC route not found', { status: 404 });
  }

  const node = renderChatRscView(url.searchParams);
  const stream = renderToReadableStream(node);

  return new Response(stream, {
    headers: { 'content-type': 'text/x-component;charset=utf-8' },
  });
}

function renderChatRscView(params: URLSearchParams): ReactNode {
  const view = params.get('view');
  if (view === 'run-status') return <RunStatusCard params={params} />;
  if (view === 'trace-timeline') return <TraceTimelineCard params={params} />;
  if (view === 'approval') return <ApprovalCard params={params} />;
  if (view === 'coordination') return <CoordinationCard params={params} />;
  if (view === 'workflow-modification') return <WorkflowModificationCard params={params} />;

  return (
    <RunStatusCard params={params} />
  );
}
