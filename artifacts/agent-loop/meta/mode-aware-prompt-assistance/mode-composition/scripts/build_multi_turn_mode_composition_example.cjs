#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const prettier = require('prettier');
const { bindPacketDigest, canonicalPath, sha256 } = require('./multi_turn_mode_composition.cjs');
const { loadInputs } = require('./check_multi_turn_mode_composition.cjs');

const OUTPUT_PATH = path.resolve(
  __dirname,
  '..',
  'examples',
  'multi-turn-mode-composition.example.json',
);
const TRANSITIONS = new Set(['promote', 'demote', 'reclassify', 'suspend', 'resume']);

function documentItem(sequence, classId, state, action) {
  const suffix = `${sequence}:${classId}`;
  return {
    documentRef: `document:${suffix}`,
    classId,
    location: null,
    state,
    action,
    ownerRef: `owner:${classId}`,
    artifactRef: `artifact:${suffix}`,
    provenanceRefs: [`evidence:turn:${sequence}`],
  };
}

function buildExample(inputs = loadInputs()) {
  const classById = new Map(inputs.policy.documentClasses.map(item => [item.id, item]));
  const withLocations = items =>
    items.map(item => ({ ...item, location: classById.get(item.classId).location }));
  const criteria = sequence =>
    inputs.policy.rubric.criterionIds.map(criterionId => ({
      criterionId,
      state: 'supported',
      evidenceRefs: [`evidence:rubric:${sequence}:${criterionId}`],
      limitations: [],
    }));

  let state = {
    sessionRef: 'session:multi-turn:example',
    objectiveRef: 'objective:mode-composition:example',
    primaryMode: 'communication',
    objectiveRevision: 1,
    modeStateRevision: 0,
    eventCursor: 0,
    outerObligationState: 'none',
    savedPrimaryMode: null,
  };
  let contextDigest = sha256('context:initial');
  let contextRef = 'context:binding:initial';
  const turns = [];

  function addTurn({
    kind,
    target,
    segment = null,
    relation = 'unchanged',
    objectiveRef = null,
    contextAction,
    working,
    semantic = 'none',
    procedural = 'none',
    recovery = 'none',
    outerAction = null,
    documents,
  }) {
    const sequence = turns.length + 1;
    const source = structuredClone(state);
    const objectiveRevision =
      relation === 'refined' || relation === 'replaced'
        ? source.objectiveRevision + 1
        : source.objectiveRevision;
    const resolvedObjectiveRef = objectiveRef ?? source.objectiveRef;
    const nextContextDigest =
      contextAction === 'carry' || contextAction === 'freeze'
        ? contextDigest
        : sha256(`context:turn:${sequence}`);
    const bindingRef = `context:binding:turn-${sequence}`;
    const savedPrimaryMode =
      kind === 'suspend'
        ? source.primaryMode
        : kind === 'resume'
          ? source.savedPrimaryMode
          : source.savedPrimaryMode;
    const resultSavedPrimaryMode =
      kind === 'suspend' ? source.primaryMode : kind === 'resume' ? null : source.savedPrimaryMode;
    let transitionPath;
    if (kind === 'nested_segment')
      transitionPath = [source.primaryMode, segment, source.primaryMode];
    else if (kind === 'suspend') transitionPath = [source.primaryMode, 'session_control'];
    else if (kind === 'resume') transitionPath = ['session_control', source.savedPrimaryMode];
    else if (kind === 'reaffirm' || kind === 'require_context')
      transitionPath = [source.primaryMode];
    else transitionPath = canonicalPath(source.primaryMode, target, inputs.policy.primaryLadder);

    const resolvedOuterAction =
      outerAction ??
      ((kind === 'promote' || kind === 'reclassify') &&
      inputs.policy.primaryLadder.indexOf(target) >=
        inputs.policy.primaryLadder.indexOf('single_task') &&
      source.outerObligationState !== 'active'
        ? 'activate'
        : kind === 'demote'
          ? 'clear'
          : 'preserve');
    const outerObligationState =
      resolvedOuterAction === 'activate'
        ? 'active'
        : resolvedOuterAction === 'settle'
          ? 'settled'
          : resolvedOuterAction === 'clear'
            ? 'none'
            : source.outerObligationState;
    if (
      (kind === 'promote' || kind === 'reclassify') &&
      inputs.policy.primaryLadder.indexOf(target) >=
        inputs.policy.primaryLadder.indexOf('single_task') &&
      resolvedOuterAction !== 'activate' &&
      source.outerObligationState !== 'active'
    ) {
      throw new Error('higher-mode entry must activate its outer obligation');
    }
    state = {
      sessionRef: source.sessionRef,
      objectiveRef: resolvedObjectiveRef,
      primaryMode: target,
      objectiveRevision,
      modeStateRevision: source.modeStateRevision + (TRANSITIONS.has(kind) ? 1 : 0),
      eventCursor: source.eventCursor + 1,
      outerObligationState,
      savedPrimaryMode: resultSavedPrimaryMode,
    };
    turns.push({
      turnRef: `turn:multi-turn:${sequence}`,
      sequence,
      objective: {
        objectiveRef: resolvedObjectiveRef,
        revision: objectiveRevision,
        relation,
        digest: sha256(`${resolvedObjectiveRef}:${objectiveRevision}`),
      },
      source,
      assessment: {
        compositionKind: kind,
        selectedPrimaryMode: target,
        segmentMode: segment,
        transitionPath,
        savedPrimaryMode,
        outerObligationAction: resolvedOuterAction,
        evidenceRefs: [`evidence:selection:${sequence}`],
        unknownRefs: [],
        conflictRefs: [],
      },
      rubric: {
        criteria: criteria(sequence),
        disposition: 'eligible_report_only',
      },
      context: {
        beforeDigest: contextDigest,
        afterDigest: nextContextDigest,
        action: contextAction,
        bindingRef,
        predecessorRef: contextRef,
      },
      memory: {
        beforeCursor: source.eventCursor,
        afterCursor: source.eventCursor + 1,
        working,
        sessionEpisodic: 'append',
        semantic,
        procedural,
        recovery,
      },
      documents: {
        manifestRevision: sequence,
        items: withLocations(documents),
      },
      result: structuredClone(state),
    });
    contextDigest = nextContextDigest;
    contextRef = bindingRef;
  }

  addTurn({
    kind: 'reaffirm',
    target: 'communication',
    contextAction: 'carry',
    working: 'carry',
    documents: [documentItem(1, 'response', 'delivered', 'create')],
  });
  addTurn({
    kind: 'promote',
    target: 'investigation',
    relation: 'refined',
    contextAction: 'reassemble',
    working: 'rebind',
    semantic: 'propose',
    documents: [
      documentItem(2, 'finding_packet', 'validated', 'validate'),
      documentItem(2, 'knowledge_candidate', 'candidate', 'propose'),
    ],
  });
  addTurn({
    kind: 'promote',
    target: 'single_task',
    relation: 'refined',
    contextAction: 'reassemble',
    working: 'rebind',
    documents: [
      documentItem(3, 'task_context', 'active', 'create'),
      documentItem(3, 'target_artifact', 'candidate', 'create'),
      documentItem(3, 'validation_record', 'validated', 'validate'),
    ],
  });
  addTurn({
    kind: 'promote',
    target: 'loop',
    relation: 'refined',
    contextAction: 'reassemble',
    working: 'rebind',
    recovery: 'checkpoint',
    documents: [
      documentItem(4, 'roadmap', 'selected', 'create'),
      documentItem(4, 'phase_contract', 'selected', 'create'),
      documentItem(4, 'checkpoint_record', 'active', 'create'),
    ],
  });
  addTurn({
    kind: 'promote',
    target: 'orchestration',
    relation: 'refined',
    contextAction: 'reassemble',
    working: 'rebind',
    recovery: 'checkpoint',
    documents: [
      documentItem(5, 'dependency_graph', 'active', 'create'),
      documentItem(5, 'contribution_completion_record', 'candidate', 'create'),
      documentItem(5, 'settlement_record', 'candidate', 'create'),
    ],
  });
  addTurn({
    kind: 'suspend',
    target: 'session_control',
    relation: 'control_action',
    contextAction: 'freeze',
    working: 'freeze',
    recovery: 'checkpoint',
    documents: [
      documentItem(6, 'control_receipt', 'applied', 'create'),
      documentItem(6, 'checkpoint_record', 'active', 'freeze'),
    ],
  });
  addTurn({
    kind: 'resume',
    target: 'orchestration',
    relation: 'control_action',
    contextAction: 'reassemble',
    working: 'rebind',
    recovery: 'verify',
    documents: [
      documentItem(7, 'control_receipt', 'observed', 'observe'),
      documentItem(7, 'checkpoint_record', 'verified', 'verify'),
    ],
  });
  addTurn({
    kind: 'nested_segment',
    target: 'orchestration',
    segment: 'investigation',
    contextAction: 'reassemble',
    working: 'rebind',
    semantic: 'propose',
    documents: [
      documentItem(8, 'finding_packet', 'validated', 'validate'),
      documentItem(8, 'knowledge_candidate', 'candidate', 'propose'),
    ],
  });
  addTurn({
    kind: 'reaffirm',
    target: 'orchestration',
    contextAction: 'carry',
    working: 'carry',
    outerAction: 'settle',
    documents: [
      documentItem(9, 'dependency_graph', 'frozen', 'freeze'),
      documentItem(9, 'contribution_completion_record', 'validated', 'validate'),
      documentItem(9, 'settlement_record', 'validated', 'validate'),
    ],
  });
  addTurn({
    kind: 'demote',
    target: 'investigation',
    relation: 'refined',
    contextAction: 'reassemble',
    working: 'rebind',
    recovery: 'verify',
    outerAction: 'clear',
    documents: [documentItem(10, 'finding_packet', 'validated', 'validate')],
  });

  return bindPacketDigest({
    kind: 'multi-turn-mode-composition/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    acceptedAsEvidence: false,
    compositionId: 'composition:multi-turn:example',
    revision: 1,
    bindings: inputs.expectedBindings,
    session: {
      sessionRef: 'session:multi-turn:example',
      objectiveRef: 'objective:mode-composition:example',
      primaryMode: 'communication',
      objectiveRevision: 1,
      modeStateRevision: 0,
      eventCursor: 0,
      outerObligationState: 'none',
      savedPrimaryMode: null,
    },
    turns,
    finalState: structuredClone(state),
    limitations: ['report_only_fixture', 'runtime_not_observed'],
    nextActions: ['independent_trace_labeling', 'runtime_owner_review'],
    integrity: { packetDigest: sha256('placeholder') },
  });
}

async function main() {
  const example = buildExample();
  const config = (await prettier.resolveConfig(OUTPUT_PATH)) ?? {};
  const rendered = await prettier.format(JSON.stringify(example), {
    ...config,
    filepath: OUTPUT_PATH,
  });
  fs.writeFileSync(OUTPUT_PATH, rendered);
  process.stdout.write(`${path.relative(process.cwd(), OUTPUT_PATH)}\n`);
}

if (require.main === module) {
  main().catch(error => {
    process.stderr.write(`${error.stack ?? error.message}\n`);
    process.exitCode = 1;
  });
}

module.exports = { buildExample, documentItem };
