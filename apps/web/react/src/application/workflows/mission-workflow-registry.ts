import type { WorkflowRegistry, WorkflowDefinition } from '@collab/feature-conversation';

export class MissionWorkflowRegistry implements WorkflowRegistry {
  private readonly definitions = new Map<string, WorkflowDefinition>();

  register(definition: WorkflowDefinition): void {
    this.definitions.set(definition.id, definition);
  }

  findDefinition(workflowId: string): WorkflowDefinition | undefined {
    return this.definitions.get(workflowId);
  }

  clear(): void {
    this.definitions.clear();
  }
}

export const missionWorkflowRegistry = new MissionWorkflowRegistry();
