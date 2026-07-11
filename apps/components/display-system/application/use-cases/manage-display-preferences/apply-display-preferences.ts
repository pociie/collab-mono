import { sanitizeDisplayPrefs, type DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';
import type { DocumentDisplayPort } from '../../ports/outbound/document-display-port.js';

export function applyDisplayPreferences(
  documentDisplay: DocumentDisplayPort | null | undefined,
  preferences: Partial<DisplayPrefsSnapshot>,
): DisplayPrefsSnapshot {
  const next = sanitizeDisplayPrefs(preferences);
  documentDisplay?.apply(next);
  return next;
}
