import { describe, expect, it } from 'vitest';
import {
  createConfigureHarnessMetricsUseCase,
  DefaultHarnessMetricConfigurationMaterialAssembler,
  HarnessMetricConfigurationMaterial,
  HarnessMetricConfigurationRunner,
  type HarnessMetricConfigOutcomeAssembly,
  type HarnessMetricConfigurationMaterialAssembly,
} from '../application/use-cases/configure-harness-metrics-use-case.js';
import type { HarnessMetricConfigRepository } from '../application/ports/outbound/repositories.js';
import type { HarnessMetricConfig } from '../domain/preset/index.js';

const config = (input: {
  readonly id: HarnessMetricConfig['id'];
  readonly enabled: boolean;
}): HarnessMetricConfig => ({
  id: input.id,
  gate: 'Correctness',
  mod: 'WORKFLOW',
  label: input.id,
  defaultWarnThreshold: '>= 1',
  enabled: input.enabled,
});

describe('createConfigureHarnessMetricsUseCase', () => {
  it('applies updates through a configuration material backed by the catalog domain root', () => {
    let savedConfigs: readonly HarnessMetricConfig[] = [];
    const repo: HarnessMetricConfigRepository = {
      findAll: () => [
        config({ id: 'workflow.needs_review_ratio', enabled: true }),
      ],
      saveAll: configs => {
        savedConfigs = configs;
      },
    };

    const material = HarnessMetricConfigurationMaterial.from({
      configs: repo.findAll(),
      updates: [
        {
          id: 'workflow.needs_review_ratio',
          enabled: false,
        },
      ],
    });
    const changes = material.apply();
    repo.saveAll([...material.snapshot()]);

    expect(changes.updatedCount()).toBe(1);
    expect(savedConfigs[0]).toEqual(expect.objectContaining({
      id: 'workflow.needs_review_ratio',
      enabled: false,
    }));
  });

  it('exposes metric configuration through an application runner collaborator', () => {
    const repo: HarnessMetricConfigRepository = {
      findAll: () => [
        config({ id: 'workflow.low_confidence_ratio', enabled: false }),
      ],
      saveAll: () => {},
    };

    expect(new HarnessMetricConfigurationRunner({
      catalogSource: repo,
      catalogWriter: repo,
    }).configure([
      {
        id: 'workflow.low_confidence_ratio',
        enabled: true,
      },
    ])).toEqual({ updatedCount: 1 });
  });

  it('assembles configuration material and outcome through injected collaborators', () => {
    const received: unknown[] = [];
    let savedConfigs: readonly HarnessMetricConfig[] = [];
    const repo: HarnessMetricConfigRepository = {
      findAll: () => [
        config({ id: 'workflow.low_confidence_ratio', enabled: false }),
      ],
      saveAll: configs => {
        savedConfigs = configs;
      },
    };
    const defaultMaterialAssembler = new DefaultHarnessMetricConfigurationMaterialAssembler();
    const materialAssembler: HarnessMetricConfigurationMaterialAssembly = {
      assemble(input) {
        received.push({
          stage: 'material',
          configCount: input.configs.length,
          updateCount: input.updates.length,
        });
        return defaultMaterialAssembler.assemble(input);
      },
    };
    const outcomeAssembler: HarnessMetricConfigOutcomeAssembly = {
      assemble(input) {
        received.push({
          stage: 'outcome',
          updatedCount: input.changes.updatedCount(),
        });
        return {
          updatedCount: input.changes.updatedCount() + 10,
        };
      },
    };

    const outcome = new HarnessMetricConfigurationRunner({
      catalogSource: repo,
      catalogWriter: repo,
      materialAssembler,
      outcomeAssembler,
    }).configure([
      {
        id: 'workflow.low_confidence_ratio',
        enabled: true,
      },
    ]);

    expect(outcome).toEqual({ updatedCount: 11 });
    expect(savedConfigs[0]).toEqual(expect.objectContaining({
      id: 'workflow.low_confidence_ratio',
      enabled: true,
    }));
    expect(received).toEqual([
      {
        stage: 'material',
        configCount: 1,
        updateCount: 1,
      },
      {
        stage: 'outcome',
        updatedCount: 1,
      },
    ]);
  });

  it('returns the count changed by the HarnessMetricCatalog domain root', () => {
    let savedConfigs: readonly HarnessMetricConfig[] = [];
    const repo: HarnessMetricConfigRepository = {
      findAll: () => [
        config({ id: 'workflow.needs_review_ratio', enabled: true }),
      ],
      saveAll: configs => {
        savedConfigs = configs;
      },
    };
    const useCase = createConfigureHarnessMetricsUseCase(repo);

    const outcome = useCase.conduct({
      updates: [
        {
          id: 'workflow.needs_review_ratio',
          enabled: false,
        },
        {
          id: 'workflow.low_confidence_ratio',
          enabled: true,
        },
      ],
    });

    expect(outcome).toEqual({ updatedCount: 1 });
    expect(savedConfigs).toEqual([
      expect.objectContaining({
        id: 'workflow.needs_review_ratio',
        enabled: false,
      }),
    ]);
  });
});
