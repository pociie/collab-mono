export const DESIGN_EDITOR_SESSION_BINDING_HEADER = 'x-collab-design-editor-session-binding';
export const DESIGN_EDITOR_SESSION_BINDING_QUERY = 'toolSessionBinding';

const SAFE_SESSION_BINDING = /^[A-Za-z0-9_-]{20,64}$/u;
const SESSION_BINDING_STORAGE_KEY = 'collab.design-editor.tool-session-binding';

export function currentDesignEditorToolSessionBinding(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const url = new URL(window.location.href);
    const queryBinding = url.searchParams.get(DESIGN_EDITOR_SESSION_BINDING_QUERY);
    if (queryBinding !== null) {
      if (!SAFE_SESSION_BINDING.test(queryBinding)) {
        window.sessionStorage?.removeItem(SESSION_BINDING_STORAGE_KEY);
        return undefined;
      }
      window.sessionStorage?.setItem(SESSION_BINDING_STORAGE_KEY, queryBinding);
      url.searchParams.delete(DESIGN_EDITOR_SESSION_BINDING_QUERY);
      window.history?.replaceState(
        window.history.state,
        '',
        `${url.pathname}${url.search}${url.hash}`,
      );
      return queryBinding;
    }
    const storedBinding = window.sessionStorage?.getItem(SESSION_BINDING_STORAGE_KEY);
    return storedBinding && SAFE_SESSION_BINDING.test(storedBinding) ? storedBinding : undefined;
  } catch {
    return undefined;
  }
}

export function designEditorToolSessionHeaders(
  headers: Record<string, string> = {},
): Record<string, string> {
  const binding = currentDesignEditorToolSessionBinding();
  return binding ? { ...headers, [DESIGN_EDITOR_SESSION_BINDING_HEADER]: binding } : { ...headers };
}

export function appendDesignEditorToolSessionBinding(url: string): string {
  const binding = currentDesignEditorToolSessionBinding();
  if (!binding) return url;
  const resolved = new URL(url, window.location.origin);
  resolved.searchParams.set(DESIGN_EDITOR_SESSION_BINDING_QUERY, binding);
  return `${resolved.pathname}${resolved.search}${resolved.hash}`;
}
