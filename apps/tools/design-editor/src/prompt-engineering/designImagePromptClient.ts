import type {
  DesignDirectionPlan,
  DesignIdeationBrief,
  DesignImagePromptPlan,
} from '../ideation/designIdeationModel';
import { designEditorToolSessionHeaders } from '../mcp/toolSessionBinding';

export async function createDesignImagePromptPlan(input: {
  requestId: string;
  brief: DesignIdeationBrief;
  target?: DesignIdeationBrief['targetSnapshot'];
  directions: DesignDirectionPlan[];
  targetCount: number;
  aspectRatios: string[];
}): Promise<DesignImagePromptPlan> {
  const response = await fetch('/api/design-image-prompt', {
    method: 'POST',
    headers: designEditorToolSessionHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(input),
  });
  const payload = (await response.json()) as {
    ok?: boolean;
    summary?: string;
    imagePromptPlan?: DesignImagePromptPlan;
  };
  if (!response.ok || !payload.ok || !payload.imagePromptPlan) {
    throw new Error(
      payload.summary?.trim() || `Design image prompt planning failed: HTTP ${response.status}`,
    );
  }
  return payload.imagePromptPlan;
}
