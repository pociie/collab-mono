import { Inject, Injectable, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { createHash } from 'node:crypto';
import { PrismaClient } from '../../generated/prisma/client.js';
import { REPORTING_RUNTIME_OPTIONS } from './reporting-runtime.config.js';
import {
  ReportingRuntimeConfigurationError,
  type ReportingRuntimeOptions,
} from './reporting-runtime.options.js';

type SharedClientState = {
  readonly client: PrismaClient;
  readonly configurationKey: string;
  references: number;
  connected: boolean;
  connection?: Promise<void>;
  disconnection?: Promise<void>;
};

let sharedClientState: SharedClientState | undefined;

export class ReportingDatabaseUnavailableError extends Error {
  constructor() {
    super('Reporting database is unavailable');
    this.name = 'ReportingDatabaseUnavailableError';
  }
}

@Injectable()
export class ReportingPrismaClientService implements OnModuleInit, OnModuleDestroy {
  private state: SharedClientState | undefined;

  constructor(
    @Inject(REPORTING_RUNTIME_OPTIONS)
    private readonly options: ReportingRuntimeOptions,
  ) {}

  async onModuleInit(): Promise<void> {
    if (this.options.persistence.driver === 'memory') return;
    if (this.state) return;

    const database = this.options.persistence.database;
    const configurationKey = createHash('sha256').update(JSON.stringify(database)).digest('hex');
    const state = getOrCreateSharedClient({
      configurationKey,
      database,
    });

    state.references += 1;
    this.state = state;
    try {
      await connect(state);
    } catch {
      this.releaseReference();
      throw new ReportingDatabaseUnavailableError();
    }
  }

  async onModuleDestroy(): Promise<void> {
    const state = this.releaseReference();
    if (!state) return;

    try {
      await disconnectIfUnused(state);
    } catch {
      throw new ReportingDatabaseUnavailableError();
    }
  }

  client(): PrismaClient {
    if (!this.state?.connected) throw new ReportingDatabaseUnavailableError();
    return this.state.client;
  }

  async isReady(): Promise<boolean> {
    if (this.options.persistence.driver === 'memory') return true;
    if (!this.state?.connected) return false;

    try {
      await this.state.client.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  private releaseReference(): SharedClientState | undefined {
    const state = this.state;
    if (!state) return undefined;
    this.state = undefined;
    state.references = Math.max(0, state.references - 1);
    return state;
  }
}

function getOrCreateSharedClient(input: {
  readonly configurationKey: string;
  readonly database: Extract<
    ReportingRuntimeOptions['persistence'],
    { readonly driver: 'postgresql' }
  >['database'];
}): SharedClientState {
  if (sharedClientState) {
    if (sharedClientState.configurationKey !== input.configurationKey) {
      throw new ReportingRuntimeConfigurationError();
    }
    return sharedClientState;
  }

  const adapter = new PrismaPg({
    connectionString: input.database.url,
    max: input.database.poolMax,
    connectionTimeoutMillis: input.database.connectionTimeoutMillis,
    idleTimeoutMillis: input.database.idleTimeoutMillis,
  });
  sharedClientState = {
    client: new PrismaClient({ adapter }),
    configurationKey: input.configurationKey,
    references: 0,
    connected: false,
  };
  return sharedClientState;
}

async function connect(state: SharedClientState): Promise<void> {
  if (state.disconnection) await state.disconnection;
  if (state.connected) return;
  state.connection ??= state.client
    .$connect()
    .then(() => {
      state.connected = true;
    })
    .finally(() => {
      state.connection = undefined;
    });
  await state.connection;
}

async function disconnectIfUnused(state: SharedClientState): Promise<void> {
  if (state.references > 0) return;
  if (state.connection) await state.connection;
  if (state.references > 0 || !state.connected) return;

  state.disconnection ??= state.client.$disconnect().finally(() => {
    state.connected = false;
    state.disconnection = undefined;
  });
  await state.disconnection;
}
