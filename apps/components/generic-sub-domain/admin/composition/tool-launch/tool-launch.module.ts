import { Module } from '@nestjs/common';
import { PersonalSettingsModule } from '../personal-settings/personal-settings.module.js';
import { TOOL_LAUNCH_PROVIDERS } from './tool-launch.providers.js';

@Module({
  imports: [PersonalSettingsModule],
  providers: TOOL_LAUNCH_PROVIDERS,
  exports: TOOL_LAUNCH_PROVIDERS,
})
export class ToolLaunchModule {}
