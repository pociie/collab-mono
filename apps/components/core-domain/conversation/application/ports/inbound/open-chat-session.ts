import type { Channel, ChannelMode } from '../../../domain/channel/index.js';

export type OpenChatSessionInput = {
  id: string;
  mode: ChannelMode;
  participantIds: string[];
  purpose?: string;
  workflowRef?: string;
};

export type OpenedChatSession = Channel;

export interface OpenChatSession {
  conduct(input: OpenChatSessionInput): OpenedChatSession;
}
