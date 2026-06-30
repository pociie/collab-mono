import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import {
  WORKSPACE_PREPARED_GRAPH,
  type WorkspacePreparedGraph,
} from '../../../../composition/runtime/workspace-runtime.tokens.js';
import {
  ClearPreparedGraphCommand,
  SetPreparedGraphCommand,
} from './commands.js';

@CommandHandler(SetPreparedGraphCommand)
export class SetPreparedGraphHandler implements ICommandHandler<SetPreparedGraphCommand> {
  constructor(
    @Inject(WORKSPACE_PREPARED_GRAPH)
    private readonly preparedGraph: WorkspacePreparedGraph,
  ) {}
  async execute(command: SetPreparedGraphCommand) {
    this.preparedGraph.set(command.graph);
    return { ok: true };
  }
}

@CommandHandler(ClearPreparedGraphCommand)
export class ClearPreparedGraphHandler implements ICommandHandler<ClearPreparedGraphCommand> {
  constructor(
    @Inject(WORKSPACE_PREPARED_GRAPH)
    private readonly preparedGraph: WorkspacePreparedGraph,
  ) {}
  async execute() {
    this.preparedGraph.clear();
    return { ok: true };
  }
}

export const documentGraphRuntimeCommandHandlers = [
  SetPreparedGraphHandler,
  ClearPreparedGraphHandler,
];
