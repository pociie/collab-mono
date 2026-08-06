import type {
  DesignConceptGenerationChannels,
  DesignConceptGenerationState,
} from './design-concept-contracts.js';

export interface DesignConceptGenerationChannelInput {
  state: DesignConceptGenerationState;
  reason?: string;
  resultCount: number;
}

export function composeDesignConceptGenerationState(input: {
  executable: DesignConceptGenerationChannelInput;
  image: DesignConceptGenerationChannelInput;
}): {
  generationState: DesignConceptGenerationState;
  generationReason?: string;
  generationChannels: DesignConceptGenerationChannels;
} {
  const channels: DesignConceptGenerationChannels = {
    executable: channelState(input.executable),
    image: channelState(input.image),
  };
  const resultCount = input.executable.resultCount + input.image.resultCount;
  const states = [input.executable.state, input.image.state];
  let generationState: DesignConceptGenerationState;

  if (states.every(state => state === 'completed')) {
    generationState = 'completed';
  } else if (resultCount > 0) {
    generationState = 'partial';
  } else if (states.includes('generating')) {
    generationState = 'generating';
  } else if (states.includes('planned')) {
    generationState = 'planned';
  } else if (states.includes('blocked')) {
    generationState = 'blocked';
  } else if (states.includes('failed')) {
    generationState = 'failed';
  } else if (states.every(state => state === 'cancelled')) {
    generationState = 'cancelled';
  } else {
    generationState = 'unavailable';
  }

  const generationReason = [input.executable.reason, input.image.reason]
    .filter((reason): reason is string => Boolean(reason))
    .join(' | ');

  return {
    generationState,
    generationReason: generationReason || undefined,
    generationChannels: channels,
  };
}

function channelState(
  input: DesignConceptGenerationChannelInput,
): DesignConceptGenerationChannels['executable'] {
  return {
    state: input.state,
    ...(input.reason ? { reason: input.reason } : {}),
  };
}
