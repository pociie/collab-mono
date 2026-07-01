import type {
  AgentRuntimeUserProfile,
} from './runtime-read-model.js';

export const AGENT_RUNTIME_PROFILE_READER = Symbol('AGENT_RUNTIME_PROFILE_READER');

export interface AgentRuntimeProfileReader {
  read(userId: string): Promise<AgentRuntimeUserProfile | undefined>;
}
