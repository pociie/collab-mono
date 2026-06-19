import type { Channel, ChannelMode } from '../../../domain/index.js';

export type OpenChatSessionInput = {
  id: string;
  mode: ChannelMode;
  participantIds: string[];
  purpose?: string;
  workflowRef?: string;
};

export interface OpenChatSession {
  conduct(input: OpenChatSessionInput): Channel;
}
