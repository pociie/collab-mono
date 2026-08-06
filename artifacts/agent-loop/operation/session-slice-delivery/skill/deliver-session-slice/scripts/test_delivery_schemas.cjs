#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const Ajv2020 = require("ajv/dist/2020");

const packageRoot = path.resolve(__dirname, "../../..");
const read = (name) =>
  JSON.parse(fs.readFileSync(path.join(packageRoot, "schemas", name), "utf8"));
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateSlice = ajv.compile(read("slice-delivery-record.schema.json"));
const validateFinal = ajv.compile(read("session-final-report.schema.json"));
const { checkDeliveryRecord } = require("./check_delivery_record.cjs");

const acceptedLayer = (layerId, parentLayerId, patternId, rule, input) => ({
  layerId,
  ...(parentLayerId ? { parentLayerId } : {}),
  patternId,
  adapterRef:
    patternId === "generator_validator"
      ? "delivery.generator-validator.v1"
      : "delivery.fan-out-fan-in.v1",
  inputContributionRefs: [input],
  rule,
  decisionAuthority: `${layerId}_owner`,
  authorityEvidenceRefs: [`authority:${layerId}`],
  commitAuthority: "delivery_owner",
  commitBoundary: parentLayerId ? "revision" : "slice",
  partialCompletionPolicy: "retain_non_accepted_state",
  recoveryScope: parentLayerId ? "revision" : "slice",
  metricSnapshotRefs: [`metric:${layerId}`],
  decisionSatisfied: true,
  result: "accepted",
  evidenceRefs: [`evidence:${layerId}`],
  outputRef: `output:${layerId}`,
});

const validSlice = {
  sessionRef: "session:test",
  sliceRef: "slice:test",
  agentCompositionRef: "composition:test",
  coordinatorMode: "coordination_only",
  deliveryOwnerBindingRef: "binding:integration-owner",
  patternStack: ["generator_validator", "fan_out_fan_in"],
  adapterRefs: ["delivery.generator-validator.v1", "delivery.fan-out-fan-in.v1"],
  aggregationLayers: [
    acceptedLayer("revision", "fan-in", "generator_validator", "validator_accepts", "change:1"),
    acceptedLayer("fan-in", undefined, "fan_out_fan_in", "all_required", "output:revision"),
  ],
  contributions: [
    {
      ref: "change:1",
      patternLayer: "revision",
      agentBindingRef: "binding:builder",
      kind: "source_change",
      status: "accepted",
      evidenceRefs: ["diff:1"],
    },
  ],
  communicationEvents: [
    {
      ref: "communication:fan-in",
      method: "final_synthesis",
      fromRef: "revision_owner",
      toRef: "fan-in_owner",
      status: "accepted",
      evidenceRefs: ["output:fan-in"],
    },
  ],
  laneExecutions: [
    {
      laneId: "coordinator",
      mode: "serial-first",
      normalizedContributionKind: "source_change",
      contributionRefs: ["change:1"],
      provenanceRefs: ["execution:coordinator"],
      status: "completed",
    },
  ],
  executionProvenanceRefs: ["execution:coordinator"],
  recoveryEvents: [],
  aggregation: {
    rule: "all_required",
    decisionAuthority: "fan-in_owner",
    authorityEvidenceRefs: ["authority:fan-in"],
    decisionSatisfied: true,
    result: "accepted",
    evidenceRefs: ["output:fan-in"],
  },
  validationRefs: ["validation:pass"],
  ownershipClaimRefs: ["claim:1"],
  stagePaths: ["owned/file.md"],
  commitPolicy: "automatic_after_validation",
  deliveryOwner: "delivery_owner",
  commitAuthority: "delivery_owner",
  commitAuthorityEvidenceRefs: ["readiness:authority"],
  commitOutcome: {
    status: "committed",
    intentRef: "commit-intent:1",
    commitRefs: ["commit:1"],
    commitSet: [
      {
        commitRef: "commit:1",
        purpose: "accepted nested slice",
        patternLayerId: "fan-in",
        contributionRefs: ["change:1"],
        paths: ["owned/file.md"],
        validationRefs: ["validation:pass"],
        parentRefs: ["base:test"],
        treeDigest: "tree:test",
        integrationState: "integrated",
      },
    ],
    expectedBaseRef: "base:test",
    expectedTreeDigest: "tree:test",
  },
  metricSnapshotRefs: ["metric:slice"],
  nextAction: "completion_candidate",
};

if (!validateSlice(validSlice)) {
  throw new Error(`valid slice rejected: ${JSON.stringify(validateSlice.errors)}`);
}
const semanticResult = checkDeliveryRecord(validSlice);
if (semanticResult.issues.length) {
  throw new Error(`valid slice failed semantic checks: ${JSON.stringify(semanticResult.issues)}`);
}

const contradictorySlice = JSON.parse(JSON.stringify(validSlice));
contradictorySlice.aggregationLayers[0].result = "partial";
contradictorySlice.aggregationLayers[0].decisionSatisfied = false;
if (validateSlice(contradictorySlice)) {
  throw new Error("committed slice accepted a partial inner aggregation layer");
}

const disconnectedSlice = JSON.parse(JSON.stringify(validSlice));
disconnectedSlice.aggregationLayers[1].inputContributionRefs = ["wrong-output"];
const disconnectedResult = checkDeliveryRecord(disconnectedSlice);
if (!disconnectedResult.issues.some((issue) => issue.includes("does not consume output"))) {
  throw new Error("semantic checker accepted a disconnected nested layer graph");
}

const validFinal = {
  sessionRef: "session:test",
  status: "completed",
  decisionOwner: "session_owner",
  decisionEvidenceRefs: ["decision:complete"],
  sliceDeliveryRefs: ["slice:test"],
  acceptanceEvidence: [
    { criterion: "required output", result: "passed", evidenceRefs: ["validation:pass"] },
  ],
  architectureCoverage: {
    patternIds: ["fan_out_fan_in"],
    adapterRefs: ["delivery.fan-out-fan-in.v1"],
    unresolvedPatterns: [],
  },
  executionCoverage: {
    assignmentRefs: ["assignment:coordinator"],
    agentCompositionRefs: ["composition:test"],
    agentBindingRefs: ["binding:integration-owner"],
    profileRefs: [],
    coordinatorModes: ["coordination_only"],
    communicationMethodIds: [],
    laneModeIds: ["serial-first"],
    provenanceRefs: ["execution:coordinator"],
    unresolvedExecutionRefs: [],
  },
  metricSummaries: [
    {
      metricId: "slice_count",
      family: "progress",
      scope: "session",
      aggregationOperator: "sum",
      dimensions: { status: "completed" },
      value: 1,
      unit: "slice",
      quality: "exact",
      sourceRefs: ["slice:test"],
      durationKind: "not_duration",
    },
  ],
  deliveryState: {
    commitRefs: ["commit:1"],
    unintegratedCommitRefs: [],
    uncommittedOwnedPathCount: 0,
  },
  remainingRisk: [],
};

if (!validateFinal(validFinal)) {
  throw new Error(`valid final report rejected: ${JSON.stringify(validateFinal.errors)}`);
}

const contradictoryFinal = JSON.parse(JSON.stringify(validFinal));
contradictoryFinal.acceptanceEvidence[0].result = "failed";
contradictoryFinal.architectureCoverage.unresolvedPatterns = ["unknown_mesh"];
contradictoryFinal.deliveryState.uncommittedOwnedPathCount = 99;
if (validateFinal(contradictoryFinal)) {
  throw new Error("completed report accepted failed, unresolved, uncommitted state");
}

console.log("session slice delivery schema tests: OK");
