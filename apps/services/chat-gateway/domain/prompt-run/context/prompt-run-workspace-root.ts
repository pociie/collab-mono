export type PromptRunWorkspaceRootStep =
  | {
      readonly kind: 'available';
      readonly path: string;
    }
  | {
      readonly kind: 'unavailable';
    };

export class PromptRunWorkspaceRoot {
  private readonly normalizedPath: string | undefined;

  private constructor(workspacePath: string | undefined) {
    const path = workspacePath?.trim();
    this.normalizedPath = path ? path : undefined;
  }

  static from(workspacePath: string | undefined): PromptRunWorkspaceRoot {
    return new PromptRunWorkspaceRoot(workspacePath);
  }

  path(): string | undefined {
    return this.normalizedPath;
  }

  step(): PromptRunWorkspaceRootStep {
    return this.normalizedPath
      ? {
          kind: 'available',
          path: this.normalizedPath,
        }
      : {
          kind: 'unavailable',
        };
  }

  isAvailable(): boolean {
    return this.path() !== undefined;
  }
}
