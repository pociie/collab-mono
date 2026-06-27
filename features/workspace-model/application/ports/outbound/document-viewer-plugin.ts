import type {
  DashboardDocumentBlockView,
  WorkspaceDashboardOverviewView,
} from './dashboard-overview-reader.js';

export type RenderableNode = unknown;

export type BlockRenderer = (block: DashboardDocumentBlockView) => RenderableNode;

export interface PluginContext {
  teamId: string;
}

export type PluginShellProps = {
  children: RenderableNode;
  overview: WorkspaceDashboardOverviewView;
};

export interface DocumentViewerPlugin {
  id: string;
  transformOverview?(
    overview: WorkspaceDashboardOverviewView,
    ctx: PluginContext,
  ): Promise<WorkspaceDashboardOverviewView>;
  blockRenderers?: Partial<Record<string, BlockRenderer>>;
  /**
   * Adapter-aware shell. React/RSC adapters may treat this as a Fiber node;
   * other adapters can interpret RenderableNode differently.
   * Preferred over wrapViewer.
   */
  ShellComponent?: (props: PluginShellProps) => RenderableNode | Promise<RenderableNode>;
  /** @deprecated Use ShellComponent for Fiber-aware wrapping */
  wrapViewer?(
    node: RenderableNode,
    overview: WorkspaceDashboardOverviewView,
  ): RenderableNode;
}

export interface DocumentViewerPluginRegistry {
  get(id: string): DocumentViewerPlugin | undefined;
}
