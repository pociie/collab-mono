import {
  PromptRunContextEvidenceInspectionProjection,
} from '../../../../../domain/prompt-run/index.js';
import type {
  PromptRunContextEvidenceInspectionProjectionSnapshot,
} from '../../../../../domain/prompt-run/index.js';
import type { RunStatusSnapshot } from '../../../../../domain/prompt-run/index.js';

export function inspectPromptRunContextEvidence(
  snapshot: RunStatusSnapshot,
): PromptRunContextEvidenceInspectionProjectionSnapshot {
  return PromptRunContextEvidenceInspectionProjection.project(snapshot);
}
