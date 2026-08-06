import type { CSSProperties } from 'react';
import type {
  PresetToolCardEntry,
  PresetToolServiceDependencyEntry,
  ToolServiceConfig,
  ToolSettingsSnapshot,
} from '@collab/app-tool-runtime';
import { Icon } from '@/features/display/ui/Icon';
import { DesignEditorIcon } from '../plugins/icons';
import { LinkedApplications } from './LinkedApplications';
import { DesignEditorImageRuntimeSettings } from './DesignEditorImageRuntimeSettings';
import { DesignEditorTextRuntimeSettings } from './DesignEditorTextRuntimeSettings';

export function ToolCard({
  card,
  onDisable,
  onInstall,
  onOpen,
  onRemove,
  onSaveSettings,
  settings,
}: {
  card: PresetToolCardEntry;
  settings: ToolSettingsSnapshot | null;
  onDisable(): void;
  onInstall(): void;
  onOpen(): void;
  onRemove(): void;
  onSaveSettings(snapshot: ToolSettingsSnapshot): void;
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
        <ServiceDependencySummary
          dependencies={card.serviceDependencies}
          tone={card.serviceTone}
          summary={card.serviceSummary}
        />
        {isInstalled && card.serviceDependencies.length > 0 ? (
          <ServiceDependencyConfigList
            dependencies={card.serviceDependencies}
            settings={settings}
            onSaveSettings={onSaveSettings}
          />
        ) : null}
        {isInstalled && card.id === 'design-editor' ? (
          <>
            <DesignEditorTextRuntimeSettings settings={settings} onSaveSettings={onSaveSettings} />
            <DesignEditorImageRuntimeSettings settings={settings} onSaveSettings={onSaveSettings} />
          </>
        ) : null}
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
            <button className="stm-plugin-action" type="button" onClick={onDisable}>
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

function ServiceDependencySummary({
  dependencies,
  summary,
  tone,
}: {
  dependencies: readonly PresetToolServiceDependencyEntry[];
  summary: string;
  tone: PresetToolCardEntry['serviceTone'];
}) {
  if (dependencies.length === 0) return null;

  return (
    <div className="stm-tool-services" data-tone={tone}>
      <span>{summary}</span>
      {dependencies.map(dependency => (
        <span key={dependency.id} className="stm-tool-service-chip" data-status={dependency.status}>
          {dependency.label}
          <small>{serviceStatusLabel(dependency.status)}</small>
        </span>
      ))}
    </div>
  );
}

function ServiceDependencyConfigList({
  dependencies,
  onSaveSettings,
  settings,
}: {
  dependencies: readonly PresetToolServiceDependencyEntry[];
  settings: ToolSettingsSnapshot | null;
  onSaveSettings(snapshot: ToolSettingsSnapshot): void;
}) {
  return (
    <details className="stm-tool-service-config">
      <summary>
        <Icon name="settings" size={13} strokeWidth={2} />
        서비스 설정
      </summary>
      <div className="stm-tool-service-config__list">
        {dependencies.map(dependency => {
          const config =
            settings?.services?.[dependency.id] ?? serviceConfigFromDependency(dependency);
          const disabled = !settings;
          const save = (patch: Partial<ToolServiceConfig>) => {
            if (!settings) return;
            onSaveSettings({
              ...settings,
              updatedAt: new Date().toISOString(),
              services: {
                ...(settings.services ?? {}),
                [dependency.id]: {
                  ...serviceConfigFromDependency(dependency),
                  ...config,
                  ...patch,
                  serviceId: dependency.id,
                  updatedAt: new Date().toISOString(),
                },
              },
            });
          };

          return (
            <fieldset
              key={dependency.id}
              className="stm-tool-service-config__item"
              disabled={disabled}
            >
              <legend>
                {dependency.label}
                <small>{dependency.required ? '필수' : '선택'}</small>
              </legend>
              <label>
                <input
                  checked={config.enabled}
                  disabled={disabled || dependency.required}
                  type="checkbox"
                  onChange={event => save({ enabled: event.currentTarget.checked })}
                />
                사용
              </label>
              <label>
                Base URL
                <input
                  type="url"
                  value={config.baseUrl ?? ''}
                  placeholder={dependency.baseUrl ?? 'http://127.0.0.1:13001'}
                  onChange={event => save({ baseUrl: event.currentTarget.value })}
                />
              </label>
              {dependency.capabilities.includes('rsc') ? (
                <label>
                  RSC endpoint
                  <input
                    type="url"
                    value={config.rscEndpoint ?? ''}
                    placeholder={dependency.rscEndpoint ?? 'http://127.0.0.1:13001/chat.rsc'}
                    onChange={event => save({ rscEndpoint: event.currentTarget.value })}
                  />
                </label>
              ) : null}
              <label>
                <input
                  checked={Boolean(config.diagnostics)}
                  type="checkbox"
                  onChange={event => save({ diagnostics: event.currentTarget.checked })}
                />
                진단
              </label>
              {dependency.devProcess ? <code>{dependency.devProcess}</code> : null}
            </fieldset>
          );
        })}
      </div>
    </details>
  );
}

function serviceConfigFromDependency(
  dependency: PresetToolServiceDependencyEntry,
): ToolServiceConfig {
  return {
    serviceId: dependency.id,
    enabled: dependency.enabled,
    baseUrl: dependency.baseUrl ?? null,
    rscEndpoint: dependency.rscEndpoint ?? null,
    diagnostics: false,
  };
}

function serviceStatusLabel(status: PresetToolServiceDependencyEntry['status']) {
  if (status === 'ready') return '준비됨';
  if (status === 'disabled') return '선택';
  if (status === 'needs-configuration') return '설정 필요';
  if (status === 'not-running') return '실행 확인';
  if (status === 'unsupported') return '미지원';
  return '차단';
}
