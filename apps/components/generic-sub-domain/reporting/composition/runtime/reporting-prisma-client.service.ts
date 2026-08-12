import { Inject, Injectable, type OnApplicationShutdown, type OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';
import { REPORTING_RUNTIME_OPTIONS } from './reporting-runtime.config.js';
import type { ReportingRuntimeOptions } from './reporting-runtime.options.js';

export class ReportingDatabaseUnavailableError extends Error {
  constructor() {
    super('Reporting database is unavailable');
    this.name = 'ReportingDatabaseUnavailableError';
  }
}

@Injectable()
export class ReportingPrismaClientService implements OnModuleInit, OnApplicationShutdown {
  private readonly prisma: PrismaClient | undefined;
  private connected = false;

  constructor(
    @Inject(REPORTING_RUNTIME_OPTIONS)
    private readonly options: ReportingRuntimeOptions,
  ) {
    if (options.persistence.driver === 'memory') return;
    const database = options.persistence.database;
    this.prisma = new PrismaClient({
      adapter: new PrismaPg({
        connectionString: database.url,
        max: database.poolMax,
        connectionTimeoutMillis: database.connectionTimeoutMillis,
        idleTimeoutMillis: database.idleTimeoutMillis,
      }),
    });
  }

  async onModuleInit(): Promise<void> {
    const prisma = this.prisma;
    if (!prisma || this.connected) return;

    try {
      await prisma.$connect();
      this.connected = true;
    } catch {
      await prisma.$disconnect().catch(() => undefined);
      throw new ReportingDatabaseUnavailableError();
    }
  }

  async onApplicationShutdown(): Promise<void> {
    const prisma = this.prisma;
    if (!prisma) return;

    try {
      await prisma.$disconnect();
      this.connected = false;
    } catch {
      throw new ReportingDatabaseUnavailableError();
    }
  }

  client(): PrismaClient {
    if (!this.prisma) throw new ReportingDatabaseUnavailableError();
    return this.prisma;
  }

  async isReady(): Promise<boolean> {
    if (this.options.persistence.driver === 'memory') return true;
    if (!this.prisma || !this.connected) return false;

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}
