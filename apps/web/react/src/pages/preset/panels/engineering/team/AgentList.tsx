import { useState } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { EngineeringEmpty, EngineeringListRow } from '../components/EngineeringList';
import { SCOPE_META } from '../types';
import type { Agent } from '../types';
import { SkillUploadPanel } from './SkillUploadPanel';
import { McpJsonEditor } from './McpJsonEditor';

function TagList({
  values,
  onChange,
  placeholder,
}: {
  values: string[];
  onChange: (values: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState('');

  function add() {
    const value = draft.trim();
    if (value && !values.includes(value)) onChange([...values, value]);
    setDraft('');
  }

  return (
    <div className="eng-tag-list">
      {values.map(value => (
        <span key={value} className="eng-tag">
          {value}
          <button
            type="button"
            className="eng-tag-remove"
            aria-label={`${value} 제거`}
            onClick={() => onChange(values.filter(item => item !== value))}
          >
            <Icon name="x" size={10} />
          </button>
        </span>
      ))}
      <input
        className="eng-tag-input"
        value={draft}
        placeholder={placeholder}
        onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            add();
          }
        }}
        onBlur={add}
      />
    </div>
  );
}

function AgentDetail({
  agent,
  onUpdate,
  onRemove,
}: {
  agent: Agent;
  onUpdate: (agent: Agent) => void;
  onRemove: () => void;
}) {
  function patch<K extends keyof Agent>(key: K, value: Agent[K]) {
    onUpdate({ ...agent, [key]: value });
  }

  return (
    <div className="eng-detail-form">
      <label className="eng-detail-field">
        <span>이름</span>
        <input
          className="eng-input"
          value={agent.name}
          onChange={event => patch('name', event.target.value)}
        />
      </label>
      <label className="eng-detail-field">
        <span>역할</span>
        <input
          className="eng-input"
          value={agent.role}
          onChange={event => patch('role', event.target.value)}
        />
      </label>
      <div className="eng-detail-field">
        <span>담당 범주</span>
        <TagList
          values={agent.scope}
          onChange={value => patch('scope', value)}
          placeholder="범주 ID 추가"
        />
      </div>
      <label className="eng-detail-field eng-detail-field--wide">
        <span>지침</span>
        <textarea
          className="eng-textarea"
          rows={4}
          value={agent.instructions}
          onChange={event => patch('instructions', event.target.value)}
        />
      </label>
      <div className="eng-detail-field eng-detail-field--wide">
        <span>스킬 등록</span>
        <SkillUploadPanel skills={agent.skills} onChange={value => patch('skills', value)} />
      </div>
      <div className="eng-detail-field eng-detail-field--wide">
        <span>MCP 설정 (JSON 표준)</span>
        <McpJsonEditor mcps={agent.mcps} onChange={value => patch('mcps', value)} />
      </div>
      <label className="eng-detail-field eng-detail-field--wide">
        <span>초기화 스크립트</span>
        <textarea
          className="eng-textarea eng-textarea--mono"
          rows={3}
          value={agent.script}
          onChange={event => patch('script', event.target.value)}
        />
      </label>
      <div className="eng-detail-actions eng-detail-field--wide">
        <button type="button" className="eng-btn eng-btn--danger" onClick={onRemove}>
          <Icon name="trash" size={13} />
          에이전트 삭제
        </button>
      </div>
    </div>
  );
}

export function AgentList({
  agents,
  onUpdate,
  onRemove,
  onAdd,
  onReorder,
}: {
  agents: Agent[];
  onUpdate: (agent: Agent) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
  onReorder: (sourceId: string, targetId: string) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  if (agents.length === 0) {
    return (
      <EngineeringEmpty>
        등록된 에이전트가 없습니다.
        <button type="button" className="eng-inline-link" onClick={onAdd}>
          에이전트 추가
        </button>
      </EngineeringEmpty>
    );
  }

  return (
    <div className="eng-list">
      {agents.map(agent => {
        const scope = agent.scope.map(id => SCOPE_META[id]?.label ?? id).join(' · ');

        return (
          <EngineeringListRow
            key={agent.id}
            title={agent.name}
            description={agent.role}
            color={agent.color}
            icon={agent.icon}
            meta={scope || '담당 범주 없음'}
            active={agent.enabled}
            onToggleActive={() => onUpdate({ ...agent, enabled: !agent.enabled })}
            expanded={expandedId === agent.id}
            onToggleExpanded={() =>
              setExpandedId(current => (current === agent.id ? null : agent.id))
            }
            draggable
            onDragStart={() => setDraggingId(agent.id)}
            onDrop={() => {
              if (draggingId) onReorder(draggingId, agent.id);
              setDraggingId(null);
            }}
          >
            <AgentDetail
              agent={agent}
              onUpdate={onUpdate}
              onRemove={() => {
                onRemove(agent.id);
                setExpandedId(null);
              }}
            />
          </EngineeringListRow>
        );
      })}
      <p className="eng-list-hint">핸들을 드래그해 에이전트의 우선 순서를 변경할 수 있습니다.</p>
    </div>
  );
}
