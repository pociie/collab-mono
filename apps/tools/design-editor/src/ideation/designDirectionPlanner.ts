import type {
  DesignDirectionFamily,
  DesignDirectionFeasibility,
  DesignDirectionPlan,
  DesignDiversityAxis,
  DesignIdeationBrief,
} from './designIdeationModel';

const AXIS_RULES: ReadonlyArray<{
  axis: DesignDiversityAxis;
  pattern: RegExp;
}> = [
  {
    axis: 'visual-metaphor-chart-grammar',
    pattern:
      /\b(chart|graph|plot|scatter|bubble|heatmap|axis|visuali[sz]ation)\b|차트|그래프|시각화/iu,
  },
  {
    axis: 'information-hierarchy-density',
    pattern:
      /\b(dense|density|compact|spacing|scan|rhythm|hierarchy|priority|emphasis|readability)\b|밀도|간격|위계|우선순위|가독성/iu,
  },
  {
    axis: 'layout-composition',
    pattern:
      /\b(layout|grid|composition|width|column|row|alignment|placement)\b|레이아웃|배치|그리드|정렬/iu,
  },
  {
    axis: 'color-mood-material',
    pattern: /\b(color|tone|surface|mood|material|palette|theme)\b|색상?|톤|표면|분위기|테마/iu,
  },
  {
    axis: 'interaction-motion',
    pattern:
      /\b(interaction|motion|animate|animation|transition|hover|drag|gesture)\b|상호작용|모션|애니메이션|전환/iu,
  },
  {
    axis: 'accessibility-legibility',
    pattern:
      /\b(accessibility|accessible|legibility|legible|contrast|keyboard|screen reader|a11y)\b|접근성|가독성|대비|키보드/iu,
  },
  {
    axis: 'target-data-compatibility',
    pattern:
      /\b(preserve (?:the )?(?:runtime )?data|data compatibility|component compatibility|runtime values?)\b|데이터 보존|런타임 값|호환성/iu,
  },
  {
    axis: 'implementation-feasibility',
    pattern:
      /\b(executable|implement(?:ation)?|feasible|css|recipe|production-ready)\b|실행 가능|구현 가능|구현성/iu,
  },
];

const AXIS_LABELS: Record<DesignDiversityAxis, string> = {
  'visual-metaphor-chart-grammar': 'visual metaphor and chart grammar',
  'information-hierarchy-density': 'information hierarchy and density',
  'layout-composition': 'layout and composition',
  'color-mood-material': 'color, mood, and material treatment',
  'interaction-motion': 'interaction and motion implication',
  'accessibility-legibility': 'accessibility and legibility',
  'target-data-compatibility': 'target data and component compatibility',
  'implementation-feasibility': 'implementation feasibility',
};

type DirectionStrategy = {
  key: string;
  family: DesignDirectionFamily;
  feasibility: DesignDirectionFeasibility;
  axes: DesignDiversityAxis[];
  userGoalHypothesis: string;
  hypothesis: string;
  promptIntent: string;
  visualGrammarCandidates: string[];
  risks: string[];
  whyThisDiffers: string;
  priority: number;
};

