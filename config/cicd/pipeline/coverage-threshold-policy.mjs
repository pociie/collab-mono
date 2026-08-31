// @ts-check

/** @typedef {'lines' | 'statements' | 'functions' | 'branches'} CoverageMetric */
/** @type {readonly CoverageMetric[]} */
const COVERAGE_METRICS = Object.freeze(['lines', 'statements', 'functions', 'branches']);

export const coverageThresholdFloors = Object.freeze({
  lines: 80,
  statements: 80,
  functions: 80,
  branches: 75,
});

/**
 * Evaluate the declarative Vitest threshold block as one complete policy. A
 * partially configured block cannot satisfy the gate even when one metric is
 * above its floor.
 *
 * @param {string} source
 * @param {Readonly<Record<CoverageMetric, number>>} [floors]
 */
export function evaluateCoverageThresholdConfiguration(source, floors = coverageThresholdFloors) {
  const normalized = source.replace(/\s+/g, ' ');
  const thresholdBody = normalized.match(/\bthresholds\s*[:=]\s*\{(?<body>[^}]*)\}/)?.groups?.body;
  const values = Object.fromEntries(
    COVERAGE_METRICS.flatMap(metric => {
      const value = thresholdBody?.match(
        new RegExp(`\\b${metric}\\s*:\\s*(\\d+(?:\\.\\d+)?)\\b`),
      )?.[1];
      return value === undefined ? [] : [[metric, Number(value)]];
    }),
  );
  const missing = COVERAGE_METRICS.filter(metric => values[metric] === undefined);
  const belowFloor = COVERAGE_METRICS.filter(
    metric => values[metric] !== undefined && values[metric] < floors[metric],
  );

  return Object.freeze({
    satisfied:
      /\bcoverage\s*[:=]\s*\{/.test(normalized) &&
      Boolean(thresholdBody) &&
      missing.length === 0 &&
      belowFloor.length === 0,
    values: Object.freeze(values),
    missing: Object.freeze(missing),
    belowFloor: Object.freeze(belowFloor),
  });
}
