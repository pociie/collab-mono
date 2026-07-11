import { useEffect } from 'react';
import { installDesignPreviewHost, type BrowserPreviewHostOptions } from './browser-preview-host.js';

export function DesignPreviewHost(props: BrowserPreviewHostOptions): null {
  const {
    allowedOrigins,
    appId,
    labelForElement,
    nodeIdForElement,
    resolveSelector,
    selectors,
    targetKindForElement,
    targets,
  } = props;

  useEffect(() => {
    const host = installDesignPreviewHost({
      allowedOrigins,
      appId,
      labelForElement,
      nodeIdForElement,
      resolveSelector,
      selectors,
      targetKindForElement,
      targets,
    });
    return () => host.dispose();
  }, [allowedOrigins, appId, labelForElement, nodeIdForElement, resolveSelector, selectors, targetKindForElement, targets]);

  return null;
}
