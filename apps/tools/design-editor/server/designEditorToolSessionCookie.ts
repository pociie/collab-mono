import type { IncomingMessage } from 'node:http';

export const DESIGN_EDITOR_SESSION_COOKIE_PREFIX = 'collab_design_editor_session_';
export const DESIGN_EDITOR_SESSION_BINDING_HEADER = 'x-collab-design-editor-session-binding';
export const DESIGN_EDITOR_SESSION_BINDING_QUERY = 'toolSessionBinding';

const SAFE_SESSION_BINDING = /^[A-Za-z0-9_-]{20,64}$/u;

export function designEditorSessionCookieName(binding: string): string {
  if (!SAFE_SESSION_BINDING.test(binding)) {
    throw new Error('Invalid Design Editor tool session binding.');
  }
  return `${DESIGN_EDITOR_SESSION_COOKIE_PREFIX}${binding}`;
}

export function designEditorSessionBindingFromRequest(
  request: Pick<IncomingMessage, 'headers' | 'url'>,
  options: { allowQuery?: boolean } = {},
): string | undefined {
  const header = request.headers[DESIGN_EDITOR_SESSION_BINDING_HEADER];
  const headerValue = Array.isArray(header) ? header[0] : header;
  if (headerValue && SAFE_SESSION_BINDING.test(headerValue)) return headerValue;
  if (!options.allowQuery) return undefined;
  try {
    const queryValue = new URL(request.url ?? '/', 'http://127.0.0.1').searchParams.get(
      DESIGN_EDITOR_SESSION_BINDING_QUERY,
    );
    return queryValue && SAFE_SESSION_BINDING.test(queryValue) ? queryValue : undefined;
  } catch {
    return undefined;
  }
}

export function designEditorSessionIdFromCookie(
  header: string | undefined,
  binding: string,
): string | undefined {
  if (!header) return undefined;
  let expectedName: string;
  try {
    expectedName = designEditorSessionCookieName(binding);
  } catch {
    return undefined;
  }
  for (const part of header.split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === expectedName && value.length > 0) {
      try {
        return decodeURIComponent(value.join('='));
      } catch {
        return undefined;
      }
    }
  }
  return undefined;
}
