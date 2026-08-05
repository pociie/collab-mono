import { useRef, useState } from 'react';
import { Icon } from '@/features/display/ui/Icon';
import { parseSkillFile } from './skill-parsers';
import type { AgentSkill } from '../types';

interface SkillUploadPanelProps {
  skills: AgentSkill[];
  onChange: (skills: AgentSkill[]) => void;
}

const ACCEPT = '.json,.yaml,.yml,.ts';

export function SkillUploadPanel({ skills, onChange }: SkillUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  async function ingestFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const parsedSkills = await Promise.all(
      Array.from(files).map(async file => {
        const raw = await file.text();
        return parseSkillFile(file.name, raw);
      }),
    );
    const byId = new Map(skills.map(s => [s.id, s]));
    for (const skill of parsedSkills) byId.set(skill.id, skill);
    onChange([...byId.values()]);
  }

  return (
    <div className="eng-skill-panel">
      <div
        className="eng-skill-dropzone"
        data-dragover={dragOver ? 'true' : 'false'}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => {
          e.preventDefault();
          setDragOver(false);
          void ingestFiles(e.dataTransfer.files);
        }}
      >
        <Icon name="attach" size={20} />
        <strong>Skill 파일 업로드</strong>
        <span>.json, .yaml, .ts 지원 — 파일 업로드 후 메타데이터 자동 추출</span>
        <button type="button" className="eng-btn">
          파일 선택
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          hidden
          onChange={e => {
            void ingestFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {skills.length > 0 && (
        <div className="eng-skill-list">
          <div className="eng-skill-list-label">업로드된 Skill ({skills.length})</div>
          {skills.map(skill => (
            <div
              key={skill.id}
              className="eng-skill-row"
              data-error={skill.error ? 'true' : 'false'}
            >
              <Icon name="file" size={16} />
              <div className="eng-skill-row-meta">
                <strong>{skill.fileName}</strong>
                <span>
                  Skill ID: {skill.id}
                  {skill.parsed?.description && ` · ${skill.parsed.description}`}
                  {skill.error && ` · ${skill.error}`}
                </span>
              </div>
              <span className="eng-skill-version">v{skill.version}</span>
              <button
                type="button"
                className={`eng-toggle ${skill.enabled ? 'eng-toggle--on' : ''}`}
                onClick={() =>
                  onChange(skills.map(s => (s.id === skill.id ? { ...s, enabled: !s.enabled } : s)))
                }
              >
                {skill.enabled ? '활성' : '비활성'}
              </button>
              <button
                type="button"
                className="eng-icon-btn"
                aria-label={`${skill.fileName} 삭제`}
                onClick={() => onChange(skills.filter(s => s.id !== skill.id))}
              >
                <Icon name="trash" size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
