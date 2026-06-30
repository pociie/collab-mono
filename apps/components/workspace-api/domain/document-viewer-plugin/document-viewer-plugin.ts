import type {
  DashboardDocumentBlockDto,
  WorkspaceDashboardOverviewDto,
} from '../workspace-dashboard/index.js';

export type DashboardDocumentBlockView = DashboardDocumentBlockDto;
export type WorkspaceDashboardOverviewView = WorkspaceDashboardOverviewDto;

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
  ShellComponent?: (props: PluginShellProps) => RenderableNode | Promise<RenderableNode>;
  wrapViewer?(
    node: RenderableNode,
    overview: WorkspaceDashboardOverviewView,
  ): RenderableNode;
}

export interface DocumentViewerPluginRegistry {
  get(id: string): DocumentViewerPlugin | undefined;
}

export interface WorkspaceViewerSettings {
  slotPluginMap: Record<string, string[]>;
}

export interface WorkspaceViewerSettingsReader {
  read(userId: string): Promise<WorkspaceViewerSettings>;
}
