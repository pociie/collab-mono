export interface SecurityHttpRequest {
  readonly ip?: string;
  readonly method?: string;
  readonly socket?: {
    readonly remoteAddress?: string;
  };
  readonly headers: {
    readonly cookie?: string | string[];
    readonly origin?: string | string[];
    readonly 'x-collab-service-id'?: string | string[];
    readonly 'x-collab-service-audience'?: string | string[];
    readonly 'x-collab-service-token'?: string | string[];
    readonly 'x-collab-on-behalf-of-session'?: string | string[];
  };
}

export interface SecurityHttpResponse {
  setHeader(name: string, value: string | readonly string[]): void;
}
