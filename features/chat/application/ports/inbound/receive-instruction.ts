export type InstructionAccepted = {
  outcome: 'accepted';
  channelId: string;
  exchangeId: string;
  executionId: string;
};

export type InstructionForked = {
  outcome: 'forked';
  parentChannelId: string;
  childChannelId: string;
  exchangeId: string;
  executionId: string;
};

export type InstructionOutcome = InstructionAccepted | InstructionForked;

export interface ReceiveInstruction {
  conduct(input: {
    channelId: string;
    content: string;
    authorId: string;
    ids: { exchangeId: string; executionId: string; childChannelId?: string };
  }): InstructionOutcome;
}
