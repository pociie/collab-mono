export interface PersonalSettingsView {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
}

export interface PersonalSettingsReader {
  findByUser(userId: string): PersonalSettingsView | undefined;
}
