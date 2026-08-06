'use client';

import { useState } from 'react';
import {
  activeCoordinationViewModels,
  type CoordinationViewModel,
} from '@/application/selectors/coordination-view-model';
import type {
  AdjustmentFieldDto,
  AdjustmentOptionDto,
  CoordinationRequestDto,
  CoordinationResolutionActionDto,
} from '@/lib/chat-client/chat-session-contract';
import styles from '@/pages/subagent/subagent.module.css';

function imageArtifactFor(option: AdjustmentOptionDto) {
  return option.artifacts?.find(artifact => artifact.kind === 'image' && artifact.url);
}

function DesignAlternativeGallery({
  item,
  options,
  onSubmit,
}: {
  item: CoordinationViewModel;
  options: AdjustmentOptionDto[];
  onSubmit?: (coordinationId: string, response: unknown) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | undefined>();
  return (
    <div className={styles.designGallery}>
      {options.map(option => {
        const image = imageArtifactFor(option);
        const selected = selectedId === option.id;
        return (
          <button
            key={`${item.id}-${option.id}`}
            type="button"
            className={styles.designOptionCard}
            data-selected={selected ? 'true' : 'false'}
            onClick={() => {
              setSelectedId(option.id);
              onSubmit?.(item.id, {
                kind: 'option_selected',
                optionId: option.id,
                label: option.label,
                artifact: image,
                controlSurfaceId: item.controlSurface?.id,
                adjustmentRequestId: `${item.id}-adjustment`,
              });
            }}
            disabled={!onSubmit}
          >
            {image?.url ? (
              <img src={image.url} alt={image.alt ?? option.label} />
            ) : (
              <div className={styles.designImageFallback}>{option.shortLabel ?? option.label}</div>
            )}
            <span>{option.label}</span>
            {option.description && <small>{option.description}</small>}
          </button>
        );
      })}
    </div>
  );
}

function AdjustmentTemplate({
  item,
  onSubmit,
}: {
  item: CoordinationViewModel;
  onSubmit?: (coordinationId: string, response: unknown) => void;
}) {
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const proposal = item.adjustment;
  if (!proposal) return null;

  if (
    item.controlSurface?.kind === 'design_alternative_gallery' &&
    proposal.interaction.kind === 'visual_select'
  ) {
    return (
      <div className={styles.coordinationAdjustment}>
        <strong>{proposal.question}</strong>
        <DesignAlternativeGallery
          item={item}
          options={proposal.interaction.options}
          onSubmit={onSubmit}
        />
      </div>
    );
  }

  if (
    proposal.interaction.kind === 'single_select' ||
    proposal.interaction.kind === 'visual_select' ||
    proposal.interaction.kind === 'code_direction'
  ) {
    return (
      <div className={styles.coordinationAdjustment}>
        <strong>{proposal.question}</strong>
        <div className={styles.coordinationOptionList}>
          {proposal.interaction.options.map(option => (
            <button
              key={`${item.id}-${option.id}`}
              type="button"
              onClick={() =>
                onSubmit?.(item.id, {
                  kind: 'option_selected',
                  optionId: option.id,
                  label: option.label,
                  artifact: imageArtifactFor(option),
                  controlSurfaceId: item.controlSurface?.id,
                  adjustmentRequestId: `${item.id}-adjustment`,
                })
              }
              disabled={!onSubmit}
            >
              <span>{option.label}</span>
              {option.description && <small>{option.description}</small>}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (proposal.interaction.kind === 'form') {
    const fields = proposal.interaction.fields;
    const updateField = (field: AdjustmentFieldDto, value: string) => {
      setFormValues(prev => ({ ...prev, [field.id]: value }));
    };
    return (
      <div className={styles.coordinationAdjustment}>
        <strong>{proposal.question}</strong>
        <div className={styles.coordinationForm}>
          {fields.map(field => (
            <label key={`${item.id}-${field.id}`}>
              <span>{field.label}</span>
              {field.input === 'textarea' ? (
                <textarea
                  value={formValues[field.id] ?? ''}
                  placeholder={field.placeholder}
                  onChange={event => updateField(field, event.target.value)}
                />
              ) : field.input === 'select' ? (
                <select
                  value={formValues[field.id] ?? ''}
                  onChange={event => updateField(field, event.target.value)}
                >
                  <option value="">선택</option>
                  {(field.options ?? []).map(option => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={formValues[field.id] ?? ''}
                  placeholder={field.placeholder}
                  onChange={event => updateField(field, event.target.value)}
                />
              )}
            </label>
          ))}
          <button
            type="button"
            onClick={() =>
              onSubmit?.(item.id, {
                kind: 'form_submitted',
                answers: formValues,
                adjustmentRequestId: `${item.id}-adjustment`,
              })
            }
            disabled={
              !onSubmit || fields.some(field => field.required && !formValues[field.id]?.trim())
            }
          >
            지침 제출
          </button>
        </div>
      </div>
    );
  }

  if (proposal.interaction.kind === 'qa_review') {
    return (
      <div className={styles.coordinationAdjustment}>
        <strong>{proposal.question}</strong>
        <ul className={styles.coordinationReviewList}>
          {proposal.interaction.items.map(item => (
            <li key={item.id}>
              <span>{item.label}</span>
              {item.description && <small>{item.description}</small>}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return null;
}

function CoordinationCard({
  item,
  onResolve,
  onSubmitResponse,
}: {
  item: CoordinationViewModel;
  onResolve?: (
    coordinationId: string,
    approved: boolean,
    action: CoordinationResolutionActionDto,
  ) => void;
  onSubmitResponse?: (coordinationId: string, response: unknown) => void;
}) {
  return (
    <div className={styles.coordinationCard}>
      <div className={styles.coordinationMain}>
        <span>{item.kindLabel}</span>
        <strong>{item.title}</strong>
        <p>{item.summary}</p>
        <em>
          {item.recommendedActionLabel} · {item.decisionLabel}
          {item.responseCount > 0 ? ` · 응답 ${item.responseCount}` : ''}
        </em>
      </div>

      <div className={styles.coordinationProposals}>
        {item.proposals.slice(0, 6).map(proposal => (
          <div key={proposal.id} className={styles.coordinationProposal}>
            <div>
              <strong>{proposal.agentLabel}</strong>
              <span data-stance={proposal.stance}>{proposal.stanceLabel}</span>
              <small>{proposal.confidenceLabel}</small>
            </div>
            <p>{proposal.rationale}</p>
            {proposal.chips.length > 0 && (
              <ul>
                {proposal.chips.map(chip => (
                  <li key={`${proposal.id}-${chip}`}>{chip}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {item.proposals.length === 0 && (
          <div className={styles.coordinationEmpty}>아직 수집된 agent 의견이 없습니다.</div>
        )}
        <AdjustmentTemplate item={item} onSubmit={onSubmitResponse} />
      </div>

      <div className={styles.coordinationActions}>
        {item.actions.map(action => (
          <button
            key={`${item.id}-${action.id}`}
            type="button"
            data-tone={action.tone}
            onClick={() => onResolve?.(item.id, action.approved, action.id)}
            disabled={!onResolve}
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CoordinationQueue({
  coordinations,
  onResolve,
  onSubmitResponse,
}: {
  coordinations: CoordinationRequestDto[];
  onResolve?: (
    coordinationId: string,
    approved: boolean,
    action: CoordinationResolutionActionDto,
  ) => void;
  onSubmitResponse?: (coordinationId: string, response: unknown) => void;
}) {
  const open = activeCoordinationViewModels(coordinations);
  if (open.length === 0) return null;

  return (
    <div className={styles.coordinationQueue}>
      <div className={styles.scopeHeader}>
        <strong>조정 대기</strong>
        <span>Subagent 의견, 권한 범위, 추가 컨텍스트 요청을 작업에 반영합니다.</span>
      </div>
      {open.map(item => (
        <CoordinationCard
          key={item.id}
          item={item}
          onResolve={onResolve}
          onSubmitResponse={onSubmitResponse}
        />
      ))}
    </div>
  );
}
