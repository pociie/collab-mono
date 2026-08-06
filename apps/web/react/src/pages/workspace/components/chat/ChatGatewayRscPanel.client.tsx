import type { ChatRenderableComponentDescriptorDto } from '@/lib/chat-client';
import { RemoteSlot, SlotBoundary } from '@/lib/rsc';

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
  components: Record<string, ChatRenderableComponentDescriptorDto>;
}) {
  const slots = Object.values(components)
    .sort(
      (left, right) =>
        (COMPONENT_ORDER[left.kind] ?? 99) - (COMPONENT_ORDER[right.kind] ?? 99) ||
        left.title.localeCompare(right.title),
    )
    .slice(0, 5);

  if (slots.length === 0) return null;

  return (
    <div style={panelStyle} aria-label="Chat gateway server-rendered components">
      {slots.map(component => (
        <SlotBoundary
          key={`${component.id}:${component.revision}`}
          slotId={component.id}
          loadingLabel={component.title}
          errorTitle="Chat component unavailable"
          resetKeys={[component.endpoint, component.revision]}
        >
          <RemoteSlot endpoint={component.endpoint} timeout={8_000} />
        </SlotBoundary>
      ))}
    </div>
  );
}

const panelStyle = {
  display: 'grid',
  gap: 8,
  margin: '8px 0',
} as const;
