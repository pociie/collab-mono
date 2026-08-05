import { useEffect } from 'react';
import {
  installDesignPreviewHost,
  type BrowserPreviewHostOptions,
} from './browser-preview-host.js';

export function DesignPreviewHost(props: BrowserPreviewHostOptions): null {
  const {
    allowedOrigins,
    appId,
    dropZones,
    labelForElement,
    nodeIdForElement,
    resolveSelector,
    selectors,
    targetKindForElement,
    targets,
    variantRenderer,
  } = props;

  useEffect(() => {
    const host = installDesignPreviewHost({
      allowedOrigins,
      appId,
      dropZones,
      labelForElement,
      nodeIdForElement,
      resolveSelector,
      selectors,
      targetKindForElement,
      targets,
      variantRenderer,
    });
    return () => host.dispose();
  }, [
    allowedOrigins,
    appId,
    dropZones,
    labelForElement,
    nodeIdForElement,
    resolveSelector,
    selectors,
    targetKindForElement,
    targets,
    variantRenderer,
  ]);

  return null;
}
