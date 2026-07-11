import {
  isDesignPreviewResponse,
  type DesignPreviewRequest,
  type DesignPreviewResponse,
} from '../../../domain/preview-protocol/index.js';

const DEFAULT_REQUEST_TIMEOUT_MS = 3000;

export type PreviewRequestSenderOptions = {
  timeoutMs?: number;
  timeoutMessage?: string;
};

export type PreviewHostUrlOptions = {
  allowedOrigins?: string[];
  allowedOriginsParam?: string;
  flagParam?: string;
};

export function createPreviewHostUrl(baseUrl: string, options: PreviewHostUrlOptions | string = {}) {
  const normalizedOptions = typeof options === 'string'
    ? { flagParam: options }
    : options;
  const url = new URL(baseUrl);
  url.searchParams.set(normalizedOptions.flagParam ?? 'designPreviewHost', '1');
  if (normalizedOptions.allowedOrigins?.length) {
    url.searchParams.set(
      normalizedOptions.allowedOriginsParam ?? 'designEditorOrigins',
      normalizedOptions.allowedOrigins.join(','),
    );
  }
  return url.toString();
}

export async function sendPreviewRequestToFrame(
  iframe: HTMLIFrameElement,
  request: DesignPreviewRequest,
  options: PreviewRequestSenderOptions = {},
): Promise<DesignPreviewResponse> {
  const targetWindow = iframe.contentWindow;
  if (!targetWindow) {
    throw new Error('Preview iframe is not ready.');
  }

  const targetOrigin = new URL(iframe.src).origin;
  const timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;

  return new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      window.removeEventListener('message', onMessage);
      reject(new Error(options.timeoutMessage ?? `Preview host did not respond to ${request.kind}.`));
    }, timeoutMs);

    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== targetOrigin) return;
      if (!isDesignPreviewResponse(event.data)) return;
      if (event.data.requestId !== request.requestId) return;
      window.clearTimeout(timeoutId);
      window.removeEventListener('message', onMessage);
      resolve(event.data);
    };

    window.addEventListener('message', onMessage);
    targetWindow.postMessage(request, targetOrigin);
  });
}