const STRATEGY_CATALOG: ReadonlyArray<DirectionStrategy> = [
  {
    key: 'distribution-structure',
    family: 'core',
    feasibility: 'executable',
    axes: ['visual-metaphor-chart-grammar', 'information-hierarchy-density'],
    userGoalHypothesis: 'The user may want the distribution and outliers to become easier to read.',
    hypothesis:
      'Position-led distribution views can reveal clusters and outliers without inventing values.',
    promptIntent:
      'Explore position-led distribution grammars that preserve every observation and axis meaning.',
    visualGrammarCandidates: ['scatter', 'density-contour', 'hexbin', 'marginal-distribution'],
    risks: ['overplotting', 'hidden sample size', 'axis semantics drift'],
    whyThisDiffers:
      'Prioritizes position and local distribution rather than mark size or a matrix.',
    priority: 80,
  },
  {
    key: 'magnitude-weight',
    family: 'divergent',
    feasibility: 'convertible',
    axes: ['visual-metaphor-chart-grammar', 'target-data-compatibility'],
    userGoalHypothesis: 'The user may want relative magnitude to be visually dominant.',
    hypothesis:
      'Proportional marks can expose magnitude when a valid size field exists in the runtime data.',
    promptIntent:
      'Explore magnitude-led encodings, but do not invent a size field when the target data lacks one.',
    visualGrammarCandidates: ['bubble', 'proportional-symbol', 'ranked-mark', 'layered-magnitude'],
    risks: ['area perception bias', 'missing magnitude field', 'small-mark legibility'],
    whyThisDiffers: 'Uses mark size or rank as the primary channel rather than position alone.',
    priority: 76,
  },
  {
    key: 'correlation-density',
    family: 'divergent',
    feasibility: 'convertible',
    axes: [
      'visual-metaphor-chart-grammar',
      'information-hierarchy-density',
      'accessibility-legibility',
    ],
    userGoalHypothesis: 'The user may want correlation density and clusters to dominate.',
    hypothesis: 'A matrix or binned density view can make dense relationships easier to compare.',
    promptIntent:
      'Explore density-led grammars with a legible scale, preserved correlation meaning, and non-color cues.',
    visualGrammarCandidates: ['heatmap-matrix', 'binned-density', 'clustered-matrix'],
    risks: ['color-only encoding', 'aggregation loss', 'unreadable dense labels'],
    whyThisDiffers: 'Aggregates or matrices relationships instead of showing every point directly.',
    priority: 74,
  },
  {
    key: 'comparative-structure',
    family: 'divergent',
    feasibility: 'convertible',
    axes: ['layout-composition', 'target-data-compatibility'],
    userGoalHypothesis: 'The user may want groups or conditions to be compared side by side.',
    hypothesis: 'Separated views can reduce overlap and make group-level comparison explicit.',
    promptIntent:
      'Explore comparison-led composition while preserving a shared scale and the same runtime data.',
    visualGrammarCandidates: ['small-multiples', 'faceted-comparison', 'layered-comparison'],
    risks: ['lost shared context', 'inconsistent scales', 'viewport crowding'],
    whyThisDiffers: 'Changes composition and grouping rather than only changing individual marks.',
    priority: 72,
  },
  {
    key: 'annotation-narrative',
    family: 'conservative',
    feasibility: 'executable',
    axes: ['information-hierarchy-density', 'accessibility-legibility'],
    userGoalHypothesis: 'The user may want the important relationships explained more directly.',
    hypothesis:
      'Selective annotation can clarify the existing graph without replacing its grammar.',
    promptIntent:
      'Preserve the current representation and explore labels, thresholds, trend cues, and selected callouts.',
    visualGrammarCandidates: ['annotated-layer', 'threshold-band', 'trend-cue', 'selected-callout'],
    risks: ['annotation clutter', 'unsupported causal claims', 'overemphasis'],
    whyThisDiffers: 'Keeps the base grammar and changes explanatory hierarchy instead of encoding.',
    priority: 70,
  },
  {
    key: 'hierarchy-scanability',
    family: 'core',
    feasibility: 'executable',
    axes: ['information-hierarchy-density'],
    userGoalHypothesis: 'The user may want faster scanning and a clearer reading order.',
    hypothesis: 'A stronger information hierarchy can improve scan speed without changing content.',
    promptIntent:
      'Explore hierarchy, density, grouping, and reading rhythm while retaining all protected content.',
    visualGrammarCandidates: ['hierarchy-rebalance', 'density-rhythm', 'progressive-disclosure'],
    risks: ['hidden secondary information', 'excessive compression'],
    whyThisDiffers: 'Changes reading order and density rather than visual mood alone.',
    priority: 68,
  },
  {
    key: 'layout-recomposition',
    family: 'divergent',
    feasibility: 'convertible',
    axes: ['layout-composition'],
    userGoalHypothesis: 'The user may want a more useful spatial organization.',
    hypothesis:
      'A different composition can expose relationships that the current layout obscures.',
    promptIntent:
      'Explore a substantially different layout with explicit grouping, alignment, and responsive behavior.',
    visualGrammarCandidates: [
      'grid-recomposition',
      'split-view',
      'stacked-sections',
      'focus-context',
    ],
    risks: ['responsive overflow', 'lost proximity meaning'],
    whyThisDiffers: 'Changes spatial composition rather than only styling existing regions.',
    priority: 66,
  },
  {
    key: 'color-material',
    family: 'conservative',
    feasibility: 'executable',
    axes: ['color-mood-material', 'accessibility-legibility'],
    userGoalHypothesis: 'The user may want a different visual tone without changing structure.',
    hypothesis:
      'A deliberate color and material system can change tone while preserving structure.',
    promptIntent:
      'Explore color, surface, and material treatment with sufficient contrast and non-color state cues.',
    visualGrammarCandidates: ['tonal-system', 'surface-depth', 'semantic-color'],
    risks: ['insufficient contrast', 'color-only meaning', 'unrequested theme imitation'],
    whyThisDiffers: 'Changes visual language while intentionally holding structure constant.',
    priority: 64,
  },
  {
    key: 'accessible-legibility',
    family: 'conservative',
    feasibility: 'executable',
    axes: ['accessibility-legibility'],
    userGoalHypothesis: 'The user may want the design to remain understandable across abilities.',
    hypothesis: 'Legibility-first treatment can reduce interpretation effort and exclusion risk.',
    promptIntent:
      'Explore clear type, contrast, focus, redundant cues, and touch or keyboard affordances.',
    visualGrammarCandidates: ['legibility-first', 'redundant-cues', 'focus-visible'],
    risks: ['pixel-only accessibility claims', 'reduced information density'],
    whyThisDiffers: 'Optimizes interpretation and interaction access rather than novelty.',
    priority: 62,
  },
  {
    key: 'interaction-exploration',
    family: 'experimental',
    feasibility: 'reference-only',
    axes: ['interaction-motion', 'visual-metaphor-chart-grammar'],
    userGoalHypothesis: 'The user may benefit from revealing detail through interaction.',
    hypothesis: 'Interaction can expose detail progressively without crowding the static view.',
    promptIntent:
      'Explore hover, focus, filtering, brushing, or progressive reveal as a work reference only.',
    visualGrammarCandidates: [
      'focus-context',
      'brushing',
      'progressive-reveal',
      'linked-highlight',
    ],
    risks: ['hidden keyboard path', 'motion sensitivity', 'reference-only feasibility'],
    whyThisDiffers:
      'Changes how information is revealed over time rather than only the static image.',
    priority: 58,
  },
  {
    key: 'uncertainty-confidence',
    family: 'divergent',
    feasibility: 'convertible',
    axes: ['visual-metaphor-chart-grammar', 'accessibility-legibility'],
    userGoalHypothesis:
      'The user may need confidence, uncertainty, or incomplete evidence to remain visible.',
    hypothesis: 'Explicit uncertainty encoding can prevent overconfident interpretation.',
    promptIntent:
      'Explore confidence bands, ranges, sample-size cues, or uncertainty annotations only when supported by data.',
    visualGrammarCandidates: ['confidence-band', 'range-mark', 'sample-size-cue'],
    risks: ['invented uncertainty', 'visual complexity', 'false precision'],
    whyThisDiffers:
      'Makes evidence quality visible instead of only optimizing the central estimate.',
    priority: 56,
  },
  {
    key: 'relationship-topology',
    family: 'experimental',
    feasibility: 'reference-only',
    axes: ['visual-metaphor-chart-grammar', 'layout-composition'],
    userGoalHypothesis:
      'The user may want relationships and clusters to dominate over coordinates.',
    hypothesis: 'A topology-led view may reveal connectivity and cluster structure.',
    promptIntent:
      'Explore relationship topology as a work reference without inventing edges or causal links.',
    visualGrammarCandidates: ['relationship-map', 'cluster-topology', 'adjacency-view'],
    risks: ['invented edges', 'loss of axis meaning', 'layout instability'],
    whyThisDiffers: 'Prioritizes relationships and neighborhoods rather than Cartesian position.',
    priority: 54,
  },
  {
    key: 'temporal-evolution',
    family: 'experimental',
    feasibility: 'reference-only',
    axes: ['visual-metaphor-chart-grammar', 'interaction-motion'],
    userGoalHypothesis: 'The user may want to understand how the graph changes over time.',
    hypothesis: 'A time-aware view can reveal movement that a static snapshot hides.',
    promptIntent:
      'Explore temporal sequence, trails, or before-and-after comparison only when time data exists.',
    visualGrammarCandidates: ['time-sequence', 'change-trail', 'before-after'],
    risks: ['missing time dimension', 'motion dependence', 'occlusion'],
    whyThisDiffers: 'Adds change over time as an explicit dimension rather than a static encoding.',
    priority: 52,
  },
  {
    key: 'narrative-sequence',
    family: 'experimental',
    feasibility: 'reference-only',
    axes: ['information-hierarchy-density', 'layout-composition'],
    userGoalHypothesis:
      'The user may want a guided explanation rather than open-ended exploration.',
    hypothesis: 'A staged narrative can make a complex relationship easier to learn.',
    promptIntent:
      'Explore a sequence of evidence, callouts, and conclusions without asserting unsupported causality.',
    visualGrammarCandidates: ['scrollytelling-reference', 'stepwise-evidence', 'guided-comparison'],
    risks: ['unsupported narrative', 'hidden overview', 'reference-only interaction'],
    whyThisDiffers:
      'Guides attention through a sequence rather than presenting every relationship at once.',
    priority: 50,
  },
  {
    key: 'runtime-preservation',
    family: 'conservative',
    feasibility: 'executable',
    axes: ['target-data-compatibility', 'implementation-feasibility'],
    userGoalHypothesis: 'The user wants meaningful change without breaking runtime behavior.',
    hypothesis: 'A capability-bounded refinement can improve the target with the lowest data risk.',
    promptIntent:
      'Use only compatible target capabilities and preserve runtime data, semantics, and interaction.',
    visualGrammarCandidates: ['capability-bounded-refinement'],
    risks: ['cosmetic-only result', 'unsupported target capability'],
    whyThisDiffers: 'Prioritizes implementation safety and fidelity over exploration breadth.',
    priority: 60,
  },
];

