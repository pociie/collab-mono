import { createDaprServiceInvocationUrl } from './service-invocation-url.js';
import type { DaprServiceInvocationUrlOptions } from './service-invocation-url.js';

export interface InvokeServiceOptions extends DaprServiceInvocationUrlOptions {
  fetch?: typeof globalThis.fetch;
  init?: RequestInit;
}

export interface DaprServiceClient {
  invoke(
    options: Omit<InvokeServiceOptions, 'fetch' | 'sidecarHttpPort' | 'sidecarHost' | 'protocol'>,
  ): Promise<Response>;
  url(
    options: Omit<DaprServiceInvocationUrlOptions, 'sidecarHttpPort' | 'sidecarHost' | 'protocol'>,
  ): string;
}

export function invokeService(options: InvokeServiceOptions): Promise<Response> {
  const request = options.fetch ?? globalThis.fetch;
  const url = createDaprServiceInvocationUrl(options);
  return request(url, options.init);
}

export function createDaprServiceClient(
  defaults: Pick<
    DaprServiceInvocationUrlOptions,
    'sidecarHttpPort' | 'sidecarHost' | 'protocol'
  > & {
    fetch?: typeof globalThis.fetch;
  } = {},
): DaprServiceClient {
  const request = defaults.fetch ?? globalThis.fetch;
  return {
    invoke(options) {
      return invokeService({
        ...defaults,
        ...options,
        fetch: request,
      });
    },
    url(options) {
      return createDaprServiceInvocationUrl({
        ...defaults,
        ...options,
      });
    },
  };
}
