export type ToolSurfaceHealthResult =
  | { ok: true; status: 'reachable'; message: string }
  | { ok: false; status: 'not-running' | 'blocked'; message: string };

export type ToolSurfaceHealthPort = {
  checkUrl(url: string): Promise<ToolSurfaceHealthResult>;
};
