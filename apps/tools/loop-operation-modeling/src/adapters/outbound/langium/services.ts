import {
  createDefaultCoreModule,
  createDefaultSharedCoreModule,
  EmptyFileSystem,
  inject,
  type LangiumCoreServices,
  type LangiumSharedCoreServices,
} from 'langium';

import {
  LoopOperationModelingGeneratedModule,
  LoopOperationModelingGeneratedSharedModule,
} from './generated/module.js';

export interface LoopOperationModelingServices {
  readonly shared: LangiumSharedCoreServices;
  readonly language: LangiumCoreServices;
}

export const createLoopOperationModelingServices = (): LoopOperationModelingServices => {
  const shared = inject(
    createDefaultSharedCoreModule(EmptyFileSystem),
    LoopOperationModelingGeneratedSharedModule,
  );
  const language = inject(
    createDefaultCoreModule({ shared }),
    LoopOperationModelingGeneratedModule,
  );
  shared.ServiceRegistry.register(language);
  return { shared, language };
};
