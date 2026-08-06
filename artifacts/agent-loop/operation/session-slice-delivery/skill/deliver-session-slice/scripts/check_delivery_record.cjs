#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const Ajv2020 = require("ajv/dist/2020");

const packageRoot = path.resolve(__dirname, "../../..");
const schema = JSON.parse(
  fs.readFileSync(path.join(packageRoot, "schemas", "slice-delivery-record.schema.json"), "utf8"),
);
const registry = JSON.parse(
  fs.readFileSync(path.join(packageRoot, "architecture-adapters.json"), "utf8"),
);
const validateSchema = new Ajv2020({ allErrors: true, strict: false }).compile(schema);

function checkDeliveryRecord(record) {
  const issues = [];
  if (!validateSchema(record)) {
    return {
      issues: validateSchema.errors.map(
        (error) => `schema ${error.instancePath || "/"}: ${error.message}`,
      ),
    };
  }

  const layers = new Map();
  for (const layer of record.aggregationLayers) {
    if (layers.has(layer.layerId)) issues.push(`duplicate layerId: ${layer.layerId}`);
    layers.set(layer.layerId, layer);
    if (!record.patternStack.includes(layer.patternId)) {
      issues.push(`layer ${layer.layerId} pattern missing from patternStack: ${layer.patternId}`);
    }
    if (!record.adapterRefs.includes(layer.adapterRef)) {
      issues.push(`layer ${layer.layerId} adapter missing from adapterRefs: ${layer.adapterRef}`);
    }
    if (layer.result === "accepted" && !layer.outputRef) {
      issues.push(`accepted layer missing outputRef: ${layer.layerId}`);
    }
  }

  const roots = [];
  for (const layer of layers.values()) {
    if (!layer.parentLayerId) {
      roots.push(layer.layerId);
      continue;
    }
    const parent = layers.get(layer.parentLayerId);
    if (!parent) {
      issues.push(`layer ${layer.layerId} has missing parent: ${layer.parentLayerId}`);
      continue;
    }
    if (layer.outputRef && !parent.inputContributionRefs.includes(layer.outputRef)) {
      issues.push(`parent ${parent.layerId} does not consume output of ${layer.layerId}`);
    }
    if (layer.result !== "accepted" && parent.result === "accepted") {
      issues.push(`accepted parent ${parent.layerId} masks ${layer.result} child ${layer.layerId}`);
    }
  }
  if (roots.length !== 1) issues.push(`delivery graph must have one root; found ${roots.length}`);

  for (const layer of layers.values()) {
    const seen = new Set([layer.layerId]);
    let cursor = layer;
    while (cursor.parentLayerId) {
      if (seen.has(cursor.parentLayerId)) {
        issues.push(`delivery graph cycle detected at: ${layer.layerId}`);
        break;
      }
      seen.add(cursor.parentLayerId);
      cursor = layers.get(cursor.parentLayerId) || {};
    }
  }

  const methods = new Set(record.communicationEvents.map((event) => event.method));
  const rules = new Set([
    record.aggregation.rule,
    ...record.aggregationLayers.map((layer) => layer.rule),
  ]);
  if (["quorum", "veto_or_quorum"].some((rule) => rules.has(rule)) && !methods.has("quorum_decision")) {
    issues.push("quorum aggregation is missing quorum_decision communication evidence");
  }
  if (rules.has("selected_route") && !methods.has("route_mediation")) {
    issues.push("selected_route aggregation is missing route_mediation communication evidence");
  }
  if (
    ["all_required", "supervisor_accepts", "subtree_then_parent", "quorum", "veto_or_quorum"].some(
      (rule) => rules.has(rule),
    ) &&
    !methods.has("final_synthesis")
  ) {
    issues.push("synthesis aggregation is missing final_synthesis communication evidence");
  }

  const provenance = new Set(record.executionProvenanceRefs);
  for (const lane of record.laneExecutions) {
    const expectedKind = registry.laneModeNormalization[lane.mode];
    if (expectedKind && expectedKind !== lane.normalizedContributionKind) {
      issues.push(`lane ${lane.laneId} normalization mismatch: ${lane.mode}`);
    }
    if (lane.mode === "context-defined" && !lane.contextModeId) {
      issues.push(`context-defined lane missing contextModeId: ${lane.laneId}`);
    }
    for (const ref of lane.provenanceRefs) {
      if (!provenance.has(ref)) issues.push(`lane ${lane.laneId} provenance missing from slice: ${ref}`);
    }
  }

  for (const event of record.recoveryEvents) {
    if (!layers.has(event.invalidatedLayerId)) {
      issues.push(`recovery event ${event.ref} has missing invalidated layer`);
    }
    for (const layerId of event.replayedLayerIds || []) {
      if (!layers.has(layerId)) issues.push(`recovery event ${event.ref} replays missing layer: ${layerId}`);
    }
  }

  if (record.commitOutcome.status === "committed") {
    const contributionByRef = new Map(record.contributions.map((item) => [item.ref, item]));
    const stagePaths = new Set(record.stagePaths || []);
    const validationRefs = new Set(record.validationRefs);
    const commitRefs = new Set(record.commitOutcome.commitRefs || []);
    for (const commit of record.commitOutcome.commitSet || []) {
      if (!commitRefs.has(commit.commitRef)) issues.push(`commitSet ref missing from commitRefs: ${commit.commitRef}`);
      if (commit.patternLayerId && !layers.has(commit.patternLayerId)) {
        issues.push(`commit ${commit.commitRef} has missing pattern layer: ${commit.patternLayerId}`);
      }
      for (const ref of commit.contributionRefs) {
        const contribution = contributionByRef.get(ref);
        if (!contribution || contribution.kind !== "source_change" || contribution.status !== "accepted") {
          issues.push(`commit ${commit.commitRef} uses non-accepted source contribution: ${ref}`);
        }
      }
      for (const ownedPath of commit.paths) {
        if (!stagePaths.has(ownedPath)) issues.push(`commit ${commit.commitRef} path is outside stagePaths: ${ownedPath}`);
      }
      for (const ref of commit.validationRefs) {
        if (!validationRefs.has(ref)) issues.push(`commit ${commit.commitRef} validation is absent from slice: ${ref}`);
      }
    }
  }

  return { issues };
}

if (require.main === module) {
  const json = process.argv.includes("--json");
  const recordPath = process.argv.find((arg, index) => index > 1 && arg !== "--json");
  if (!recordPath) {
    console.error("usage: check_delivery_record.cjs <slice-delivery-record.json> [--json]");
    process.exit(2);
  }
  const report = checkDeliveryRecord(JSON.parse(fs.readFileSync(recordPath, "utf8")));
  if (json) console.log(JSON.stringify(report, null, 2));
  else {
    console.log("# Slice Delivery Record Check\n");
    console.log(`- issues: ${report.issues.length}`);
    for (const issue of report.issues) console.log(`- ${issue}`);
  }
  process.exit(report.issues.length ? 1 : 0);
}

module.exports = { checkDeliveryRecord };
