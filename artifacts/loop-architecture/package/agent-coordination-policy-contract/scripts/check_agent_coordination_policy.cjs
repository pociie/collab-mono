#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const DEFAULT_PATH = path.join(PACKAGE_ROOT, 'examples/agent-coordination-policy.example.json');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE_ROOT, 'schemas/agent-coordination-policy.schema.json'), 'utf8'),
);
const CATALOG = JSON.parse(
  fs.readFileSync(
    path.join(PACKAGE_ROOT, 'vocabularies/agent-coordination-pattern-catalog.json'),
    'utf8',
  ),
);

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function digestRecord(record) {
  const copy = JSON.parse(JSON.stringify(record));
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return `sha256:${crypto
    .createHash('sha256')
    .update(JSON.stringify(canonicalize(copy)))
    .digest('hex')}`;
}

function finding(code, detail, pointer = '$') {
  return { code, detail, pointer };
}

function duplicates(values) {
  return [...new Set(values.filter((value, index) => values.indexOf(value) !== index))];
}

function check(record) {
  const findings = [];
  const add = (code, detail, pointer) => findings.push(finding(code, detail, pointer));
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const validate = ajv.compile(SCHEMA);
  if (!validate(record)) {
    for (const error of validate.errors || []) {
      add('schema', error.message || 'schema validation failed', `$${error.instancePath}`);
    }
  }

  const participants = Array.isArray(record.participants) ? record.participants : [];
  const participantIds = participants.map(item => item.participantId);
  const participantSet = new Set(participantIds);
  for (const id of duplicates(participantIds)) add('duplicate_participant', id, '$.participants');

  const channels = Array.isArray(record.communication?.channels)
    ? record.communication.channels
    : [];
  for (const id of duplicates(channels.map(item => item.channelId)))
    add('duplicate_channel', id, '$.communication.channels');

  const topologyIds = new Set(CATALOG.communicationTopologies.map(item => item.id));
  const mechanismIds = new Set(CATALOG.agreementMechanisms.map(item => item.id));
  const coordinators = new Set(
    participants
      .filter(item => item.coordinationRole === 'coordinator')
      .map(item => item.participantId),
  );

  for (const [index, channel] of channels.entries()) {
    const pointer = `$.communication.channels[${index}]`;
    if (!topologyIds.has(channel.topologyId)) add('unknown_topology', channel.topologyId, pointer);
    for (const ref of [...(channel.senderRefs || []), ...(channel.recipientRefs || [])]) {
      if (!participantSet.has(ref)) add('unknown_channel_participant', ref, pointer);
    }
    if ((channel.senderRefs || []).some(ref => (channel.recipientRefs || []).includes(ref))) {
      add('self_delivery', 'sender and recipient sets must be disjoint', pointer);
    }
    if (channel.deliverySemantics === 'at_least_once' && channel.idempotencyRequired !== true) {
      add('at_least_once_without_idempotency', channel.channelId, pointer);
    }
    if (channel.topologyId === 'direct_request_reply') {
      if (channel.senderRefs?.length !== 1 || channel.recipientRefs?.length !== 1)
        add('direct_shape_invalid', channel.channelId, pointer);
      if (!channel.acknowledgementRequired) add('direct_ack_missing', channel.channelId, pointer);
    }
    if (channel.topologyId === 'coordinator_brokered') {
      const involved = [...(channel.senderRefs || []), ...(channel.recipientRefs || [])];
      if (!involved.some(ref => coordinators.has(ref)))
        add('broker_missing_coordinator', channel.channelId, pointer);
    }
    if (
      channel.topologyId === 'shared_artifact_blackboard' &&
      channel.payloadClass !== 'artifact_ref'
    ) {
      add('blackboard_payload_invalid', channel.payloadClass, pointer);
    }
    if (channel.topologyId === 'publish_subscribe_observation') {
      if (!['observation', 'artifact_ref'].includes(channel.payloadClass))
        add('publish_payload_invalid', channel.payloadClass, pointer);
      if (channel.acknowledgementRequired)
        add(
          'publish_ack_invalid',
          'publish-subscribe must not imply acknowledgement convergence',
          pointer,
        );
    }
    if (channel.topologyId === 'ordered_handoff') {
      if (channel.senderRefs?.length !== 1 || channel.recipientRefs?.length !== 1)
        add('handoff_shape_invalid', channel.channelId, pointer);
      if (!channel.acknowledgementRequired || !channel.idempotencyRequired)
        add('handoff_delivery_invalid', channel.channelId, pointer);
    }
    if (channel.topologyId === 'event_driven_mailbox') {
      if (
        channel.deliverySemantics !== 'at_least_once' ||
        !channel.acknowledgementRequired ||
        !channel.idempotencyRequired
      )
        add('mailbox_delivery_invalid', channel.channelId, pointer);
    }
    if (channel.topologyId === 'hierarchical_up_down') {
      const levels = new Set(
        [...(channel.senderRefs || []), ...(channel.recipientRefs || [])]
          .map(ref => participants.find(item => item.participantId === ref)?.hierarchyLevel)
          .filter(value => value !== undefined),
      );
      if (
        record.selection?.primaryPattern !== 'hierarchical_delegation' &&
        !(record.selection?.nestedPatterns || []).includes('hierarchical_delegation')
      )
        add('hierarchy_pattern_missing', channel.channelId, pointer);
      if (levels.size < 2) add('hierarchy_level_missing', channel.channelId, pointer);
    }
  }

  const contractNetChannels = channels.filter(item => item.topologyId === 'contract_net');
  if (contractNetChannels.length) {
    const payloads = new Set(contractNetChannels.map(item => item.payloadClass));
    const recipients = new Set(contractNetChannels.flatMap(item => item.recipientRefs || []));
    if (coordinators.size !== 1 || recipients.size < 2)
      add('contract_net_shape_invalid', 'one coordinator and at least two candidates required');
    if (!payloads.has('proposal_request') || !payloads.has('proposal'))
      add('contract_net_exchange_incomplete', 'proposal_request and proposal channels required');
    for (const channel of contractNetChannels) {
      if (!channel.deadlineRef || channel.deliverySemantics !== 'at_least_once')
        add('contract_net_delivery_invalid', channel.channelId);
    }
  }

  const agreement = record.agreement || {};
  const eligible = Array.isArray(agreement.eligibleParticipantRefs)
    ? agreement.eligibleParticipantRefs
    : [];
  if (!mechanismIds.has(agreement.mechanism))
    add('unknown_agreement_mechanism', agreement.mechanism);
  for (const ref of eligible) {
    if (!participantSet.has(ref)) add('unknown_eligible_participant', ref, '$.agreement');
  }
  if (agreement.decisionOwnerRef && !participantSet.has(agreement.decisionOwnerRef))
    add('unknown_decision_owner', agreement.decisionOwnerRef, '$.agreement.decisionOwnerRef');
  for (const ref of agreement.vetoParticipantRefs || []) {
    if (!eligible.includes(ref)) add('veto_not_eligible', ref, '$.agreement.vetoParticipantRefs');
  }
  const rules = {
    not_required: ['none', 0],
    all_required: ['unanimous', 2],
    quorum_with_veto: ['quorum', 3],
    consent_no_material_objection: ['consent', 2],
    evidence_adjudication: ['evidence_weighted', 2],
    owner_decides_after_advice: ['owner_judgment', 1],
    negotiated_revision: ['revision_convergence', 2],
    human_mediation: ['human_decision', 1],
  };
  const rule = rules[agreement.mechanism];
  if (rule && agreement.aggregationRule !== rule[0])
    add('agreement_aggregation_mismatch', `${agreement.mechanism} requires ${rule[0]}`);
  if (rule && eligible.length < rule[1])
    add('agreement_participant_count', `${agreement.mechanism} requires ${rule[1]} participants`);
  if (agreement.mechanism === 'not_required') {
    if (
      agreement.required !== false ||
      eligible.length ||
      agreement.decisionOwnerRef !== null ||
      agreement.quorum !== null ||
      agreement.maxRounds !== 0 ||
      agreement.decisionArtifactRef !== null ||
      (agreement.evidenceRefs || []).length ||
      agreement.humanGateRef !== null
    )
      add('not_required_has_decision_state', 'not_required must contain no artificial decision');
  } else if (agreement.required !== true) {
    add('agreement_required_mismatch', agreement.mechanism);
  }
  if (agreement.mechanism === 'quorum_with_veto') {
    if (!agreement.quorum) add('quorum_missing', 'thresholds required');
    else if (
      agreement.quorum.minimumParticipation > eligible.length ||
      agreement.quorum.minimumApproval > agreement.quorum.minimumParticipation
    )
      add('quorum_threshold_invalid', 'threshold exceeds eligible or participation count');
    if (agreement.tiePolicy !== 'escalate') add('quorum_tie_policy_invalid', agreement.tiePolicy);
  } else if (agreement.quorum !== null) {
    add('unexpected_quorum', agreement.mechanism);
  }
  if (
    agreement.mechanism === 'consent_no_material_objection' &&
    agreement.missingInputPolicy === 'defer'
  ) {
    // Defer is allowed, but never interpreted as approval. The field name is
    // checked here so future vocabulary expansion cannot introduce silence-as-consent.
    if (agreement.abstentionPolicy !== 'retain_not_approval')
      add('silence_as_consent', 'abstention must remain non-approval');
  }
  if (agreement.mechanism === 'evidence_adjudication') {
    if (!(agreement.evidenceRefs || []).length)
      add('adjudication_evidence_missing', 'evidence required');
    if (!agreement.decisionOwnerRef || eligible.includes(agreement.decisionOwnerRef))
      add('adjudicator_not_separate', 'decision owner must be distinct from evidence participants');
  }
  if (agreement.mechanism === 'owner_decides_after_advice') {
    if (!agreement.decisionOwnerRef || eligible.includes(agreement.decisionOwnerRef))
      add('advice_owner_not_separate', 'decision owner must be distinct from advisors');
  }
  if (
    agreement.mechanism === 'negotiated_revision' &&
    !(agreement.maxRounds >= 1 && agreement.maxRounds <= 3)
  )
    add('negotiation_rounds_invalid', 'negotiation requires one to three rounds');
  if (agreement.mechanism === 'human_mediation' && !agreement.humanGateRef)
    add('human_gate_missing', 'human mediation requires an exact gate');
  if (agreement.mechanism !== 'human_mediation' && agreement.humanGateRef !== null)
    add('unexpected_human_gate', agreement.mechanism);
  if (agreement.mechanism !== 'not_required' && !agreement.decisionArtifactRef)
    add('decision_artifact_missing', agreement.mechanism);

  const economics = record.contextEconomics || {};
  const capsules = Array.isArray(economics.roleCapsules) ? economics.roleCapsules : [];
  const capsuleRefs = capsules.map(item => item.participantRef);
  for (const id of duplicates(capsuleRefs)) add('duplicate_context_capsule', id);
  for (const ref of capsuleRefs) {
    if (!participantSet.has(ref)) add('unknown_capsule_participant', ref);
  }
  const expectedCapsules = participants
    .filter(item => item.coordinationRole !== 'human_gate')
    .map(item => item.participantId);
  for (const ref of expectedCapsules) {
    if (!capsuleRefs.includes(ref)) add('missing_context_capsule', ref);
  }
  if (
    economics.fullContextFanout !== false ||
    economics.artifactReferenceHandoff !== true ||
    economics.rawTranscriptRetention !== false ||
    economics.exactOutcomeJoinRequired !== true
  )
    add(
      'context_economics_boundary_invalid',
      'context fanout, transcript, artifact, or join policy',
    );

  if (record.authorityEffect !== 'none' || record.status !== 'report_only')
    add('authority_boundary_invalid', 'policy must remain report-only');
  if (record.integrity?.digest !== digestRecord(record))
    add('integrity_digest_mismatch', 'canonical digest does not match');
  return findings;
}

function main() {
  const input = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_PATH;
  const findings = check(JSON.parse(fs.readFileSync(input, 'utf8')));
  if (findings.length) {
    for (const item of findings) console.error(`${item.code}: ${item.detail} (${item.pointer})`);
    process.exitCode = 1;
  } else {
    console.log('agent coordination policy: passed (report-only; no authority effect)');
  }
}

if (require.main === module) main();
module.exports = { check, digestRecord };
