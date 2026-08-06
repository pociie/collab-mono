import type { Provider } from '@nestjs/common';
import { RunStoreService } from '../adapters/outbound/memory/run-store.service.js';
import { RunQualityObserverService } from '../adapters/outbound/quality/run-quality-observer.service.js';
import { RunSessionPersistenceService } from '../adapters/outbound/session/run-session-persistence.service.js';
import { RunGatewayPublisherService } from '../adapters/outbound/socket/run-gateway-publisher.service.js';
import {
  RUN_GATEWAY_PUBLISHER,
  type RunGatewayPublisher,
} from '../application/ports/outbound/run/run-gateway-publisher.js';
import {
  RUN_QUALITY_OBSERVER,
  type RunQualityObserver,
} from '../application/ports/outbound/run/run-quality-observer.js';
import type { RunSessionPersistence } from '../application/ports/outbound/run/run-session-persistence.js';
import { RUN_STORE, type RunStore } from '../application/ports/outbound/run/run-store.js';
import { RUN_SESSION_PERSISTENCE } from '../application/ports/outbound/session/session-persistence.js';
import { RunRegistryService } from '../application/use-cases/chat-prompt/run/run-registry.service.js';
import { PromptRunShadowModeBindingLifetimeOwner } from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';

export const PROMPT_RUN_REGISTRY_PROVIDERS: Provider[] = [
  {
    provide: RunRegistryService,
    inject: [
      RUN_STORE,
      RUN_GATEWAY_PUBLISHER,
      RUN_SESSION_PERSISTENCE,
      RUN_QUALITY_OBSERVER,
      PromptRunShadowModeBindingLifetimeOwner,
    ],
    useFactory: (
      store: RunStore,
      publisher: RunGatewayPublisher,
      persistence: RunSessionPersistence,
      qualityObserver: RunQualityObserver,
      shadowBindingLifetime: PromptRunShadowModeBindingLifetimeOwner,
    ) =>
      new RunRegistryService(store, publisher, persistence, qualityObserver, shadowBindingLifetime),
  },
  {
    provide: RUN_STORE,
    useClass: RunStoreService,
  },
  {
    provide: RUN_GATEWAY_PUBLISHER,
    useClass: RunGatewayPublisherService,
  },
  {
    provide: RUN_SESSION_PERSISTENCE,
    useClass: RunSessionPersistenceService,
  },
  {
    provide: RUN_QUALITY_OBSERVER,
    useClass: RunQualityObserverService,
  },
];