const GRAPH_INTENT_RULES: ReadonlyArray<{ key: string; pattern: RegExp }> = [
  {
    key: 'distribution-structure',
    pattern: /\b(distribution|scatter|outlier|cluster|spread)\b|분포|산점|이상치|군집/iu,
  },
  {
    key: 'magnitude-weight',
    pattern: /\b(magnitude|bubble|size|volume|weight|proportional)\b|크기|규모|버블|가중/iu,
  },
  {
    key: 'correlation-density',
    pattern: /\b(density|heatmap|matrix|correlation)\b|밀도|히트맵|행렬|상관/iu,
  },
  {
    key: 'comparative-structure',
    pattern: /\b(compare|comparison|facet|small multiples?|group)\b|비교|패싯|그룹/iu,
  },
  {
    key: 'annotation-narrative',
    pattern: /\b(annotat|explain|narrative|threshold|trend)\w*\b|주석|설명|임계|추세/iu,
  },
  {
    key: 'interaction-exploration',
    pattern: /\b(interact|hover|brush|filter|motion|animate)\w*\b|상호작용|호버|필터|모션/iu,
  },
];

const AXIS_STRATEGY_KEYS: Record<DesignDiversityAxis, string> = {
  'visual-metaphor-chart-grammar': 'distribution-structure',
  'information-hierarchy-density': 'hierarchy-scanability',
  'layout-composition': 'layout-recomposition',
  'color-mood-material': 'color-material',
  'interaction-motion': 'interaction-exploration',
  'accessibility-legibility': 'accessible-legibility',
  'target-data-compatibility': 'runtime-preservation',
  'implementation-feasibility': 'runtime-preservation',
};

