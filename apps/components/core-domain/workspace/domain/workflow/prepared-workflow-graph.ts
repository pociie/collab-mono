export type WorkspacePreparedGraph = unknown;

export class PreparedWorkflowGraph {
  private graph: WorkspacePreparedGraph | null = null;

  set(graph: WorkspacePreparedGraph): void {
    this.graph = graph;
  }

  get(): WorkspacePreparedGraph {
    if (!this.graph) {
      throw new Error(
        'PreparedDocumentGraph not initialized. POST /admin/graph to set it.',
      );
    }
    return this.graph;
  }

  clear(): void {
    this.graph = null;
  }

  isReady(): boolean {
    return this.graph !== null;
  }
}
