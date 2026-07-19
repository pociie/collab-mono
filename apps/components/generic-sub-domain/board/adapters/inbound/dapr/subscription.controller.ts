import 'reflect-metadata';
import { Controller, Get, Post, Body, HttpCode, Inject } from '@nestjs/common';
import {
  WORKSPACE_SUBSCRIPTION_DISPATCH_PORT,
  type WorkspaceSubscriptionDispatchPort,
} from '../../../composition/runtime/workspace-runtime.tokens.js';

@Controller()
export class DaprSubscriptionController {
  constructor(
    @Inject(WORKSPACE_SUBSCRIPTION_DISPATCH_PORT)
    private readonly dispatcher: WorkspaceSubscriptionDispatchPort,
  ) {}

  @Get('dapr/subscribe')
  getSubscriptions() {
    return [
      {
        pubsubname: 'pubsub',
        topic: 'workflow-events',
        route: '/workflow-events',
      },
      {
        pubsubname: 'pubsub',
        topic: 'declaration-events',
        route: '/declaration-events',
      },
    ];
  }

  @Post('workflow-events')
  @HttpCode(200)
  async handleWorkflowEvent(@Body() envelope: unknown) {
    await this.dispatcher.dispatch({
      route: 'workflow-events',
      payload: envelope,
    });
    return { status: 'SUCCESS' };
  }

  @Post('declaration-events')
  @HttpCode(200)
  async handleDeclarationEvent(@Body() envelope: unknown) {
    await this.dispatcher.dispatch({
      route: 'declaration-events',
      payload: envelope,
    });
    return { status: 'SUCCESS' };
  }
}
