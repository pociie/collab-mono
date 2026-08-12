import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
import { join } from 'node:path';
import { Pool } from 'pg';
import { ReportingPrismaClientService } from '../../composition/runtime/reporting-prisma-client.service.js';
import type { ReportingRuntimeOptions } from '../../composition/runtime/reporting-runtime.options.js';

export const POSTGRESQL_TEST_IMAGE = 'postgres:17.10-alpine3.23';

export interface PostgresqlTestEnvironmentObservation {
  readonly image: string;
  readonly emptySchemaTableCount: number;
  readonly appliedMigrationNames: readonly string[];
  readonly containerStartupMilliseconds: number;
  readonly migrationMilliseconds: number;
}

export class PostgresqlTestEnvironment {
  private constructor(
    private readonly container: StartedPostgreSqlContainer,
    private databaseService: ReportingPrismaClientService,
    readonly observation: PostgresqlTestEnvironmentObservation,
  ) {}

  static async start(packageRoot: string): Promise<PostgresqlTestEnvironment> {
    let container: StartedPostgreSqlContainer | undefined;
    let databaseService: ReportingPrismaClientService | undefined;

    try {
      const containerStartedAt = performance.now();
      container = await new PostgreSqlContainer(POSTGRESQL_TEST_IMAGE)
        .withDatabase('reporting')
        .withUsername('reporting')
        .withPassword('reporting-test')
        .start();
      const containerStartupMilliseconds = performance.now() - containerStartedAt;
      const connectionString = container.getConnectionUri();
      const emptySchemaTableCount = await countPublicTables(connectionString);

      const migrationStartedAt = performance.now();
      execFileSync(
        join(packageRoot, '../../../../node_modules/.bin/prisma'),
        ['migrate', 'deploy', '--config', 'prisma.config.ts'],
        {
          cwd: packageRoot,
          env: { ...process.env, DATABASE_URL: connectionString },
          stdio: 'pipe',
        },
      );
      const migrationMilliseconds = performance.now() - migrationStartedAt;
      const appliedMigrationNames = await readAppliedMigrationNames(connectionString);

      databaseService = new ReportingPrismaClientService(runtimeOptions(connectionString));
      await databaseService.onModuleInit();

      return new PostgresqlTestEnvironment(container, databaseService, {
        image: POSTGRESQL_TEST_IMAGE,
        emptySchemaTableCount,
        appliedMigrationNames,
        containerStartupMilliseconds,
        migrationMilliseconds,
      });
    } catch (error) {
      await closeResources(databaseService, container);
      throw error;
    }
  }

  client(): ReturnType<ReportingPrismaClientService['client']> {
    return this.databaseService.client();
  }

  connectionString(): string {
    return this.container.getConnectionUri();
  }

  async reset(): Promise<void> {
    await this.client().$transaction([
      this.client().reportEventRecord.deleteMany(),
      this.client().reportStream.deleteMany(),
    ]);
  }

  async assertClean(): Promise<void> {
    const [eventCount, streamCount] = await Promise.all([
      this.client().reportEventRecord.count(),
      this.client().reportStream.count(),
    ]);
    if (eventCount !== 0 || streamCount !== 0) {
      throw new Error(
        `PostgreSQL test isolation failed: ${eventCount} event rows and ${streamCount} stream rows remain`,
      );
    }
  }

  async restartDatabaseService(): Promise<void> {
    await this.databaseService.onApplicationShutdown();
    const restarted = new ReportingPrismaClientService(runtimeOptions(this.connectionString()));
    try {
      await restarted.onModuleInit();
      this.databaseService = restarted;
    } catch (error) {
      await restarted.onApplicationShutdown();
      throw error;
    }
  }

  async stop(): Promise<void> {
    await closeResources(this.databaseService, this.container);
  }
}

async function countPublicTables(connectionString: string): Promise<number> {
  const pool = new Pool({ connectionString });
  try {
    const result = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM information_schema.tables WHERE table_schema = 'public'",
    );
    return Number(result.rows[0]?.count ?? Number.NaN);
  } finally {
    await pool.end();
  }
}

async function readAppliedMigrationNames(connectionString: string): Promise<string[]> {
  const pool = new Pool({ connectionString });
  try {
    const result = await pool.query<{ migration_name: string }>(
      'SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name',
    );
    return result.rows.map(row => row.migration_name);
  } finally {
    await pool.end();
  }
}

async function closeResources(
  databaseService: ReportingPrismaClientService | undefined,
  container: StartedPostgreSqlContainer | undefined,
): Promise<void> {
  const errors: unknown[] = [];
  if (databaseService) {
    try {
      await databaseService.onApplicationShutdown();
    } catch (error) {
      errors.push(error);
    }
  }
  if (container) {
    try {
      await container.stop();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length > 0) {
    throw new AggregateError(errors, 'Failed to close PostgreSQL test resources');
  }
}

function runtimeOptions(url: string): ReportingRuntimeOptions {
  return {
    nodeEnvironment: 'test',
    http: { port: 3004 },
    grpc: { url: '0.0.0.0:5001' },
    persistence: {
      driver: 'postgresql',
      database: {
        url,
        poolMax: 5,
        connectionTimeoutMillis: 5_000,
        idleTimeoutMillis: 10_000,
      },
    },
    security: {
      trustedOrigins: ['https://collab.example'],
      adminOrigin: 'https://admin.internal',
      serviceIdentities: [],
    },
  };
}
