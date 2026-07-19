import type {
  ChatRenderableComponentDescriptor,
} from '../../../domain/prompt-run/index.js';
import type {
  ClientSocketEvent,
} from './client-socket-event.js';

export class ChatComponentSocketEvents {
  static ready(component: ChatRenderableComponentDescriptor): ClientSocketEvent {
    return {
      event: 'chat_component_ready',
      payload: { component },
    };
  }

  static updated(component: ChatRenderableComponentDescriptor): ClientSocketEvent {
    return {
      event: 'chat_component_updated',
      payload: { component },
    };
  }

  static removed(component: ChatRenderableComponentDescriptor): ClientSocketEvent {
    return {
      event: 'chat_component_removed',
      payload: { component },
    };
  }
}
