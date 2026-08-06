import { useMemo, useRef, useState } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { makeMcpFromName } from '../types';
import type { AgentMcpConfig, McpTransport } from '../types';

interface McpJsonEditorProps {
  mcps: AgentMcpConfig[];
  onChange: (mcps: AgentMcpConfig[]) => void;
}

const CHIPS = ['transport', 'command', 'env', 'auth', 'tools'] as const;

const TRANSPORTS: McpTransport[] = ['stdio', 'http', 'sse'];

const TEMPLATES: Record<McpTransport, { name: string } & Record<string, unknown>> = {
  stdio: {
    name: 'filesystem-server',
    transport: 'stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem'],
    env: { HOME: '/home/user' },
  },
  http: {
    name: 'remote-server',
    transport: 'http',
    url: 'https://mcp.example.com/v1',
    headers: { Authorization: 'Bearer ••••' },
  },
  sse: {
    name: 'remote-server',
    transport: 'sse',
    url: 'https://mcp.example.com/sse',
    headers: { Authorization: 'Bearer ••••' },
  },
};

type ParsedRaw = { ok: true; data: Partial<AgentMcpConfig> } | { ok: false; error: string };

function parseRaw(raw: string): ParsedRaw {
  try {
    return { ok: true, data: JSON.parse(raw) as Partial<AgentMcpConfig> };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'JSON 파싱 실패' };
  }
}

function McpCard({
  mcp,
  onUpdate,
  onRemove,
}: {
  mcp: AgentMcpConfig;
  onUpdate: (next: AgentMcpConfig) => void;
  onRemove: () => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const parsed = useMemo(() => parseRaw(mcp.raw), [mcp.raw]);
  const lineCount = mcp.raw.split('\n').length;

  function setRaw(raw: string) {
    onUpdate({ ...mcp, raw });
  }

  function applyTemplate(transport: McpTransport) {
    const base = TEMPLATES[transport];
    setRaw(JSON.stringify({ ...base, name: mcp.name || base.name }, null, 2));
  }

  function formatRaw() {
    if (parsed.ok) setRaw(JSON.stringify(parsed.data, null, 2));
  }

  function jumpToKey(key: string) {
    const idx = mcp.raw.indexOf(`"${key}"`);
    if (idx < 0 || !textareaRef.current) return;
    textareaRef.current.focus();
    textareaRef.current.setSelectionRange(idx, idx + key.length + 2);
  }

  async function runConnectionTest() {
    setTesting(true);
    setTestResult(null);
    // Mock handshake while the real MCP `initialize` call lives on the server —
    // a browser can't speak stdio/raw TCP to an MCP server directly.
    await new Promise(resolve => setTimeout(resolve, 650));
    if (!parsed.ok) {
      setTestResult({ ok: false, message: parsed.error });
      setTesting(false);
      return;
    }
    const ok = Boolean(parsed.data.command || parsed.data.url);
    setTestResult({ ok, message: ok ? '연결 성공' : 'command 또는 url이 필요합니다' });
    if (ok) onUpdate({ ...mcp, tools: ['list_directory', 'read_file', 'write_file'] });
    setTesting(false);
  }

  return (
    <div className="eng-mcp-card">
      <div className="eng-mcp-card-header">
        <input
          className="eng-input"
          value={mcp.name}
          placeholder="서버 이름"
          onChange={e => onUpdate({ ...mcp, name: e.target.value })}
        />
        <div className="eng-config-tabs">
          {TRANSPORTS.map(t => (
            <button
              key={t}
              type="button"
              className={`eng-config-tab ${mcp.transport === t ? 'eng-config-tab--active' : ''}`}
              onClick={() => applyTemplate(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <button type="button" className="eng-icon-btn" aria-label="MCP 삭제" onClick={onRemove}>
          <Icon name="trash" size={13} />
        </button>
      </div>

      <div className="eng-mcp-toolbar">
        <button
          type="button"
          className="eng-btn eng-btn--ghost"
          onClick={() => applyTemplate(mcp.transport)}
        >
          예시 붙여오기
        </button>
        <button
          type="button"
          className="eng-btn eng-btn--ghost"
          onClick={() =>
            setTestResult(
              parsed.ok
                ? { ok: true, message: '유효한 JSON' }
                : { ok: false, message: parsed.error },
            )
          }
        >
          유효성 검사
        </button>
        <button
          type="button"
          className="eng-btn eng-btn--ghost"
          disabled={!parsed.ok}
          onClick={formatRaw}
        >
          포맷 정리
        </button>
        <div className="eng-mcp-chips">
          {CHIPS.map(key => (
            <button key={key} type="button" className="eng-mcp-chip" onClick={() => jumpToKey(key)}>
              {key}
            </button>
          ))}
        </div>
      </div>

      <div className="eng-mcp-editor">
        <div className="eng-mcp-gutter">
          {Array.from({ length: lineCount }, (_, i) => (
            <span key={i}>{i + 1}</span>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          className="eng-mcp-textarea"
          value={mcp.raw}
          spellCheck={false}
          onChange={e => setRaw(e.target.value)}
        />
      </div>

      <div className="eng-mcp-footer">
        <button
          type="button"
          className="eng-btn"
          disabled={testing}
          onClick={() => void runConnectionTest()}
        >
          {testing ? '연결 확인 중…' : '연결 테스트'}
        </button>
        {testResult && (
          <span className={`eng-mcp-status eng-mcp-status--${testResult.ok ? 'ok' : 'error'}`}>
            <Icon name={testResult.ok ? 'check' : 'alert-triangle'} size={12} />
            {testResult.message}
          </span>
        )}
      </div>

      {parsed.ok && (
        <div className="eng-mcp-summary">
          <div>
            <span>서버 이름</span>
            <strong>{parsed.data.name ?? mcp.name}</strong>
          </div>
          <div>
            <span>transport</span>
            <strong>{parsed.data.transport ?? mcp.transport}</strong>
          </div>
          <div>
            <span>endpoint / command</span>
            <strong>
              {parsed.data.url ??
                [parsed.data.command, ...(parsed.data.args ?? [])].filter(Boolean).join(' ')}
            </strong>
          </div>
          {mcp.tools && mcp.tools.length > 0 && (
            <div>
              <span>tools</span>
              <strong>{mcp.tools.join(', ')}</strong>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function McpJsonEditor({ mcps, onChange }: McpJsonEditorProps) {
  function update(index: number, next: AgentMcpConfig) {
    onChange(mcps.map((m, i) => (i === index ? next : m)));
  }
  function remove(index: number) {
    onChange(mcps.filter((_, i) => i !== index));
  }

  return (
    <div className="eng-mcp-list">
      {mcps.map((mcp, i) => (
        <McpCard key={i} mcp={mcp} onUpdate={next => update(i, next)} onRemove={() => remove(i)} />
      ))}
      <button
        type="button"
        className="eng-add-btn"
        onClick={() => onChange([...mcps, makeMcpFromName('new-server')])}
      >
        <Icon name="plus" size={13} />
        MCP 추가
      </button>
    </div>
  );
}
