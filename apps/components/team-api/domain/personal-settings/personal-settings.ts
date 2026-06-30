import { z } from 'zod';

export const PersonalSettingsSchema = z.object({
  userId:              z.string(),
  activeTeamId:        z.string(),
  activeProjectId:     z.string(),
  assignedWorkAreaIds: z.array(z.string()),
  role:                z.string().optional(),
  slotPluginMap:       z.record(z.string(), z.array(z.string())).optional().default({}),
});

export type PersonalSettingsDto = z.infer<typeof PersonalSettingsSchema>;

export function parsePersonalSettings(raw: unknown): PersonalSettingsDto {
  return PersonalSettingsSchema.parse(raw);
}

export const UpdatePersonalSettingsSchema = z.object({
  userId:              z.string(),
  activeTeamId:        z.string().optional(),
  activeProjectId:     z.string().optional(),
  assignedWorkAreaIds: z.array(z.string()).optional(),
  role:                z.string().optional(),
  slotPluginMap:       z.record(z.string(), z.array(z.string())).optional(),
});

export type UpdatePersonalSettingsDto = z.infer<typeof UpdatePersonalSettingsSchema>;
