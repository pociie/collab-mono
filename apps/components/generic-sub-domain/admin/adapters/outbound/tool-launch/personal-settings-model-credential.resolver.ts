import { Inject, Injectable } from '@nestjs/common';
import type {
  ModelCredentialResolution,
  ModelCredentialResolver,
} from '../../../application/ports/outbound/model-credential-resolver.js';
import { PersonalSettingsService } from '../personal-settings/personal-settings.service.js';

@Injectable()
export class PersonalSettingsModelCredentialResolver implements ModelCredentialResolver {
  constructor(
    @Inject(PersonalSettingsService)
    private readonly personalSettings: PersonalSettingsService,
  ) {}

  async resolve(input: {
    userId: string;
    connectionRef: string;
  }): Promise<ModelCredentialResolution | undefined> {
    const credential = this.personalSettings.resolveModelCredential(
      input.userId,
      input.connectionRef,
    );
    if (!credential?.verified) return undefined;
    return {
      connectionRef: input.connectionRef,
      providerId: credential.providerId,
      credentialStatus: 'ready',
      capabilities: credential.capabilities,
      availableModels: credential.availableModels,
      secret: credential.secret,
      credentialRevision: credential.revision,
    };
  }
}
