export function resolveDesignEditorChatApi(environment: NodeJS.ProcessEnv = process.env): string {
  const configured = environment.COLLAB_CHAT_API?.trim();
  if (configured) return configured.replace(/\/$/, '');

  const port = environment.CHAT_PORT?.trim() || '3001';
  return `http://localhost:${port}`;
}

export function resolveDesignEditorChatNamespace(
  environment: NodeJS.ProcessEnv = process.env,
): string {
  const base = resolveDesignEditorChatApi(environment);
  return base.endsWith('/chat') ? base : `${base}/chat`;
}
