import type { ConfigureHarnessMetrics, HarnessMetricConfigOutcome } from '../ports/inbound/configure-harness-metrics.js';
import type { HarnessMetricConfigRepository } from '../ports/outbound/repositories.js';
import {
  HarnessMetricCatalog,
  type HarnessMetricConfig,
  type HarnessMetricConfigurationChanges,
  type HarnessMetricConfigurationUpdate,
} from '../../domain/preset/index.js';

export interface HarnessMetricCatalogSource {
  findAll(): readonly HarnessMetricConfig[];
}

export interface HarnessMetricCatalogWriter {
  saveAll(configs: readonly HarnessMetricConfig[]): void;
}

export interface HarnessMetricConfigurationRunnerDependencies {
  readonly catalogSource: HarnessMetricCatalogSource;
  readonly catalogWriter: HarnessMetricCatalogWriter;
  readonly materialAssembler?: HarnessMetricConfigurationMaterialAssembly;
  readonly outcomeAssembler?: HarnessMetricConfigOutcomeAssembly;
}

export class HarnessMetricConfigurationMaterial {
  private readonly catalog: HarnessMetricCatalog;

  private constructor(private readonly input: {
    readonly configs: readonly HarnessMetricConfig[];
    readonly updates: readonly HarnessMetricConfigurationUpdate[];
  }) {
    this.catalog = HarnessMetricCatalog.rehydrate(input.configs);
  }

  static from(input: {
    readonly configs: readonly HarnessMetricConfig[];
    readonly updates: readonly HarnessMetricConfigurationUpdate[];
  }): HarnessMetricConfigurationMaterial {
    return new HarnessMetricConfigurationMaterial(input);
  }

  apply(): HarnessMetricConfigurationChanges {
    return this.catalog.applyConfiguration(this.input.updates);
  }

  snapshot(): readonly HarnessMetricConfig[] {
    return this.catalog.snapshot();
  }
}

export interface HarnessMetricConfigurationMaterialAssembly {
  assemble(input: {
    readonly configs: readonly HarnessMetricConfig[];
    readonly updates: readonly HarnessMetricConfigurationUpdate[];
  }): HarnessMetricConfigurationMaterial;
}

export class DefaultHarnessMetricConfigurationMaterialAssembler
implements HarnessMetricConfigurationMaterialAssembly {
  assemble(input: {
    readonly configs: readonly HarnessMetricConfig[];
    readonly updates: readonly HarnessMetricConfigurationUpdate[];
  }): HarnessMetricConfigurationMaterial {
    return HarnessMetricConfigurationMaterial.from(input);
  }
}

export interface HarnessMetricConfigOutcomeAssembly {
  assemble(input: {
    readonly changes: HarnessMetricConfigurationChanges;
  }): HarnessMetricConfigOutcome;
}

export class DefaultHarnessMetricConfigOutcomeAssembler implements HarnessMetricConfigOutcomeAssembly {
  assemble(input: {
    readonly changes: HarnessMetricConfigurationChanges;
  }): HarnessMetricConfigOutcome {
    return { updatedCount: input.changes.updatedCount() };
  }
}

export const createConfigureHarnessMetricsUseCase = (
  repo: HarnessMetricConfigRepository,
  dependencies: {
    readonly materialAssembler?: HarnessMetricConfigurationMaterialAssembly;
    readonly outcomeAssembler?: HarnessMetricConfigOutcomeAssembly;
  } = {},
): ConfigureHarnessMetrics => {
  const runner = new HarnessMetricConfigurationRunner({
    catalogSource: repo,
    catalogWriter: repo,
    materialAssembler: dependencies.materialAssembler,
    outcomeAssembler: dependencies.outcomeAssembler,
  });

  return {
    conduct({ updates }) {
      return runner.configure(updates);
    },
  };
};

export class HarnessMetricConfigurationRunner {
  private readonly materialAssembler: HarnessMetricConfigurationMaterialAssembly;
  private readonly outcomeAssembler: HarnessMetricConfigOutcomeAssembly;

  constructor(private readonly dependencies: HarnessMetricConfigurationRunnerDependencies) {
    this.materialAssembler =
      dependencies.materialAssembler ?? new DefaultHarnessMetricConfigurationMaterialAssembler();
    this.outcomeAssembler =
      dependencies.outcomeAssembler ?? new DefaultHarnessMetricConfigOutcomeAssembler();
  }

  configure(updates: readonly HarnessMetricConfigurationUpdate[]): HarnessMetricConfigOutcome {
    const material = this.materialAssembler.assemble({
      configs: this.dependencies.catalogSource.findAll(),
      updates,
    });
    const appliedChanges = material.apply();
    this.dependencies.catalogWriter.saveAll(material.snapshot());
    return this.outcomeAssembler.assemble({ changes: appliedChanges });
  }
}
