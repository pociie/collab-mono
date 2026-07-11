import type { CSSProperties } from 'react';
import type { PresetToolCardEntry } from '@collab/app-tool-runtime';
import { Icon } from '@/features/display/ui/Icon';
import { DesignEditorIcon } from '../plugins/icons';
import { LinkedApplications } from './LinkedApplications';

export function ToolCard({
  card,
  onDisable,
  onInstall,
  onOpen,
  onRemove,
}: {
  card: PresetToolCardEntry;
  onDisable(): void;
  onInstall(): void;
  onOpen(): void;
  onRemove(): void;
}) {
  const isInstalled = card.installStatus !== 'not-installed';
  const openAction = card.actions.find(action => action.id.startsWith('open-'));

  return (
    <article className="stm-plugin-row stm-tool-card" data-active={isInstalled ? 'true' : 'false'}>
      <div className="stm-plugin-row__content">
        <div className="stm-tool-card__title">
          <div
            className="stm-plugin-row__logo"
            style={{ '--plugin-accent': card.accent } as CSSProperties}
          >
            <DesignEditorIcon />
          </div>
          <div className="stm-plugin-row__heading">
            <strong>{card.label}</strong>
          </div>
        </div>
        <p>{card.description}</p>
        <div className="stm-plugin-row__meta">
          <span>{card.author}</span>
          <i aria-hidden="true" />
          <code>{card.service}</code>
        </div>
        <LinkedApplications applications={card.linkedApplications} />
      </div>

      <div className="stm-plugin-row__action stm-tool-card__actions">
        {!isInstalled ? (
          <button className="stm-plugin-action" type="button" onClick={onInstall}>
            <Icon name="plus" size={13} strokeWidth={2} />
            도구 설치
          </button>
        ) : card.installStatus === 'disabled' ? (
          <>
            <button className="stm-plugin-action" type="button" onClick={onInstall}>
              <Icon name="play" size={13} strokeWidth={2} />
              활성화
            </button>
            <button className="stm-plugin-action" type="button" onClick={onRemove}>
              <Icon name="trash" size={13} strokeWidth={2} />
              제거
            </button>
          </>
        ) : (
          <>
            <button
              className="stm-plugin-action"
              disabled={Boolean(openAction?.disabled)}
              type="button"
              onClick={onOpen}
            >
              <Icon name="arrow-right" size={13} strokeWidth={2} />
              도구 열기
            </button>
            <button
              className="stm-plugin-action"
              type="button"
              onClick={onDisable}
            >
              <Icon name="pause" size={13} strokeWidth={2} />
              비활성화
            </button>
            <button className="stm-plugin-action" type="button" onClick={onRemove}>
              <Icon name="trash" size={13} strokeWidth={2} />
              제거
            </button>
          </>
        )}
      </div>
    </article>
  );
}
