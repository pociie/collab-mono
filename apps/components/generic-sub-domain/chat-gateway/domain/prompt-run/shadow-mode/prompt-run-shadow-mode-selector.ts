export type PromptRunShadowMode = 'communication' | 'single_task' | 'loop' | 'deep_loop';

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

const MODE_INTENSITY: Readonly<Record<PromptRunShadowMode, number>> = Object.freeze({
  communication: 0,
  single_task: 1,
  loop: 2,
  deep_loop: 3,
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
      trusted.mode !== 'deep_loop' &&
      MODE_INTENSITY[trusted.mode] <= MODE_INTENSITY[purposeMode]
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
      source:
        input.purpose.purpose === 'workflow_control' || input.purpose.confidence < 0.5
          ? 'communication_fallback'
          : 'conversation_purpose',
      trustedEvidenceCount: 0,
      trustedRejected: trusted !== undefined,
    });
  }
}

function modeFromPurpose(purpose: PromptRunShadowPurposeSnapshot): PromptRunShadowMode {
  if (!Number.isFinite(purpose.confidence) || purpose.confidence < 0.5) return 'communication';
  if (purpose.purpose === 'task') return 'single_task';
  if (purpose.purpose === 'loop') return 'loop';
  return 'communication';
}

function hasValueFreeRefs(refs: readonly string[]): boolean {
  return refs.length > 0 && refs.every(ref => /^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(ref));
}
