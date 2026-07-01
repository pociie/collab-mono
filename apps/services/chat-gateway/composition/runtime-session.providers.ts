import type { Provider } from '@nestjs/common';
import {
  runtimeSessionAdapters,
} from '@collab/feature-agent-runtime/composition';
import { LocalHandoffReloadRequestStoreService } from '../adapters/outbound/session/local-handoff-reload-request-store.service.js';
import { LocalSessionPersistenceResolverService } from '../adapters/outbound/session/local-session-persistence-resolver.service.js';
import {
  HANDOFF_RELOAD_REQUEST_STORE,
} from '../application/ports/outbound/session/handoff-reload-request-store.js';
import {
  RUN_SESSION_PERSISTENCE_RESOLVER,
} from '../application/ports/outbound/session/session-persistence.js';

export const RUNTIME_SESSION_PROVIDERS: Provider[] = [
  {
    provide: RUN_SESSION_PERSISTENCE_RESOLVER,
    useFactory: () => {
      const adapters = runtimeSessionAdapters();
      return new LocalSessionPersistenceResolverService({
        create: input => adapters.createLocalSessionRecallStore(input),
      });
    },
  },
  {
    provide: HANDOFF_RELOAD_REQUEST_STORE,
    useClass: LocalHandoffReloadRequestStoreService,
  },
];