const GRAPH_BROAD_EXPLORATION_KEYS = [
  'distribution-structure',
  'magnitude-weight',
  'correlation-density',
  'comparative-structure',
  'annotation-narrative',
  'accessible-legibility',
  'interaction-exploration',
  'uncertainty-confidence',
  'relationship-topology',
  'temporal-evolution',
  'narrative-sequence',
] as const;

const FALLBACK_STRATEGY_KEYS = [
  'hierarchy-scanability',
  'runtime-preservation',
  'layout-recomposition',
  'accessible-legibility',
] as const;

function normalizedBriefText(brief: DesignIdeationBrief): string {
  return [
    brief.request,
    ...brief.preserve,
    ...brief.change,
    ...brief.avoid,
    brief.usageContext ?? '',
    brief.targetSnapshot?.targetKind ?? '',
    ...(brief.requestedDirections ?? []),
  ]
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function selectDesignDiversityAxes(brief: DesignIdeationBrief): DesignDiversityAxis[] {
  const text = normalizedBriefText(brief);
  const axes = AXIS_RULES.filter(rule => rule.pattern.test(text)).map(rule => rule.axis);

  if (axes.length > 0) return axes;
  return ['information-hierarchy-density'];
}

function explicitDirectionClause(brief: DesignIdeationBrief): string {
  const directions = (brief.requestedDirections ?? [])
    .map(direction => direction.trim())
    .filter(Boolean);
  return directions.length > 0
    ? ` Honor the explicit direction constraints: ${directions.join(', ')}.`
    : '';
}

function strategyByKey(key: string): DirectionStrategy {
  const strategy = STRATEGY_CATALOG.find(candidate => candidate.key === key);
  if (!strategy) throw new Error(`Unknown design direction strategy: ${key}`);
  return strategy;
}

function isGraphBrief(brief: DesignIdeationBrief): boolean {
  const graphIntentText = [
    brief.request,
    ...brief.change,
    brief.targetSnapshot?.nodeId ?? '',
    brief.targetSnapshot?.targetKind ?? '',
  ].join(' ');
  return (
    /chart|graph|plot|correlation|visuali[sz]ation|차트|그래프|상관|시각화/iu.test(
      graphIntentText,
    ) ||
    /chart|graph|plot/iu.test(brief.targetSnapshot?.targetKind ?? '')
  );
}

function requestedDirectionStrategies(brief: DesignIdeationBrief): DirectionStrategy[] {
  return (brief.requestedDirections ?? [])
    .map(direction => direction.trim())
    .filter(Boolean)
    .map((direction, index) => ({
      key: `requested-${safeId(direction)}-${index + 1}`,
      family: 'core',
      feasibility: 'reference-only',
      axes: selectDesignDiversityAxes({
        ...brief,
        request: direction,
        requestedDirections: [],
      }),
      userGoalHypothesis: `The user explicitly requested the direction: ${direction}.`,
      hypothesis: `The explicitly requested “${direction}” direction may satisfy the stated design goal.`,
      promptIntent: `Explore the explicit user direction “${direction}” without weakening protected content.`,
      visualGrammarCandidates: [direction],
      risks: ['explicit style may conflict with target capability or accessibility'],
      whyThisDiffers: 'Directly follows an explicit user-selected exploration direction.',
      priority: 120 - index,
    }));
}

function uniqueStrategies(strategies: readonly DirectionStrategy[]): DirectionStrategy[] {
  const seen = new Set<string>();
  return strategies.filter(strategy => {
    if (seen.has(strategy.key)) return false;
    seen.add(strategy.key);
    return true;
  });
}

function semanticStrategies(brief: DesignIdeationBrief): DirectionStrategy[] {
  const selectedAxes = selectDesignDiversityAxes(brief);
  const requested = requestedDirectionStrategies(brief);
  const strategies: DirectionStrategy[] = [...requested];

  if (isGraphBrief(brief)) {
    const text = normalizedBriefText(brief);
    const matchedKeys = GRAPH_INTENT_RULES.filter(rule => rule.pattern.test(text)).map(
      rule => rule.key,
    );
    const graphKeys =
      matchedKeys.length > 0
        ? [
            ...matchedKeys,
            'runtime-preservation',
            'annotation-narrative',
            'accessible-legibility',
            'comparative-structure',
          ]
        : [...GRAPH_BROAD_EXPLORATION_KEYS];
    strategies.push(...graphKeys.map(strategyByKey));
  }

  strategies.push(...selectedAxes.map(axis => strategyByKey(AXIS_STRATEGY_KEYS[axis])));
  strategies.push(...FALLBACK_STRATEGY_KEYS.map(strategyByKey));
  const excludedDirectionIds = new Set(brief.followUp?.excludedDirectionIds ?? []);
  return uniqueStrategies(strategies).filter(
    strategy => !excludedDirectionIds.has(`direction-${strategy.key}`),
  );
}

function allocateCandidates(
  strategies: readonly DirectionStrategy[],
  targetCount: number,
): number[] {
  const allocations = strategies.map(() => 1);
  const priorityOrder = strategies
    .map((strategy, index) => ({ index, priority: strategy.priority }))
    .sort((left, right) => right.priority - left.priority || left.index - right.index);

  for (let remaining = targetCount - strategies.length, index = 0; remaining > 0; remaining -= 1) {
    const recipient = priorityOrder[index % priorityOrder.length];
    if (recipient) allocations[recipient.index] = (allocations[recipient.index] ?? 0) + 1;
    index += 1;
  }
  return allocations;
}

function safeId(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9가-힣]+/gu, '-')
      .replace(/^-+|-+$/gu, '')
      .slice(0, 48) || 'direction'
  );
}

