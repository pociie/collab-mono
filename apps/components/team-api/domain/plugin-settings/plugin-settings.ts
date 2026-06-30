import { z } from 'zod';

export const PluginSettingsSchema = z.object({
  userId:       z.string(),
  serviceId:    z.string(),
  slotPluginMap: z.record(z.string(), z.array(z.string())),
});

export type PluginSettingsDto = z.infer<typeof PluginSettingsSchema>;

export function parsePluginSettings(raw: unknown): PluginSettingsDto {
  return PluginSettingsSchema.parse(raw);
}
