import type { ReactNode } from 'react';
import type {
  DashboardDocumentBlockView,
  WorkspaceDashboardOverviewView,
} from './dashboard-overview-reader.js';

export type BlockRenderer = (block: DashboardDocumentBlockView) => ReactNode;

export interface PluginContext {
  teamId: string;
}

export type PluginShellProps = {
  children: ReactNode;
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
   * Fiber-aware shell: React treats this as a proper component node.
   * Supports async (RSC), Suspense, and per-plugin error boundaries.
   * Preferred over wrapViewer.
   */
  ShellComponent?: (props: PluginShellProps) => ReactNode | Promise<ReactNode>;
  /** @deprecated Use ShellComponent for Fiber-aware wrapping */
  wrapViewer?(
    node: ReactNode,
    overview: WorkspaceDashboardOverviewView,
  ): ReactNode;
}

export interface DocumentViewerPluginRegistry {
  get(id: string): DocumentViewerPlugin | undefined;
}