export function planDesignDirections(brief: DesignIdeationBrief): DesignDirectionPlan[] {
  const targetCount = Math.min(12, Math.max(4, Math.round(brief.requestedCount ?? 6)));
  const selectedFollowUpDirection = brief.followUp?.selectedDirection;
  if (brief.followUp?.mode === 'more-from-concept' && selectedFollowUpDirection) {
    return [
      {
        ...selectedFollowUpDirection,
        id: `direction-follow-up-${safeId(selectedFollowUpDirection.id)}`,
        hypothesis: `Follow-up variations of: ${selectedFollowUpDirection.hypothesis}`,
        promptIntent: [
          selectedFollowUpDirection.promptIntent,
          'Create materially different variations within this selected goal; do not copy the prior image or merely recolor it.',
        ].join(' '),
        candidateAllocation: targetCount,
        whyThisDiffers:
          'Holds the selected goal constant while varying structure, emphasis, and interaction treatment.',
      },
    ];
  }
  const strategyLimit = Math.min(targetCount, 8);
  const strategies = semanticStrategies(brief).slice(0, strategyLimit);
  const allocations = allocateCandidates(strategies, targetCount);
  const selectedAxes = selectDesignDiversityAxes(brief);
  const explicitClause = explicitDirectionClause(brief);

  return strategies.map((strategy, index) => {
    const axes = strategy.axes.length > 0 ? strategy.axes : selectedAxes;
    const focus = AXIS_LABELS[axes[0] ?? 'information-hierarchy-density'];
    return {
      id: `direction-${strategy.key}`,
      family: strategy.family,
      axes,
      hypothesis: strategy.hypothesis,
      promptIntent: `${strategy.promptIntent} Focus on ${focus}.${explicitClause}`.trim(),
      feasibility: strategy.feasibility,
      userGoalHypothesis: strategy.userGoalHypothesis,
      visualGrammarCandidates: [...strategy.visualGrammarCandidates],
      preservationContract:
        brief.preserve.length > 0
          ? [...brief.preserve]
          : ['runtime data', 'semantic labels', 'interaction meaning'],
      risks: [...strategy.risks, ...brief.avoid.map(value => `avoid: ${value}`)],
      candidateAllocation: allocations[index] ?? 1,
      whyThisDiffers: strategy.whyThisDiffers,
    };
  });
}
