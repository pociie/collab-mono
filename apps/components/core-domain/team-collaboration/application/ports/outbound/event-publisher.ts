import type { MemberRole } from '../../../domain/team/team-role.js';

export type TeamDomainEvent =
  | {
      kind: 'TeamFounded';
      teamId: string;
      name: string;
      handle: string;
      founderUserId: string;
      occurredAt: Date;
    }
  | {
      kind: 'ProjectEnrolled';
      teamId: string;
      projectId: string;
      name: string;
      occurredAt: Date;
    }
  | {
      kind: 'MemberEnrolled';
      teamId: string;
      userId: string;
      role: MemberRole;
      occurredAt: Date;
    };

export interface EventPublisher {
  publish(event: TeamDomainEvent): Promise<void>;
}
