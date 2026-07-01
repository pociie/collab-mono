import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  WORKSPACE_PREPARED_GRAPH,
  type WorkspacePreparedGraph,
} from '../../../../composition/runtime/workspace-runtime.tokens.js';
import { ReadWorkspaceHealthQuery } from './queries.js';

@QueryHandler(ReadWorkspaceHealthQuery)
export class ReadWorkspaceHealthHandler implements IQueryHandler<ReadWorkspaceHealthQuery> {
  constructor(
    @Inject(WORKSPACE_PREPARED_GRAPH)
    private readonly preparedGraph: WorkspacePreparedGraph,
  ) {}
  async execute() {
    return { ok: true, graphReady: this.preparedGraph.isReady() };
  }
}

export const documentGraphRuntimeQueryHandlers = [
  ReadWorkspaceHealthHandler,
];
