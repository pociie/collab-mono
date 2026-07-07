import type { ChannelMode } from '../../../domain/channel/channel.js';
import type { AdjustmentResponse } from '../../../domain/execution/adjustment-surface.js';
import type { AnchorContext } from '../../../domain/thread/anchor-context.js';

export type ChatUiAction =
  | { type: 'open_chat_session'; mode: ChannelMode; purpose?: string; workflowRef?: string }
  | { type: 'publish_message'; channelId: string; content: string; anchor?: AnchorContext; threadId?: string }
  | { type: 'receive_instruction'; channelId: string; content: string }
  | { type: 'halt_execution'; executionId: string }
  | { type: 'confirm_execution_plan'; executionId: string }
  | { type: 'submit_adjustment'; adjustmentId: string; executionId: string; response: AdjustmentResponse }
  | { type: 'close_discussion'; channelId: string; anchorTargetId: string }
  | { type: 'select_child_channel'; channelId: string }
  | { type: 'close_channel'; channelId: string };
