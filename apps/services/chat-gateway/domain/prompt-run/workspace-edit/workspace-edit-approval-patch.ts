import type {
  WorkspaceEditApprovalFilePlan,
  WorkspaceEditApprovalRequestProjectionSnapshot,
} from './workspace-edit-approval-request-types.js';

const MAX_APPROVAL_PATCH_CHARS = 8_000;

export class WorkspaceEditApprovalPatch {
  private constructor(
    private readonly path: string,
    private readonly action: WorkspaceEditApprovalFilePlan['action'],
    private readonly content: string,
  ) {}

  static forFile(file: WorkspaceEditApprovalFilePlan): WorkspaceEditApprovalPatch {
    return new WorkspaceEditApprovalPatch(file.path, file.action, file.content ?? '');
  }

  snapshot(): WorkspaceEditApprovalRequestProjectionSnapshot['files'][number] {
    return {
      path: this.path,
      action: this.action,
      patch: this.diffText(),
    };
  }

  private diffText(): string {
    const header = this.action === 'create'
      ? `--- /dev/null\n+++ b/${this.path}`
      : `--- a/${this.path}\n+++ b/${this.path}`;
    const slice = this.content.length > MAX_APPROVAL_PATCH_CHARS
      ? `${this.content.slice(0, MAX_APPROVAL_PATCH_CHARS)}\n… (생략됨)`
      : this.content;
    const body = slice.split('\n').map(line => `+${line}`).join('\n');
    return `${header}\n${body}`;
  }
}
