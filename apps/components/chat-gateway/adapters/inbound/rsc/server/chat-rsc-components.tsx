import type { CSSProperties, ReactNode } from 'react';

export interface ChatRscCardProps {
  readonly title: string;
  readonly summary: string;
  readonly status?: string;
  readonly meta?: readonly { readonly label: string; readonly value: string | number | undefined }[];
  readonly tone?: 'neutral' | 'info' | 'warn' | 'danger' | 'good';
  readonly children?: ReactNode;
}

const toneColor = {
  neutral: '#64748b',
  info: '#2563eb',
  warn: '#d97706',
  danger: '#dc2626',
  good: '#16a34a',
} as const;

export function ChatRscCard({
  title,
  summary,
  status,
  meta = [],
  tone = 'neutral',
  children,
}: ChatRscCardProps) {
  return (
    <article style={cardStyle(tone)} data-chat-rsc-kind={title}>
      <header style={headerStyle}>
        <div>
          <strong style={titleStyle}>{title}</strong>
          <p style={summaryStyle}>{summary}</p>
        </div>
        {status ? <span style={badgeStyle(tone)}>{status}</span> : null}
      </header>
      {meta.length > 0 ? (
        <dl style={metaStyle}>
          {meta.map(item => (
            <div key={item.label} style={metaItemStyle}>
              <dt>{item.label}</dt>
              <dd>{item.value ?? '-'}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {children}
    </article>
  );
}

export function RunStatusCard({ params }: { params: URLSearchParams }) {
  const status = params.get('status') ?? 'idle';
  const active = numberParam(params, 'active');
  const completed = numberParam(params, 'completed');
  const failed = numberParam(params, 'failed');
  const approvals = numberParam(params, 'approvals');
  const coordinations = numberParam(params, 'coordinations');
  const waiting = approvals + coordinations;

  return (
    <ChatRscCard
      title="Run status"
      summary={waiting > 0 ? `${waiting} decision gates waiting` : `${active} active runs`}
      status={status}
      tone={status === 'waiting' ? 'warn' : failed > 0 ? 'danger' : active > 0 ? 'info' : 'neutral'}
      meta={[
        { label: 'Active', value: active },
        { label: 'Completed', value: completed },
        { label: 'Failed', value: failed },
        { label: 'Approvals', value: approvals },
        { label: 'Coordinations', value: coordinations },
      ]}
    />
  );
}

export function TraceTimelineCard({ params }: { params: URLSearchParams }) {
  const traceCount = numberParam(params, 'traceCount');
  const latestType = params.get('latestType') ?? 'trace';
  const latestStatus = params.get('latestStatus') ?? 'collected';
  const latestSummary = params.get('latestSummary') ?? 'No runtime trace events yet';

  return (
    <ChatRscCard
      title="Trace timeline"
      summary={latestSummary}
      status={latestStatus}
      tone={latestStatus === 'failed' ? 'danger' : latestStatus === 'running' ? 'info' : 'neutral'}
      meta={[
        { label: 'Events', value: traceCount },
        { label: 'Latest', value: latestType },
      ]}
    />
  );
}

export function ApprovalCard({ params }: { params: URLSearchParams }) {
  const status = params.get('status') ?? 'pending';

  return (
    <ChatRscCard
      title={params.get('title') ?? 'Approval request'}
      summary={params.get('summary') ?? 'Approval is required before continuing'}
      status={status}
      tone={status === 'pending' ? 'warn' : status === 'approved' ? 'good' : 'danger'}
      meta={[
        { label: 'Action', value: params.get('action') ?? 'workspace_edit' },
        { label: 'Files', value: numberParam(params, 'files') },
        { label: 'Approval', value: params.get('approvalId') ?? '-' },
      ]}
    />
  );
}

export function CoordinationCard({ params }: { params: URLSearchParams }) {
  const status = params.get('status') ?? 'open';

  return (
    <ChatRscCard
      title={params.get('title') ?? 'Coordination request'}
      summary={params.get('summary') ?? 'Coordination is required before continuing'}
      status={status}
      tone={status === 'open' ? 'warn' : status === 'resolved' ? 'good' : 'neutral'}
      meta={[
        { label: 'Kind', value: params.get('kind') ?? 'coordination' },
        { label: 'Action', value: params.get('action') ?? '-' },
        { label: 'Responses', value: numberParam(params, 'responses') },
      ]}
    />
  );
}

export function WorkflowModificationCard({ params }: { params: URLSearchParams }) {
  return (
    <ChatRscCard
      title="Workflow modification"
      summary={params.get('summary') ?? 'Workflow modification proposal'}
      status={params.get('kind') ?? 'proposal'}
      tone="info"
    />
  );
}

function numberParam(params: URLSearchParams, key: string): number {
  const value = Number(params.get(key) ?? 0);
  return Number.isFinite(value) ? value : 0;
}

function cardStyle(tone: ChatRscCardProps['tone']): CSSProperties {
  return {
    border: '1px solid #d7dde8',
    borderLeft: `3px solid ${toneColor[tone ?? 'neutral']}`,
    borderRadius: 8,
    background: '#ffffff',
    boxShadow: '0 1px 2px rgba(15, 23, 42, 0.05)',
    padding: 12,
    color: '#111827',
  };
}

const headerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: 12,
};

const titleStyle: CSSProperties = {
  display: 'block',
  fontSize: 13,
  lineHeight: 1.35,
};

const summaryStyle: CSSProperties = {
  margin: '4px 0 0',
  color: '#475569',
  fontSize: 12,
  lineHeight: 1.45,
};

function badgeStyle(tone: ChatRscCardProps['tone']): CSSProperties {
  return {
    borderRadius: 999,
    border: `1px solid ${toneColor[tone ?? 'neutral']}`,
    color: toneColor[tone ?? 'neutral'],
    fontSize: 11,
    lineHeight: 1,
    padding: '5px 7px',
    whiteSpace: 'nowrap',
  };
}

const metaStyle: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(76px, 1fr))',
  gap: 8,
  margin: '10px 0 0',
};

const metaItemStyle: CSSProperties = {
  display: 'grid',
  gap: 2,
  margin: 0,
  fontSize: 11,
  color: '#64748b',
};
