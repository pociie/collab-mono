import { Suspense, use, useMemo } from 'react';
import type { ReactNode } from 'react';
import { createFromFetch } from '@vitejs/plugin-rsc/browser';
import type { ChatRenderableComponentDescriptor } from '../../observerModel';

const COMPONENT_ORDER: Record<string, number> = {
  'chat-run-status-card': 0,
  'chat-trace-timeline': 1,
  'chat-approval-card': 2,
  'chat-coordination-card': 3,
  'workflow-modification-proposal-card': 4,
};

export function ChatGatewayRscPanel({
  components,
}: {
  components: readonly ChatRenderableComponentDescriptor[];
}) {
  const slots = [...components]
    .sort((left, right) => (
      (COMPONENT_ORDER[left.kind] ?? 99) - (COMPONENT_ORDER[right.kind] ?? 99)
      || left.title.localeCompare(right.title)
    ))
    .slice(0, 5);

  if (slots.length === 0) return null;

  return (
    <section className="harness-rsc-panel" data-component="chat-gateway-rsc-panel" aria-label="Chat gateway RSC components">
      <div className="harness-feed-head">
        <span>RSC Components</span>
        <strong>{slots.length}</strong>
      </div>
      <div className="harness-rsc-grid">
        {slots.map(component => (
          <div key={`${component.id}:${component.revision}`} className="harness-rsc-slot">
            <span>{settingsScopeLabel(component)}</span>
            <Suspense fallback={<RscFallback title={component.title} />}>
              <ChatGatewayRscSlot component={component} />
            </Suspense>
          </div>
        ))}
      </div>
    </section>
  );
}

function settingsScopeLabel(component: ChatRenderableComponentDescriptor): string {
  const scope = component.settingsScope;
  return [
    scope?.source ?? 'gateway-default',
    scope?.providerId,
    scope?.model,
    scope?.reasoningEffort,
  ].filter(Boolean).join(' / ');
}

function ChatGatewayRscSlot({ component }: { component: ChatRenderableComponentDescriptor }) {
  const payload = useMemo(
    () => fetchRscPayload(component.endpoint),
    [component.endpoint, component.revision],
  );
  return use(payload);
}

function RscFallback({ title }: { title: string }) {
  return (
    <article className="harness-rsc-fallback">
      <span>{title}</span>
      <strong>Loading server component</strong>
    </article>
  );
}

async function fetchRscPayload(endpoint: string): Promise<ReactNode> {
  return await (createFromFetch(
    fetch(endpoint, { cache: 'no-store' }).then(response => {
      if (!response.ok) throw new Error(`Chat RSC ${response.status}: ${endpoint}`);
      return response;
    }),
  ) as Promise<ReactNode>);
}
