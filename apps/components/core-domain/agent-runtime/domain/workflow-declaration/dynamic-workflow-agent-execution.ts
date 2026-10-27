export interface DynamicWorkflowAgentEffectClaim {
  readonly resource: string;
  readonly mode: 'read' | 'write' | 'exclusive';
}

export interface DynamicWorkflowAgentExecutionUnit {
  readonly id: string;
  readonly logicalAgentId: string;
  readonly dependsOn: readonly string[];
  readonly effectClaims?: readonly DynamicWorkflowAgentEffectClaim[];
}

export interface DynamicWorkflowAgentExecutionWave {
  readonly index: number;
  readonly unitIds: readonly string[];
}

export interface DynamicWorkflowAgentExecutionScheduleSnapshot {
  readonly status: 'ready' | 'blocked';
  readonly waves: readonly DynamicWorkflowAgentExecutionWave[];
  readonly findings: readonly string[];
}

export class DynamicWorkflowAgentExecutionSchedule {
  private constructor(private readonly value: DynamicWorkflowAgentExecutionScheduleSnapshot) {}

  static from(input: {
    readonly units: readonly DynamicWorkflowAgentExecutionUnit[];
    readonly maxConcurrency: number;
  }): DynamicWorkflowAgentExecutionSchedule {
    const findings = validateUnits(input.units);
    if (findings.length > 0) {
      return new DynamicWorkflowAgentExecutionSchedule({ status: 'blocked', waves: [], findings });
    }

    const limit = Math.max(1, Math.floor(input.maxConcurrency));
    const remaining = new Map(input.units.map(unit => [unit.id, cloneUnit(unit)]));
    const settled = new Set<string>();
    const waves: DynamicWorkflowAgentExecutionWave[] = [];

    while (remaining.size > 0) {
      const ready = [...remaining.values()].filter(unit =>
        unit.dependsOn.every(dependency => settled.has(dependency)),
      );
      const selected: DynamicWorkflowAgentExecutionUnit[] = [];
      for (const unit of ready) {
        if (selected.length >= limit) break;
        if (selected.every(candidate => mayRunTogether(candidate, unit))) selected.push(unit);
      }
      if (selected.length === 0) {
        return new DynamicWorkflowAgentExecutionSchedule({
          status: 'blocked',
          waves,
          findings: ['No dependency-safe execution frontier remains.'],
        });
      }
      waves.push({ index: waves.length, unitIds: selected.map(unit => unit.id) });
      for (const unit of selected) {
        remaining.delete(unit.id);
        settled.add(unit.id);
      }
    }
    return new DynamicWorkflowAgentExecutionSchedule({ status: 'ready', waves, findings: [] });
  }

  snapshot(): DynamicWorkflowAgentExecutionScheduleSnapshot {
    return {
      status: this.value.status,
      waves: this.value.waves.map(wave => ({ ...wave, unitIds: [...wave.unitIds] })),
      findings: [...this.value.findings],
    };
  }
}

function validateUnits(units: readonly DynamicWorkflowAgentExecutionUnit[]): readonly string[] {
  const findings: string[] = [];
  const ids = new Set<string>();
  for (const unit of units) {
    if (!unit.id || ids.has(unit.id))
      findings.push(`Execution unit id is missing or duplicated: ${unit.id}.`);
    ids.add(unit.id);
  }
  for (const unit of units) {
    for (const dependency of unit.dependsOn) {
      if (!ids.has(dependency))
        findings.push(`Execution unit ${unit.id} has unknown dependency ${dependency}.`);
    }
  }
  return findings;
}

function mayRunTogether(
  left: DynamicWorkflowAgentExecutionUnit,
  right: DynamicWorkflowAgentExecutionUnit,
): boolean {
  if (left.logicalAgentId === right.logicalAgentId) return false;
  const leftClaims = left.effectClaims ?? [];
  const rightClaims = right.effectClaims ?? [];
  return !leftClaims.some(leftClaim =>
    rightClaims.some(
      rightClaim =>
        leftClaim.resource === rightClaim.resource &&
        (leftClaim.mode !== 'read' || rightClaim.mode !== 'read'),
    ),
  );
}

function cloneUnit(unit: DynamicWorkflowAgentExecutionUnit): DynamicWorkflowAgentExecutionUnit {
  return {
    ...unit,
    dependsOn: [...unit.dependsOn],
    effectClaims: unit.effectClaims?.map(claim => ({ ...claim })),
  };
}
