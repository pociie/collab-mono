import type { DisplayPrefsSnapshot } from '../../../domain/display-preferences/index.js';
import type { DocumentDisplayPort } from '../../../application/ports/outbound/document-display-port.js';

export function createDocumentRootDisplayPort(root: HTMLElement | null | undefined): DocumentDisplayPort {
  return {
    apply(preferences: DisplayPrefsSnapshot) {
      if (!root) return;
      root.dataset.theme = preferences.theme;
      root.dataset.colorTheme = preferences.colorTheme;
      root.dataset.fontFamily = preferences.fontFamily;
      root.dataset.fontScale = preferences.fontScale;
    },
  };
}
