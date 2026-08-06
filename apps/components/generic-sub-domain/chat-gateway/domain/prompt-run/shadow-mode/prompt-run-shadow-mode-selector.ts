export type PromptRunShadowMode =
  | 'communication'
  | 'investigation'
  | 'single_task'
  | 'loop'
  | 'orchestration'
  | 'session_control';

export type PromptRunShadowPurpose = 'communication' | 'task' | 'loop' | 'workflow_control';

export type PromptRunShadowSelectionSource =
  | 'trusted_request'
  | 'trusted_session_default'
  | 'conversation_purpose'
  | 'communication_fallback';

export interface PromptRunShadowPurposeSnapshot {
  readonly purpose: PromptRunShadowPurpose;
  readonly confidence: number;
}

export interface PromptRunTrustedModeCandidate {
  readonly mode: PromptRunShadowMode;
  readonly source: 'trusted_request' | 'trusted_session_default';
  readonly evidenceRefs: readonly string[];
}

export interface PromptRunShadowModeSelection {
  readonly mode: PromptRunShadowMode;
  readonly source: PromptRunShadowSelectionSource;
  readonly trustedEvidenceCount: number;
  readonly trustedRejected: boolean;
}

const TRUSTED_MODES_BY_PURPOSE: Readonly<
  Record<PromptRunShadowPurpose, readonly PromptRunShadowMode[]>
> = Object.freeze({
  communication: Object.freeze(['communication'] as const),
  task: Object.freeze(['communication', 'investigation', 'single_task'] as const),
  loop: Object.freeze([
    'communication',
    'investigation',
    'single_task',
    'loop',
    'orchestration',
  ] as const),
  workflow_control: Object.freeze(['communication', 'investigation', 'session_control'] as const),
});

export class PromptRunShadowModeSelector {
  select(input: {
    readonly purpose: PromptRunShadowPurposeSnapshot;
    readonly trusted?: PromptRunTrustedModeCandidate;
  }): PromptRunShadowModeSelection {
    const purposeMode = modeFromPurpose(input.purpose);
    const trusted = input.trusted;
    if (
      trusted &&
      hasValueFreeRefs(trusted.evidenceRefs) &&
      TRUSTED_MODES_BY_PURPOSE[input.purpose.purpose].includes(trusted.mode)
    ) {
      return Object.freeze({
        mode: trusted.mode,
        source: trusted.source,
        trustedEvidenceCount: trusted.evidenceRefs.length,
        trustedRejected: false,
      });
    }
    return Object.freeze({
      mode: purposeMode,
      source: input.purpose.confidence < 0.5 ? 'communication_fallback' : 'conversation_purpose',
      trustedEvidenceCount: 0,
      trustedRejected: trusted !== undefined,
    });
  }
}

function modeFromPurpose(purpose: PromptRunShadowPurposeSnapshot): PromptRunShadowMode {
  if (!Number.isFinite(purpose.confidence) || purpose.confidence < 0.5) return 'communication';
  if (purpose.purpose === 'task') return 'single_task';
  if (purpose.purpose === 'loop') return 'loop';
  if (purpose.purpose === 'workflow_control') return 'session_control';
  return 'communication';
}

function hasValueFreeRefs(refs: readonly string[]): boolean {
  return refs.length > 0 && refs.every(ref => /^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(ref));
}
