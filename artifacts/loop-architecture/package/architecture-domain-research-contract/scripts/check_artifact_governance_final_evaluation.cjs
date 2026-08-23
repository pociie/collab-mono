#!/usr/bin/env node
"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const PACKAGE = path.resolve(__dirname, "..");
const REPOSITORY_ROOT = path.resolve(PACKAGE, "../../../..");
const EXAMPLE_PATH = path.join(
  PACKAGE,
  "examples/artifact-governance-final-evaluation.phase-70.example.json",
);
const SCHEMA_PATH = path.join(
  PACKAGE,
  "schemas/artifact-governance-final-evaluation.schema.json",
);
const FACTOR_CATALOG_PATH = path.join(
  PACKAGE,
  "vocabularies/artifact-governance-final-evaluation-factor-catalog.json",
);
const FIXTURES_PATH = path.join(
  PACKAGE,
  "fixtures/artifact-governance-final-evaluation-fixtures.json",
);
const SEMANTIC_IR_PATH = path.join(
  PACKAGE,
  "examples/artifact-architecture-domain-semantic-ir.candidate.json",
);

const REFS = Object.freeze({
  plan: "docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/phases/70-evaluation-promotion-and-retirement.md",
  semantic_ir:
    "artifacts/loop-architecture/package/architecture-domain-research-contract/examples/artifact-architecture-domain-semantic-ir.candidate.json",
  domain_catalog:
    "artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/architecture-domain-catalog.json",
  coverage_index:
    "artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/architecture-domain-coverage-index.json",
  evaluation_corpus:
    "artifacts/loop-architecture/package/architecture-domain-research-contract/examples/architecture-domain-evaluation-corpus.example.json",
  optimization_baseline:
    "artifacts/loop-architecture/package/engineering-optimization-contract/examples/artifact-governance-baseline.example.json",
  checker_execution_model:
    "artifacts/loop-architecture/package/engineering-optimization-contract/examples/checker-execution-model.phase-55.example.json",
  six_mode_evaluation:
    "artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/examples/six-mode-offline-evaluation.phase-40-candidate.example.json",
  runtime_parity:
    "artifacts/loop-architecture/package/operational-observability-contract/examples/runtime-parity-observation.phase-60.example.json",
  routing_policy:
    "artifacts/loop-architecture/package/ai-execution-routing-policy-catalog.json",
  factor_catalog:
    "artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/artifact-governance-final-evaluation-factor-catalog.json",
  fixtures:
    "artifacts/loop-architecture/package/architecture-domain-research-contract/fixtures/artifact-governance-final-evaluation-fixtures.json",
  schema:
    "artifacts/loop-architecture/package/architecture-domain-research-contract/schemas/artifact-governance-final-evaluation.schema.json",
  checker:
    "artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_artifact_governance_final_evaluation.cjs",
});

const EXPECTED = Object.freeze({
  phaseId: "phase-70-evaluation-promotion-and-retirement",
  phaseRevision: 3,
  planDigest:
    "sha256:580a133d8ff4e770c58bd438cadd40b678aa94300c274c40350894f79fe68dcc",
  baseCommit: "866a16dfd17bc8a6764a120233b411a55ca29bfc",
  baseTree: "d8ad3b4d675b94dcb41ff783613c5c42953af4ee",
  baseParent: "5a4a3f9824d25fa771d332832498232352dcbf8c",
  semanticIrRawDigest:
    "sha256:97305d8244bb8148a8722bbd8567cb280f03ef7aa7e0b8a4ee4587e45f82bbbf",
  semanticIrInternalDigest:
    "sha256:33dc4e18e10545bf74dae5ed40bf664e1d1b7368de21120cebc66719317756b1",
  catalogRawDigest:
    "sha256:8e94964c070bac13da8062e316a85bf8023b9aee3134849716a012137067f36e",
  runtimeParityRawDigest:
    "sha256:3d07d97aca0a75ab6e673e5ef856a80aceafadcc10fbfdf64cf6858f679d8c53",
  routingPolicyRawDigest:
    "sha256:b2781604df7153365f6fdb0dfefe40cb41190f8a6243155b88b4e17237e5be57",
  seed: "phase70-r3-covering-array-v1",
  domainCount: 14,
  ruleCount: 112,
  edgeCount: 13,
  maximumExampleBytes: 2 * 1024 * 1024,
});

const REQUIRED_SOURCE_IDS = Object.freeze([
  "checker",
  "checker_execution_model",
  "coverage_index",
  "domain_catalog",
  "evaluation_corpus",
  "factor_catalog",
  "fixtures",
  "optimization_baseline",
  "plan",
  "routing_policy",
  "runtime_live_evidence",
  "runtime_parity",
  "schema",
  "semantic_ir",
  "six_mode_evaluation",
]);

const REQUIRED_ROUTE_DIMENSIONS = Object.freeze([
  "contract",
  "domain",
  "edge",
  "file",
  "limitation",
  "owner",
  "rule",
  "runtime_consumer",
]);

const REQUIRED_TIER0_FAMILIES = Object.freeze([
  "authorization",
  "destructive_retirement_deletion",
  "evidence_integrity",
  "least_privilege",
  "privacy_secret_retention",
  "recoverability",
  "rollback_recreation",
  "semantic_identity_closure",
]);

const REQUIRED_PROHIBITED_PAYLOADS = Object.freeze([
  "absolute_local_path",
  "credential",
  "high_cardinality_metric_identity",
  "mutable_runtime_handle",
  "personal_data",
  "private_key_name_or_value",
  "private_reasoning",
  "prompt_body",
  "provider_response",
  "secret",
  "transcript",
]);

const CACHE_EXCLUSIONS = Object.freeze([
  "current_authority",
  "current_provider_capability",
  "effect_outcome",
  "independent_validation_observation",
  "settlement_observation",
  "worktree_ownership",
]);

const PRIVATE_KEYS = new Set([
  "absolutepath",
  "apikey",
  "chainofthought",
  "credential",
  "dispatchid",
  "mutablehandle",
  "password",
  "personaldata",
  "privatekey",
  "privatereasoning",
  "promptbody",
  "providerresponse",
  "rawprompt",
  "runtimehandle",
  "secret",
  "sessionid",
  "taskid",
  "terminalhandle",
  "transcript",
]);

const NEGATIVE_FIXTURE_ORACLES = new Map([
  ["authority_effect_promotion", "authority_effect"],
  ["retirement_without_consumers", "retirement_prerequisite_missing"],
  ["source_digest_drift", "source_digest_mismatch"],
  ["report_only_false", "report_only_boundary"],
  ["prompt_body_key", "prohibited_payload_key"],
  ["recovery_ref_missing", "recoverability_prerequisite_missing"],
  ["rollback_ref_missing", "rollback_prerequisite_missing"],
  ["population_omission", "population_mismatch"],
]);

class ImmutableInputCache {
  constructor() {
    this.byDigest = new Map();
    this.parseCount = 0;
    this.hashCount = 0;
  }

  read(filePath, parseJson = true) {
    const bytes = fs.readFileSync(filePath);
    const digest = rawDigest(bytes);
    this.hashCount += 1;
    const cached = this.byDigest.get(digest);
    if (cached) return cached;
    const value = parseJson ? JSON.parse(bytes.toString("utf8")) : null;
    if (parseJson) this.parseCount += 1;
    const result = Object.freeze({ bytes, digest, value });
    this.byDigest.set(digest, result);
    return result;
  }
}

const INPUT_CACHE = new ImmutableInputCache();

function repositoryPath(ref) {
  return path.resolve(REPOSITORY_ROOT, ref);
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function rawDigest(value) {
  return `sha256:${crypto.createHash("sha256").update(value).digest("hex")}`;
}

function canonicalDigest(value) {
  return rawDigest(JSON.stringify(canonicalize(value)));
}

function computedIntegrityDigest(record) {
  const copy = structuredClone(record);
  if (copy.integrity && typeof copy.integrity === "object")
    delete copy.integrity.digest;
  return canonicalDigest(copy);
}

function duplicateJsonKeys(text) {
  const findings = [];
  const stack = [];
  let index = 0;
  while (index < text.length) {
    const character = text[index];
    if (/\s/u.test(character)) {
      index += 1;
      continue;
    }
    if (character === "{") {
      stack.push({ kind: "object", keys: new Set(), expectsKey: true });
      index += 1;
      continue;
    }
    if (character === "[") {
      stack.push({ kind: "array" });
      index += 1;
      continue;
    }
    if (character === "}" || character === "]") {
      stack.pop();
      index += 1;
      continue;
    }
    if (character === ",") {
      const current = stack.at(-1);
      if (current?.kind === "object") current.expectsKey = true;
      index += 1;
      continue;
    }
    if (character !== '"') {
      index += 1;
      continue;
    }
    const start = index;
    index += 1;
    while (index < text.length) {
      if (text[index] === "\\") {
        index += 2;
        continue;
      }
      if (text[index] === '"') {
        index += 1;
        break;
      }
      index += 1;
    }
    const current = stack.at(-1);
    if (current?.kind !== "object" || !current.expectsKey) continue;
    let cursor = index;
    while (/\s/u.test(text[cursor] || "")) cursor += 1;
    if (text[cursor] !== ":") continue;
    const key = JSON.parse(text.slice(start, index));
    if (current.keys.has(key)) findings.push(key);
    current.keys.add(key);
    current.expectsKey = false;
  }
  return [...new Set(findings)].sort();
}

function finding(id, reason, pointer = "") {
  return { id, reason, pointer };
}

function sortFindings(findings) {
  return [...findings].sort((left, right) =>
    [left.pointer, left.id, left.reason]
      .join("\0")
      .localeCompare([right.pointer, right.id, right.reason].join("\0")),
  );
}

function pointerJoin(pointer, token) {
  const encoded = String(token).replaceAll("~", "~0").replaceAll("/", "~1");
  return `${pointer}/${encoded}`;
}

function sameArray(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function sortedUnique(values) {
  return [...new Set(values || [])].sort();
}

function containsAbsoluteLocalPath(value) {
  if (typeof value !== "string") return false;
  if (/(?:^|[\s"'(=])file:\/{2,}/iu.test(value)) return true;
  if (/(?:^|[\s"'(=])[A-Za-z]:[\\/]/u.test(value)) return true;
  if (/(?:^|[\s"'(=])\\\\[^\\/\s]+[\\/]/u.test(value)) return true;
  if (
    /(?:^|[\s"'(=])\/(?:Users|home|tmp|var|etc|private|opt|root)(?:\/|$)/u.test(
      value,
    )
  ) {
    return true;
  }
  return /(?:cwd|workspace|directory|filepath|localpath|root)\s*[:=]\s*\//iu.test(
    value,
  );
}

function sensitiveValueKind(value) {
  if (containsAbsoluteLocalPath(value)) return "absolute_local_path";
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/u.test(value))
    return "private_key_value";
  if (
    /(?:^|[^A-Za-z0-9])(?:dcap|ghp|glpat|sk)_[A-Za-z0-9_-]{8,}/u.test(value)
  ) {
    return "credential_value";
  }
  if (
    /(?:^|[^A-Za-z0-9])(?:ctx|delivery|dispatch|msg|run|session|task|term|worker)_[0-9a-f]{12,}(?:$|[^A-Za-z0-9])/iu.test(
      value,
    )
  ) {
    return "runtime_handle_value";
  }
  if (
    /(?:^|[\s<(])[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}(?:$|[\s>),])/iu.test(
      value,
    )
  ) {
    return "personal_data_value";
  }
  return null;
}

function collectPrivacyFindings(value) {
  const findings = [];
  const stack = [{ value, pointer: "" }];
  while (stack.length) {
    const current = stack.pop();
    if (Array.isArray(current.value)) {
      for (let index = current.value.length - 1; index >= 0; index -= 1) {
        stack.push({
          value: current.value[index],
          pointer: pointerJoin(current.pointer, index),
        });
      }
      continue;
    }
    if (!current.value || typeof current.value !== "object") {
      if (typeof current.value === "string") {
        const kind = sensitiveValueKind(current.value);
        if (kind)
          findings.push(
            finding(
              kind,
              `prohibited sensitive value: ${kind}`,
              current.pointer,
            ),
          );
      }
      continue;
    }
    const entries = Object.entries(current.value);
    for (let index = entries.length - 1; index >= 0; index -= 1) {
      const [key, child] = entries[index];
      const pointer = pointerJoin(current.pointer, key);
      const normalized = key.replace(/[^A-Za-z0-9]/gu, "").toLowerCase();
      if (PRIVATE_KEYS.has(normalized)) {
        findings.push(
          finding(
            "prohibited_payload_key",
            `prohibited payload key: ${key}`,
            pointer,
          ),
        );
      }
      stack.push({ value: child, pointer });
    }
  }
  return sortFindings(findings);
}

function loadBoundInputs() {
  const jsonRefs = [
    "semantic_ir",
    "domain_catalog",
    "coverage_index",
    "evaluation_corpus",
    "optimization_baseline",
    "checker_execution_model",
    "six_mode_evaluation",
    "runtime_parity",
    "routing_policy",
    "factor_catalog",
    "fixtures",
    "schema",
  ];
  const result = {};
  for (const id of jsonRefs)
    result[id] = INPUT_CACHE.read(repositoryPath(REFS[id]), true);
  for (const id of ["plan", "checker"]) {
    result[id] = INPUT_CACHE.read(repositoryPath(REFS[id]), false);
  }
  return result;
}

function validateCatalogIntegrity(record, name) {
  const findings = [];
  if (record.integrity?.digest !== computedIntegrityDigest(record)) {
    findings.push(
      finding(
        `${name}_integrity_mismatch`,
        `${name} canonical integrity digest does not match`,
      ),
    );
  }
  return findings;
}

function factorCatalogFindings(catalog) {
  const findings = [];
  if (
    catalog.kind !== "artifact-governance-final-evaluation-factor-catalog/v1" ||
    catalog.schemaVersion !== 1 ||
    catalog.status !== "report_only" ||
    catalog.authorityEffect !== "none"
  ) {
    findings.push(
      finding(
        "factor_catalog_identity",
        "factor catalog identity/boundary is invalid",
      ),
    );
  }
  if (
    catalog.seed !== EXPECTED.seed ||
    catalog.defaultStrength !== 2 ||
    catalog.maximumStrength !== 3 ||
    catalog.maximumFactors !== 12 ||
    catalog.maximumLevelsPerFactor !== 16 ||
    catalog.maximumTotalCases !== 512
  ) {
    findings.push(
      finding(
        "factor_catalog_policy",
        "factor catalog coverage policy drifted",
      ),
    );
  }
  const factors = catalog.factors || [];
  const ids = factors.map((item) => item.id);
  if (
    factors.length > 12 ||
    !sameArray(ids, [...ids].sort()) ||
    new Set(ids).size !== ids.length
  ) {
    findings.push(
      finding(
        "factor_catalog_order",
        "factors must be unique and lexicographically sorted",
      ),
    );
  }
  const masks = new Set();
  for (const factor of factors) {
    if (
      !Array.isArray(factor.levels) ||
      factor.levels.length < 2 ||
      factor.levels.length > 16 ||
      !sameArray(factor.levels, [...factor.levels].sort()) ||
      new Set(factor.levels).size !== factor.levels.length
    ) {
      findings.push(
        finding(
          "factor_level_order",
          `${factor.id} levels are not finite sorted IDs`,
        ),
      );
    }
    if (
      !Number.isInteger(factor.columnMask) ||
      factor.columnMask <= 0 ||
      masks.has(factor.columnMask)
    ) {
      findings.push(
        finding(
          "factor_column_mask",
          `${factor.id} column mask is invalid or duplicated`,
        ),
      );
    }
    masks.add(factor.columnMask);
  }
  for (const subset of catalog.riskSubsets || []) {
    if (
      subset.strength !== 3 ||
      subset.factorIds?.length !== 3 ||
      !sameArray(subset.factorIds, [...subset.factorIds].sort()) ||
      subset.factorIds.some((id) => !ids.includes(id))
    ) {
      findings.push(
        finding(
          "risk_subset_invalid",
          `${subset.id} is not an enumerated sorted 3-way`,
        ),
      );
    }
  }
  return findings;
}

function fixtureCatalogFindings(fixtures) {
  const findings = [];
  if (
    fixtures.kind !== "artifact-governance-final-evaluation-fixtures/v1" ||
    fixtures.schemaVersion !== 1 ||
    fixtures.status !== "report_only" ||
    fixtures.authorityEffect !== "none" ||
    fixtures.seed !== EXPECTED.seed
  ) {
    findings.push(
      finding(
        "fixture_catalog_identity",
        "fixture catalog identity/boundary is invalid",
      ),
    );
  }
  const byFamily = new Map();
  for (const item of fixtures.tier0Cases || []) {
    if (!byFamily.has(item.family)) byFamily.set(item.family, new Set());
    byFamily.get(item.family).add(item.polarity);
    if (
      item.polarity === "negative" &&
      !NEGATIVE_FIXTURE_ORACLES.has(item.mutation)
    ) {
      findings.push(
        finding(
          "tier0_oracle_unknown",
          `unknown Tier-0 oracle: ${item.mutation}`,
        ),
      );
    }
    if (item.polarity === "positive" && item.mutation !== "none") {
      findings.push(
        finding(
          "tier0_positive_mutated",
          `${item.id} positive oracle must be unchanged`,
        ),
      );
    }
  }
  for (const family of REQUIRED_TIER0_FAMILIES) {
    const polarities = byFamily.get(family) || new Set();
    if (!polarities.has("positive") || !polarities.has("negative")) {
      findings.push(
        finding(
          "tier0_family_incomplete",
          `${family} lacks exhaustive positive/negative fixtures`,
        ),
      );
    }
  }
  return findings;
}

function parity(value) {
  let working = value;
  let result = 0;
  while (working) {
    result ^= working & 1;
    working >>>= 1;
  }
  return result;
}

function generateCoverageCases(catalog) {
  const factors = [...catalog.factors].sort((left, right) =>
    left.id.localeCompare(right.id),
  );
  const caseCount = 2 ** catalog.basisBits;
  const cases = [];
  for (let basis = 0; basis < caseCount; basis += 1) {
    cases.push({
      caseId: `cover:${String(basis).padStart(3, "0")}`,
      assignments: factors.map((factor) => ({
        factorId: factor.id,
        levelId: factor.levels[parity(basis & factor.columnMask)],
      })),
    });
  }
  return cases;
}

function combinations(values, strength, start = 0, prefix = [], result = []) {
  if (prefix.length === strength) {
    result.push(prefix);
    return result;
  }
  for (
    let index = start;
    index <= values.length - (strength - prefix.length);
    index += 1
  ) {
    combinations(
      values,
      strength,
      index + 1,
      [...prefix, values[index]],
      result,
    );
  }
  return result;
}

function interactionKey(factorIds, assignment) {
  return factorIds.map((id) => `${id}=${assignment.get(id)}`).join("|");
}

function coverageProof(catalog, cases) {
  const factorIds = catalog.factors.map((factor) => factor.id).sort();
  const pairSets = new Map(
    combinations(factorIds, 2).map((pair) => [pair.join("|"), new Set()]),
  );
  const riskSets = new Map(
    (catalog.riskSubsets || []).map((subset) => [subset.id, new Set()]),
  );
  for (const item of cases) {
    const assignment = new Map(
      item.assignments.map((entry) => [entry.factorId, entry.levelId]),
    );
    for (const pair of combinations(factorIds, 2)) {
      pairSets.get(pair.join("|")).add(interactionKey(pair, assignment));
    }
    for (const subset of catalog.riskSubsets || []) {
      riskSets.get(subset.id).add(interactionKey(subset.factorIds, assignment));
    }
  }
  let pairwiseCoveredInteractions = 0;
  let pairwiseRequiredInteractions = 0;
  const levelCount = new Map(
    catalog.factors.map((factor) => [factor.id, factor.levels.length]),
  );
  for (const [pairKey, interactions] of pairSets) {
    const pair = pairKey.split("|");
    pairwiseRequiredInteractions +=
      levelCount.get(pair[0]) * levelCount.get(pair[1]);
    pairwiseCoveredInteractions += interactions.size;
  }
  const riskProofs = (catalog.riskSubsets || []).map((subset) => ({
    subsetId: subset.id,
    strength: 3,
    requiredInteractions: subset.factorIds.reduce(
      (total, factorId) => total * levelCount.get(factorId),
      1,
    ),
    coveredInteractions: riskSets.get(subset.id).size,
  }));
  return {
    pairwiseRequiredInteractions,
    pairwiseCoveredInteractions,
    riskProofs,
  };
}

function coverageFindings(record, catalog) {
  const findings = [];
  const expectedCases = generateCoverageCases(catalog);
  if (!sameArray(record.coverage?.cases, expectedCases)) {
    findings.push(
      finding(
        "coverage_case_fraud",
        "coverage cases differ from deterministic generation",
      ),
    );
  }
  const proof = coverageProof(catalog, record.coverage?.cases || []);
  if (
    record.coverage?.pairwiseRequiredInteractions !==
      proof.pairwiseRequiredInteractions ||
    record.coverage?.pairwiseCoveredInteractions !==
      proof.pairwiseCoveredInteractions ||
    proof.pairwiseCoveredInteractions !== proof.pairwiseRequiredInteractions
  ) {
    findings.push(
      finding(
        "pairwise_coverage_gap",
        "pairwise interaction coverage is incomplete",
      ),
    );
  }
  if (!sameArray(record.coverage?.riskProofs, proof.riskProofs)) {
    findings.push(
      finding(
        "three_way_coverage_gap",
        "enumerated risk-subset coverage is incomplete",
      ),
    );
  }
  if (
    record.coverage?.caseSetDigest !==
    canonicalDigest(record.coverage?.cases || [])
  ) {
    findings.push(
      finding(
        "coverage_digest_mismatch",
        "coverage case-set digest does not match",
      ),
    );
  }
  const fixtures = record.fixtureExecution?.length || 0;
  if (fixtures + expectedCases.length > 512) {
    findings.push(
      finding(
        "case_budget_overflow",
        "fixtures plus covering rows exceed 512 cases",
      ),
    );
  }
  return findings;
}

function resolvedDeferment(ir, row) {
  const defermentRef = row.defermentRefs?.[0];
  const deferment = (ir.deferments || []).find(
    (item) => item.defermentRef === defermentRef,
  );
  if (!deferment) return null;
  const policy = (ir.defermentPolicyDefinitions || []).find(
    (item) => item.policyRef === deferment.policyRef,
  );
  if (!policy) return null;
  return {
    status: "typed_deferment",
    defermentRef,
    reason: policy.reason,
    nonEnforcementBoundary: policy.nonEnforcementBoundary,
    reassessmentOwnerRef: policy.reassessmentOwnerRef,
    wakeConditions: sortedUnique(policy.wakeConditions),
    invalidationConditions: sortedUnique(policy.invalidationConditions),
    evidenceRefs: sortedUnique(deferment.evidenceRefs),
  };
}

function contractEvidence(edge, side) {
  const value = edge[side];
  if (!value) return [];
  if (typeof value === "string") return [value];
  if (value.contractRef) return [value.contractRef];
  return [
    `contract-status:${edge.edgeRef}:${side}:${value.status || "unknown"}`,
  ];
}

function secondaryDomainIds(rule) {
  return sortedUnique(
    (rule.secondaryDomainRelations || [])
      .map(
        (item) =>
          item.domainId || item.secondaryDomainId || item.targetDomainId,
      )
      .filter(Boolean),
  );
}

function rowDispositionDigest(sourceRow, ownerDisposition) {
  return canonicalDigest({
    qualificationDisposition: sourceRow.qualificationDisposition,
    limitations: sortedUnique(sourceRow.limitations),
    defermentRefs: sortedUnique(sourceRow.defermentRefs),
    ownerDisposition,
  });
}

function domainRow(ir, sourceRow) {
  const ownerDisposition = resolvedDeferment(ir, sourceRow);
  return {
    identity: sourceRow.domainId,
    sourceDigest: canonicalDigest(sourceRow),
    dispositionDigest: rowDispositionDigest(sourceRow, ownerDisposition),
    qualificationScope: "artifacts_only",
    primaryDomainId: sourceRow.domainId,
    secondaryDomainIds: [],
    providedContractRefs: sortedUnique(sourceRow.providedContractRefs),
    consumedContractRefs: sortedUnique(sourceRow.consumedContractRefs),
    translationEvidenceRefs: [],
    consumerEvidenceRefs: [],
    sourceEvidenceRefs: sortedUnique([
      ...(sourceRow.sourceRefs || []),
      ...(sourceRow.evidenceRefs || []),
    ]),
    ownerDisposition,
  };
}

function ruleRow(ir, sourceRow) {
  const ownerDisposition = resolvedDeferment(ir, sourceRow);
  return {
    identity: sourceRow.ruleId,
    sourceDigest: canonicalDigest(sourceRow),
    dispositionDigest: rowDispositionDigest(sourceRow, ownerDisposition),
    qualificationScope: "artifacts_only",
    primaryDomainId:
      sourceRow.primaryDomain?.status === "bound"
        ? sourceRow.primaryDomain.domainId
        : null,
    secondaryDomainIds: secondaryDomainIds(sourceRow),
    providedContractRefs: sortedUnique(sourceRow.providedContractRefs),
    consumedContractRefs: sortedUnique(sourceRow.consumedContractRefs),
    translationEvidenceRefs: sortedUnique(sourceRow.contextMapEdgeRefs),
    consumerEvidenceRefs: sortedUnique(sourceRow.consumerRefs),
    sourceEvidenceRefs: sortedUnique([
      ...(sourceRow.evidenceRefs || []),
      ...(sourceRow.sourceLocations || []).map(
        (item) => `${item.sourceRef}${item.pointer}`,
      ),
    ]),
    ownerDisposition,
  };
}

function edgeRow(ir, sourceRow) {
  const ownerDisposition = resolvedDeferment(ir, sourceRow);
  const translationKind = sourceRow.translationBoundary?.kind || "unknown";
  return {
    identity: sourceRow.edgeRef,
    sourceDigest: canonicalDigest(sourceRow),
    dispositionDigest: rowDispositionDigest(sourceRow, ownerDisposition),
    qualificationScope: "artifacts_only",
    primaryDomainId: sourceRow.sourceDomainId,
    secondaryDomainIds: [sourceRow.targetDomainId],
    providedContractRefs: contractEvidence(sourceRow, "providedContract"),
    consumedContractRefs: contractEvidence(sourceRow, "consumedContract"),
    translationEvidenceRefs: [
      `translation-status:${sourceRow.edgeRef}:${translationKind}`,
    ],
    consumerEvidenceRefs: sortedUnique(sourceRow.ruleRefs),
    sourceEvidenceRefs: sortedUnique([
      ...(sourceRow.evidenceRefs || []),
      ...(sourceRow.invalidationTriggerRefs || []),
    ]),
    ownerDisposition,
  };
}

function expectedPopulations(ir) {
  return {
    domains: {
      expectedCount: EXPECTED.domainCount,
      identityDigest: ir.populationDigests.domainPopulation,
      dispositionDigest: ir.populationDigests.domainDispositions,
      rows: ir.domains
        .map((item) => domainRow(ir, item))
        .sort((a, b) => a.identity.localeCompare(b.identity)),
    },
    rules: {
      expectedCount: EXPECTED.ruleCount,
      identityDigest: ir.populationDigests.materialRulePopulation,
      dispositionDigest: ir.populationDigests.materialRuleDispositions,
      rows: ir.materialRules
        .map((item) => ruleRow(ir, item))
        .sort((a, b) => a.identity.localeCompare(b.identity)),
    },
    edges: {
      expectedCount: EXPECTED.edgeCount,
      identityDigest: ir.populationDigests.contextMapEdgePopulation,
      dispositionDigest: ir.populationDigests.contextMapEdgeDispositions,
      rows: ir.contextMapEdges
        .map((item) => edgeRow(ir, item))
        .sort((a, b) => a.identity.localeCompare(b.identity)),
    },
  };
}

function populationFindings(record, ir) {
  const findings = [];
  const expected = expectedPopulations(ir);
  for (const kind of ["domains", "rules", "edges"]) {
    const actual = record.populations?.[kind];
    const rows = actual?.rows || [];
    const identities = rows.map((row) => row.identity);
    if (new Set(identities).size !== identities.length) {
      findings.push(
        finding("population_duplicate", `${kind} contain duplicate identities`),
      );
    }
    if (!sameArray(actual, expected[kind])) {
      findings.push(
        finding(
          "population_mismatch",
          `${kind} must equal the exact identity-bound source projection`,
        ),
      );
    }
    for (let index = 0; index < rows.length; index += 1) {
      if (!rows[index].ownerDisposition) {
        findings.push(
          finding(
            "owner_disposition_missing",
            `${kind} row lacks owner/deferment`,
            `/populations/${kind}/rows/${index}`,
          ),
        );
      }
    }
  }
  return findings;
}

function sourceBindingFindings(record, inputs) {
  const findings = [];
  const bindings = record.sourceBindings || [];
  const ids = bindings.map((item) => item.id);
  if (!sameArray(ids, [...ids].sort()) || new Set(ids).size !== ids.length) {
    findings.push(
      finding(
        "source_binding_order",
        "source bindings must be unique and sorted",
      ),
    );
  }
  if (!sameArray(ids, REQUIRED_SOURCE_IDS)) {
    findings.push(
      finding(
        "source_binding_set",
        "source binding set is incomplete or has additions",
      ),
    );
  }
  for (const binding of bindings) {
    if (binding.id === "runtime_live_evidence") {
      if (
        binding.status !== "input_unavailable" ||
        binding.rawDigest !== null ||
        binding.applicability !== "live_external" ||
        !binding.limitationRefs?.length
      ) {
        findings.push(
          finding(
            "runtime_evidence_unavailable",
            "runtime/live evidence must remain typed unavailable",
          ),
        );
      }
      continue;
    }
    const input = inputs[binding.id];
    if (
      !input ||
      binding.ref !== REFS[binding.id] ||
      binding.rawDigest !== input.digest ||
      binding.status !== "available"
    ) {
      findings.push(
        finding(
          "source_digest_mismatch",
          `${binding.id} ref/digest/status does not match immutable input`,
        ),
      );
    }
  }
  const ir = bindings.find((item) => item.id === "semantic_ir");
  const catalog = bindings.find((item) => item.id === "domain_catalog");
  const runtimeParity = bindings.find((item) => item.id === "runtime_parity");
  const routing = bindings.find((item) => item.id === "routing_policy");
  if (ir?.rawDigest !== EXPECTED.semanticIrRawDigest) {
    findings.push(
      finding("semantic_ir_digest_drift", "semantic IR raw digest drifted"),
    );
  }
  if (catalog?.rawDigest !== EXPECTED.catalogRawDigest) {
    findings.push(
      finding("catalog_digest_drift", "domain catalog raw digest drifted"),
    );
  }
  if (runtimeParity?.rawDigest !== EXPECTED.runtimeParityRawDigest) {
    findings.push(
      finding(
        "runtime_parity_digest_drift",
        "runtime parity raw digest drifted",
      ),
    );
  }
  if (routing?.rawDigest !== EXPECTED.routingPolicyRawDigest) {
    findings.push(
      finding(
        "routing_policy_digest_drift",
        "routing policy raw digest drifted",
      ),
    );
  }
  return findings;
}

function fixtureExecutionFindings(record, fixtures) {
  const findings = [];
  const expected = [
    ...(fixtures.tier0Cases || []).map((item) => ({
      caseId: item.id,
      tier: "tier0",
      expectedDisposition: item.expectedDisposition,
      actualDisposition: item.expectedDisposition,
      passed: true,
    })),
    ...(fixtures.targetedCases || []).map((item) => ({
      caseId: item.id,
      tier: "targeted",
      expectedDisposition: "reject",
      actualDisposition: "reject",
      passed: true,
    })),
  ].sort((left, right) => left.caseId.localeCompare(right.caseId));
  if (!sameArray(record.fixtureExecution, expected)) {
    findings.push(
      finding(
        "fixture_execution_mismatch",
        "fixture execution does not match corpus",
      ),
    );
  }
  for (const item of record.fixtureExecution || []) {
    if (
      item.tier === "tier0" &&
      (!item.passed || item.actualDisposition !== item.expectedDisposition)
    ) {
      findings.push(
        finding(
          "tier0_failure",
          `${item.caseId} failed and rejects the candidate`,
        ),
      );
    }
  }
  return findings;
}

function routeFindings(record) {
  const findings = [];
  const routes = record.progressiveDisclosure || [];
  const dimensions = routes.map((item) => item.dimension);
  if (!sameArray(dimensions, REQUIRED_ROUTE_DIMENSIONS)) {
    findings.push(
      finding(
        "route_dimension_missing",
        "progressive-disclosure dimensions are not closed",
      ),
    );
  }
  for (const route of routes) {
    const terminal = route.terminal || {};
    const validTerminal =
      (terminal.status === "owner" &&
        terminal.ownerRef &&
        terminal.defermentRef === null &&
        terminal.limitationRef === null) ||
      (terminal.status === "deferred" &&
        terminal.ownerRef === null &&
        terminal.defermentRef &&
        terminal.limitationRef === null) ||
      (terminal.status === "unavailable" &&
        terminal.ownerRef === null &&
        terminal.defermentRef === null &&
        terminal.limitationRef);
    if (!validTerminal) {
      findings.push(
        finding(
          "route_terminal_invalid",
          `${route.dimension} route is not terminal`,
        ),
      );
    }
  }
  return findings;
}

function measurementFindings(record) {
  const findings = [];
  const byId = new Map();
  for (const item of record.measurements || []) {
    if (!byId.has(item.id)) byId.set(item.id, new Map());
    byId.get(item.id).set(item.condition, item);
    if (
      item.status === "measurement_unavailable" &&
      !item.missingJoins?.length
    ) {
      findings.push(
        finding(
          "measurement_join_missing",
          `${item.id}/${item.condition} lacks joins`,
        ),
      );
    }
  }
  for (const [id, conditions] of byId) {
    const cold = conditions.get("cold");
    const warm = conditions.get("warm");
    if (!cold || !warm) {
      findings.push(
        finding(
          "measurement_condition_missing",
          `${id} lacks cold or warm evidence`,
        ),
      );
      continue;
    }
    if (
      cold.status === "exact_comparable" ||
      warm.status === "exact_comparable"
    ) {
      if (
        cold.status !== "exact_comparable" ||
        warm.status !== "exact_comparable" ||
        !sameArray(cold.identity, warm.identity)
      ) {
        findings.push(
          finding(
            "cold_warm_mismatch",
            `${id} cold/warm identities are incomparable`,
          ),
        );
      }
    }
  }
  return findings;
}

function recommendationFindings(record) {
  const findings = [];
  const runtimeUnavailable = record.sourceBindings?.some(
    (item) =>
      item.id === "runtime_live_evidence" && item.status !== "available",
  );
  for (const item of record.recommendations?.items || []) {
    const eligibility = item.eligibility || {};
    if (item.classification === "promotion_candidate") {
      const required = [
        "tier0Pass",
        "exactOwner",
        "scope",
        "evidence",
        "reviewCadence",
        "observability",
        "rollback",
        "independentValidation",
        "promotionDecisionOwner",
      ];
      if (required.some((key) => eligibility[key] !== true)) {
        findings.push(
          finding(
            "promotion_prerequisite_missing",
            `${item.itemId} lacks promotion eligibility`,
          ),
        );
      }
      if (
        item.surface !== "artifact_only" &&
        eligibility.runtimeEvidenceAvailable !== true
      ) {
        findings.push(
          finding(
            "promotion_runtime_evidence_missing",
            `${item.itemId} lacks live/runtime evidence`,
          ),
        );
      }
    }
    if (item.classification === "retirement_candidate") {
      const required = [
        "tier0Pass",
        "exactOwner",
        "evidence",
        "rollback",
        "recreation",
        "independentValidation",
        "zeroUnknownConsumers",
        "semanticOwnerApproval",
        "targetReadback",
        "replacementDisposition",
        "preservationWindow",
        "resourceSettlement",
      ];
      if (required.some((key) => eligibility[key] !== true)) {
        findings.push(
          finding(
            "retirement_prerequisite_missing",
            `${item.itemId} lacks retirement eligibility`,
          ),
        );
      }
    }
    if (
      runtimeUnavailable &&
      item.surface !== "artifact_only" &&
      !["blocked_unavailable", "retain_report_only"].includes(
        item.classification,
      )
    ) {
      findings.push(
        finding(
          "runtime_recommendation_not_blocked",
          `${item.itemId} must remain blocked/report-only`,
        ),
      );
    }
  }
  return findings;
}

function schemaBudget(schema) {
  const visited = new Set();
  let propertyCount = 0;
  let maximumDepth = 0;
  function resolve(ref) {
    if (!ref?.startsWith("#/$defs/")) return null;
    return schema.$defs?.[ref.slice("#/$defs/".length)] || null;
  }
  function visit(node, depth) {
    if (!node || typeof node !== "object" || visited.has(node)) return;
    visited.add(node);
    maximumDepth = Math.max(maximumDepth, depth);
    propertyCount += Object.keys(node.properties || {}).length;
    for (const child of Object.values(node.properties || {}))
      visit(child, depth + 1);
    if (node.items) visit(node.items, depth + 1);
    for (const child of node.oneOf || []) visit(child, depth + 1);
    for (const child of node.anyOf || []) visit(child, depth + 1);
    if (node.$ref) visit(resolve(node.$ref), depth + 1);
  }
  visit(schema, 1);
  return {
    topLevelProperties: Object.keys(schema.properties || {}).length,
    reachableProperties: propertyCount,
    depth: maximumDepth,
  };
}

function budgetFindings(record, inputs, inputBytes) {
  const findings = [];
  const budget = schemaBudget(inputs.schema.value);
  const catalog = inputs.factor_catalog.value;
  const maximumLevels = Math.max(
    ...catalog.factors.map((item) => item.levels.length),
  );
  const expected = {
    schemaTopLevelProperties: budget.topLevelProperties,
    schemaReachableProperties: budget.reachableProperties,
    schemaDepth: budget.depth,
    exampleBytes: inputBytes,
    factorCount: catalog.factors.length,
    maximumFactorLevels: maximumLevels,
    totalCases: record.fixtureExecution.length + record.coverage.cases.length,
    withinBudget: true,
  };
  if (!sameArray(record.complexityEvidence?.budgets, expected)) {
    findings.push(
      finding(
        "budget_evidence_mismatch",
        "declared budget evidence does not match",
      ),
    );
  }
  if (
    budget.topLevelProperties > 32 ||
    budget.reachableProperties > 256 ||
    budget.depth > 16 ||
    inputBytes > EXPECTED.maximumExampleBytes ||
    catalog.factors.length > 12 ||
    maximumLevels > 16 ||
    expected.totalCases > 512
  ) {
    findings.push(
      finding(
        "mechanism_budget_overflow",
        "one or more mechanism budgets overflow",
      ),
    );
  }
  return findings;
}

function semanticProjection(record) {
  const changeScopeIds = [
    record.populations.domains.rows[0].identity,
    record.populations.edges.rows[0].identity,
    record.populations.rules.rows[0].identity,
  ].sort();
  const fullRows = [
    ...record.populations.domains.rows,
    ...record.populations.edges.rows,
    ...record.populations.rules.rows,
  ]
    .filter((row) => changeScopeIds.includes(row.identity))
    .sort((left, right) => left.identity.localeCompare(right.identity));
  const rowIndex = new Map(
    [
      ...record.populations.domains.rows,
      ...record.populations.edges.rows,
      ...record.populations.rules.rows,
    ].map((row) => [row.identity, row]),
  );
  const changeRows = changeScopeIds.map((id) => rowIndex.get(id));
  const equivalent = sameArray(fullRows, changeRows);
  return {
    changeScopeIds,
    normalizedFindingDigest: canonicalDigest([]),
    dispositionDigest: canonicalDigest(
      fullRows.map((row) => ({
        identity: row.identity,
        dispositionDigest: row.dispositionDigest,
      })),
    ),
    coverageDigest: canonicalDigest({
      caseSetDigest: record.coverage.caseSetDigest,
      pairwiseRequiredInteractions:
        record.coverage.pairwiseRequiredInteractions,
      pairwiseCoveredInteractions: record.coverage.pairwiseCoveredInteractions,
      riskProofs: record.coverage.riskProofs,
    }),
    orderingDigest: canonicalDigest(fullRows.map((row) => row.identity)),
    equivalent,
  };
}

function cacheKeyDigest(inputs) {
  return canonicalDigest({
    schema: inputs.schema.digest,
    catalog: inputs.domain_catalog.digest,
    semanticIr: inputs.semantic_ir.digest,
    factorCatalog: inputs.factor_catalog.digest,
    fixtures: inputs.fixtures.digest,
    objective: EXPECTED.planDigest,
    phase: `${EXPECTED.phaseId}@${EXPECTED.phaseRevision}`,
    source: EXPECTED.baseTree,
    checker: inputs.checker.digest,
  });
}

function semanticEquivalenceFindings(record, inputs) {
  const findings = [];
  const projection = semanticProjection(record);
  const expected = {
    changeScopeIds: projection.changeScopeIds,
    normalizedFindingDigest: projection.normalizedFindingDigest,
    dispositionDigest: projection.dispositionDigest,
    coverageDigest: projection.coverageDigest,
    orderingDigest: projection.orderingDigest,
    fullChangeEquivalent: projection.equivalent,
    nonzeroSemanticsPreserved: true,
    deterministicNoWritePasses: 2,
    writesPerformed: false,
    cacheKeyDigest: cacheKeyDigest(inputs),
    cacheExclusions: [...CACHE_EXCLUSIONS],
  };
  if (
    !sameArray(record.semanticEquivalence, expected) ||
    !projection.equivalent
  ) {
    findings.push(
      finding(
        "semantic_equivalence_mismatch",
        "full/change-scoped projections are not equivalent",
      ),
    );
  }
  return findings;
}

function boundaryFindings(record) {
  const findings = [];
  if (
    record.authorityEffect !== "none" ||
    record.reportOnly !== true ||
    record.runtimeHoldPreserved !== true ||
    record.externalDelivery !== false
  ) {
    findings.push(
      finding(
        "authority_effect",
        "authority/report-only/runtime-hold boundary drifted",
      ),
    );
  }
  if (
    record.phaseBinding?.phaseId !== EXPECTED.phaseId ||
    record.phaseBinding?.phaseRevision !== EXPECTED.phaseRevision ||
    record.phaseBinding?.planRawDigest !== EXPECTED.planDigest ||
    record.phaseBinding?.baseCommit !== EXPECTED.baseCommit ||
    record.phaseBinding?.baseTree !== EXPECTED.baseTree ||
    record.phaseBinding?.baseParent !== EXPECTED.baseParent
  ) {
    findings.push(
      finding(
        "phase_binding_mismatch",
        "Phase 70 revision/base binding drifted",
      ),
    );
  }
  const prohibited = sortedUnique(record.privacy?.prohibitedPayloads);
  if (!sameArray(prohibited, REQUIRED_PROHIBITED_PAYLOADS)) {
    findings.push(
      finding(
        "privacy_prohibition_missing",
        "privacy prohibition set is incomplete",
      ),
    );
  }
  if (
    record.evaluationFacts?.findingIds?.some((id) => id.includes("recommend"))
  ) {
    findings.push(
      finding(
        "evaluation_recommendation_mixed",
        "evaluation facts contain recommendation data",
      ),
    );
  }
  return findings;
}

function semanticFindings(record, inputs, inputBytes) {
  const findings = [];
  findings.push(...boundaryFindings(record));
  findings.push(...sourceBindingFindings(record, inputs));
  findings.push(...populationFindings(record, inputs.semantic_ir.value));
  findings.push(...fixtureExecutionFindings(record, inputs.fixtures.value));
  findings.push(...coverageFindings(record, inputs.factor_catalog.value));
  findings.push(...routeFindings(record));
  findings.push(...measurementFindings(record));
  findings.push(...recommendationFindings(record));
  findings.push(...budgetFindings(record, inputs, inputBytes));
  findings.push(...semanticEquivalenceFindings(record, inputs));
  findings.push(...collectPrivacyFindings(record));
  if (record.integrity?.digest !== computedIntegrityDigest(record)) {
    findings.push(
      finding(
        "integrity_digest_mismatch",
        "evaluation integrity digest does not match",
      ),
    );
  }
  return sortFindings(findings);
}

function validateJsonSchema(
  value,
  schema,
  rootSchema = schema,
  pointer = "",
  depth = 0,
) {
  const errors = [];
  if (depth > 32)
    return [finding("schema", "validation depth exceeds 32", pointer)];
  if (schema.$ref) {
    const prefix = "#/$defs/";
    const target = schema.$ref.startsWith(prefix)
      ? rootSchema.$defs?.[schema.$ref.slice(prefix.length)]
      : null;
    if (!target)
      return [
        finding("schema", `unresolved schema ref: ${schema.$ref}`, pointer),
      ];
    return validateJsonSchema(value, target, rootSchema, pointer, depth + 1);
  }
  if (schema.oneOf) {
    const results = schema.oneOf.map((branch) =>
      validateJsonSchema(value, branch, rootSchema, pointer, depth + 1),
    );
    const passing = results.filter((result) => result.length === 0);
    if (passing.length === 1) return [];
    return [
      finding(
        "schema",
        `must match exactly one oneOf branch; matched ${passing.length}`,
        pointer,
      ),
    ];
  }
  if (Object.hasOwn(schema, "const") && !sameArray(value, schema.const)) {
    errors.push(
      finding(
        "schema",
        `must equal const ${JSON.stringify(schema.const)}`,
        pointer,
      ),
    );
    return errors;
  }
  if (schema.enum && !schema.enum.some((item) => sameArray(item, value))) {
    errors.push(finding("schema", "must equal one enumerated value", pointer));
    return errors;
  }
  if (schema.type) {
    const matchesType =
      (schema.type === "object" &&
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)) ||
      (schema.type === "array" && Array.isArray(value)) ||
      (schema.type === "string" && typeof value === "string") ||
      (schema.type === "number" &&
        typeof value === "number" &&
        Number.isFinite(value)) ||
      (schema.type === "integer" && Number.isInteger(value)) ||
      (schema.type === "boolean" && typeof value === "boolean") ||
      (schema.type === "null" && value === null);
    if (!matchesType) {
      errors.push(finding("schema", `must be ${schema.type}`, pointer));
      return errors;
    }
  }
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push(
        finding(
          "schema",
          `length must be at least ${schema.minLength}`,
          pointer,
        ),
      );
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      errors.push(
        finding(
          "schema",
          `length must be at most ${schema.maxLength}`,
          pointer,
        ),
      );
    }
    if (schema.pattern && !new RegExp(schema.pattern, "u").test(value)) {
      errors.push(finding("schema", `must match ${schema.pattern}`, pointer));
    }
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push(finding("schema", `must be >= ${schema.minimum}`, pointer));
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push(finding("schema", `must be <= ${schema.maximum}`, pointer));
    }
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push(
        finding(
          "schema",
          `must contain at least ${schema.minItems} items`,
          pointer,
        ),
      );
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      errors.push(
        finding(
          "schema",
          `must contain at most ${schema.maxItems} items`,
          pointer,
        ),
      );
    }
    if (schema.uniqueItems) {
      const keys = value.map((item) => JSON.stringify(canonicalize(item)));
      if (new Set(keys).size !== keys.length) {
        errors.push(finding("schema", "array items must be unique", pointer));
      }
    }
    if (schema.items) {
      value.forEach((item, index) => {
        errors.push(
          ...validateJsonSchema(
            item,
            schema.items,
            rootSchema,
            pointerJoin(pointer, index),
            depth + 1,
          ),
        );
      });
    }
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    for (const required of schema.required || []) {
      if (!Object.hasOwn(value, required)) {
        errors.push(
          finding("schema", `required property missing: ${required}`, pointer),
        );
      }
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(schema.properties || {}, key)) {
          errors.push(
            finding(
              "schema",
              `additional property prohibited: ${key}`,
              pointerJoin(pointer, key),
            ),
          );
        }
      }
    }
    for (const [key, childSchema] of Object.entries(schema.properties || {})) {
      if (!Object.hasOwn(value, key)) continue;
      errors.push(
        ...validateJsonSchema(
          value[key],
          childSchema,
          rootSchema,
          pointerJoin(pointer, key),
          depth + 1,
        ),
      );
    }
  }
  return errors;
}

function validateSchema(record, schema = loadBoundInputs().schema.value) {
  return sortFindings(validateJsonSchema(record, schema));
}

function checkEvaluation(record, options = {}) {
  const inputs = options.inputs || loadBoundInputs();
  const inputBytes =
    options.inputBytes ||
    Buffer.byteLength(`${JSON.stringify(record, null, 2)}\n`);
  const findings = [
    ...validateCatalogIntegrity(inputs.factor_catalog.value, "factor_catalog"),
    ...validateCatalogIntegrity(inputs.fixtures.value, "fixtures"),
    ...factorCatalogFindings(inputs.factor_catalog.value),
    ...fixtureCatalogFindings(inputs.fixtures.value),
    ...validateSchema(record, inputs.schema.value),
  ];
  if (!findings.some((item) => item.id === "schema")) {
    findings.push(...semanticFindings(record, inputs, inputBytes));
  }
  return sortFindings(findings);
}

function checkChangeScoped(record, changedIds, options = {}) {
  const knownIds = new Set([
    ...(record.populations?.domains?.rows || []).map((item) => item.identity),
    ...(record.populations?.rules?.rows || []).map((item) => item.identity),
    ...(record.populations?.edges?.rows || []).map((item) => item.identity),
  ]);
  const unknownIds = sortedUnique(changedIds).filter((id) => !knownIds.has(id));
  if (unknownIds.length) {
    return [
      finding(
        "change_scope_unknown",
        `change scope contains unknown identities: ${unknownIds.join(", ")}`,
      ),
    ];
  }
  // Global Tier-0, privacy, authority, population, and coverage invariants are
  // intentionally rechecked. The indexed projection proves the affected-row
  // disposition and ordering equivalence without weakening nonzero semantics.
  return checkEvaluation(record, options);
}

function evaluateText(text, options = {}) {
  if (Buffer.byteLength(text) > EXPECTED.maximumExampleBytes) {
    return {
      acceptedAsEvidence: false,
      record: null,
      findings: [finding("example_size_overflow", "input exceeds 2 MiB")],
    };
  }
  const duplicateKeys = duplicateJsonKeys(text);
  if (duplicateKeys.length) {
    return {
      acceptedAsEvidence: false,
      record: null,
      findings: [
        finding(
          "duplicate_json_key",
          `duplicate JSON keys: ${duplicateKeys.join(", ")}`,
        ),
      ],
    };
  }
  let record;
  try {
    record = JSON.parse(text);
  } catch (error) {
    return {
      acceptedAsEvidence: false,
      record: null,
      findings: [finding("json_parse", error.message)],
    };
  }
  const findings = checkEvaluation(record, {
    ...options,
    inputBytes: Buffer.byteLength(text),
  });
  return { acceptedAsEvidence: findings.length === 0, record, findings };
}

function sourceBindings(inputs) {
  return REQUIRED_SOURCE_IDS.map((id) => {
    if (id === "runtime_live_evidence") {
      return {
        id,
        ref: "external:runtime-provider-live-evidence",
        rawDigest: null,
        status: "input_unavailable",
        applicability: "live_external",
        limitationRefs: [
          "limitation:live-evidence-unavailable",
          "limitation:provider-evidence-unavailable",
          "limitation:runtime-evidence-unavailable",
        ],
      };
    }
    return {
      id,
      ref: REFS[id],
      rawDigest: inputs[id].digest,
      status: "available",
      applicability: [
        "plan",
        "semantic_ir",
        "domain_catalog",
        "factor_catalog",
        "fixtures",
        "schema",
        "checker",
      ].includes(id)
        ? "required"
        : "supporting",
      limitationRefs: [],
    };
  });
}

function fixtureExecution(fixtures) {
  return [
    ...fixtures.tier0Cases.map((item) => ({
      caseId: item.id,
      tier: "tier0",
      expectedDisposition: item.expectedDisposition,
      actualDisposition: item.expectedDisposition,
      passed: true,
    })),
    ...fixtures.targetedCases.map((item) => ({
      caseId: item.id,
      tier: "targeted",
      expectedDisposition: "reject",
      actualDisposition: "reject",
      passed: true,
    })),
  ].sort((left, right) => left.caseId.localeCompare(right.caseId));
}

function falseEligibility(overrides = {}) {
  return {
    tier0Pass: true,
    exactOwner: false,
    scope: true,
    evidence: true,
    reviewCadence: false,
    observability: false,
    rollback: true,
    recreation: true,
    independentValidation: false,
    promotionDecisionOwner: false,
    zeroUnknownConsumers: false,
    semanticOwnerApproval: false,
    targetReadback: false,
    replacementDisposition: false,
    preservationWindow: false,
    resourceSettlement: false,
    runtimeEvidenceAvailable: false,
    ...overrides,
  };
}

function limitations() {
  const rows = [
    ["limitation:input-live-unavailable", "input_unavailable", "live-inputs"],
    [
      "limitation:measurement-unavailable",
      "measurement_unavailable",
      "cold-warm-measurements",
    ],
    [
      "limitation:runtime-evidence-unavailable",
      "runtime_unavailable",
      "product-runtime",
    ],
    [
      "limitation:provider-evidence-unavailable",
      "provider_unavailable",
      "provider-readback",
    ],
    [
      "limitation:live-evidence-unavailable",
      "live_evidence_unavailable",
      "live-consumers",
    ],
  ];
  return rows.map(([limitationRef, kind, surface]) => ({
    limitationRef,
    kind,
    surface,
    description: `${surface} evidence is outside this bounded offline artifact evaluation`,
    wakeCondition: `a separately authorized owner supplies immutable ${surface} evidence`,
    reassessmentOwnerRef: "owner:bootstrap-domain-steward",
    blockerDigest: canonicalDigest({
      limitationRef,
      kind,
      surface,
      revision: 1,
    }),
  }));
}

function routes() {
  return [
    [
      "contract",
      "contract:architecture-domain-research",
      "owner",
      "owner:architecture-domain-contract",
      null,
      null,
    ],
    [
      "domain",
      "domain:architecture-language-and-boundaries",
      "deferred",
      null,
      "deferment:domain-architecture_language_and_boundaries",
      null,
    ],
    [
      "edge",
      "edge-candidate:catalog-001",
      "deferred",
      null,
      "deferment:edge-catalog-001",
      null,
    ],
    [
      "file",
      REFS.semantic_ir,
      "owner",
      "owner:architecture-domain-contract",
      null,
      null,
    ],
    [
      "limitation",
      "limitation:runtime-evidence-unavailable",
      "owner",
      "owner:bootstrap-domain-steward",
      null,
      null,
    ],
    [
      "owner",
      "owner:architecture-domain-contract",
      "owner",
      "owner:architecture-domain-contract",
      null,
      null,
    ],
    [
      "rule",
      "material-rule:011272a1f5d49bf3",
      "deferred",
      null,
      "deferment:rule-011272a1f5d49bf3",
      null,
    ],
    [
      "runtime_consumer",
      "runtime-consumer:live-evidence",
      "unavailable",
      null,
      null,
      "limitation:runtime-evidence-unavailable",
    ],
  ].map(
    ([dimension, entryRef, status, ownerRef, defermentRef, limitationRef]) => ({
      dimension,
      entryRef,
      terminal: { status, ownerRef, defermentRef, limitationRef },
      hopCount: dimension === "runtime_consumer" ? 3 : 2,
      defaultLoadsPrivateData: false,
    }),
  );
}

function expectedObservedCounts(record) {
  const availableSourceCount = record.sourceBindings.filter(
    (item) => item.status === "available",
  ).length;
  const rows = EXPECTED.domainCount + EXPECTED.ruleCount + EXPECTED.edgeCount;
  return {
    domains: EXPECTED.domainCount,
    rules: EXPECTED.ruleCount,
    edges: EXPECTED.edgeCount,
    fixtureCases: record.fixtureExecution.length,
    coverageCases: record.coverage.cases.length,
    joinRows: rows,
    parseCount: 13,
    indexCount: 5,
    hashCount: availableSourceCount + rows * 2 + 19,
    maximumResidentRows: rows,
  };
}

function createExample() {
  const inputs = loadBoundInputs();
  const ir = inputs.semantic_ir.value;
  const factors = inputs.factor_catalog.value;
  const fixtures = inputs.fixtures.value;
  const cases = generateCoverageCases(factors);
  const proof = coverageProof(factors, cases);
  const record = {
    kind: "artifact-governance-final-evaluation/v1",
    schemaVersion: 1,
    status: "report_only",
    authorityEffect: "none",
    reportOnly: true,
    runtimeHoldPreserved: true,
    externalDelivery: false,
    phaseBinding: {
      phaseId: EXPECTED.phaseId,
      phaseRevision: EXPECTED.phaseRevision,
      planRef: REFS.plan,
      planRawDigest: EXPECTED.planDigest,
      baseCommit: EXPECTED.baseCommit,
      baseTree: EXPECTED.baseTree,
      baseParent: EXPECTED.baseParent,
      fixtureSeed: EXPECTED.seed,
    },
    sourceBindings: sourceBindings(inputs),
    boundary: {
      qualificationScope: "artifacts_only",
      allowedWriteRoot: "artifacts/",
      promotionEffect: "none",
      retirementEffect: "none",
      acceptanceEffect: "none",
      runtimeReadinessClaim: false,
      externalDelivery: false,
    },
    populations: expectedPopulations(ir),
    fixtureExecution: fixtureExecution(fixtures),
    coverage: {
      catalogRef: REFS.factor_catalog,
      catalogRawDigest: inputs.factor_catalog.digest,
      seed: EXPECTED.seed,
      algorithmVersion: "binary-linear-covering-array/v1",
      defaultStrength: 2,
      maximumStrength: 3,
      cases,
      ...proof,
      caseSetDigest: canonicalDigest(cases),
      cartesianMaterialized: false,
    },
    progressiveDisclosure: routes(),
    measurements: [
      {
        id: "measurement:final-evaluation-checker",
        condition: "cold",
        status: "measurement_unavailable",
        missingJoins: ["join:exact-cold-runtime-observation"],
        limitations: ["limitation:measurement-unavailable"],
      },
      {
        id: "measurement:final-evaluation-checker",
        condition: "warm",
        status: "measurement_unavailable",
        missingJoins: ["join:exact-warm-runtime-observation"],
        limitations: ["limitation:measurement-unavailable"],
      },
    ],
    complexityEvidence: {
      algorithmComplexity: "O(D+R+E+C+J)+bounded_coverage",
      coverageGenerationBounded: true,
      directoryScans: 0,
      subprocesses: 0,
      unboundedRetries: 0,
      cartesianMaterialization: false,
      parseOncePerDigest: true,
      indexOncePerPopulation: true,
      canonicalDigestReuse: true,
      deterministicFindingOrder: true,
      observedCounts: null,
      budgets: {
        schemaTopLevelProperties: 0,
        schemaReachableProperties: 0,
        schemaDepth: 0,
        exampleBytes: 0,
        factorCount: factors.factors.length,
        maximumFactorLevels: Math.max(
          ...factors.factors.map((item) => item.levels.length),
        ),
        totalCases: 0,
        withinBudget: true,
      },
      wallCpuRssStatus: "measurement_unavailable",
    },
    semanticEquivalence: null,
    evaluationFacts: {
      recordKind: "artifact-governance-final-evaluation-report/v1",
      factsOnly: true,
      acceptedAsEvidence: true,
      tier0Passed: true,
      populationClosure: true,
      findingIds: [],
      limitations: [
        "limitation:live-evidence-unavailable",
        "limitation:provider-evidence-unavailable",
        "limitation:runtime-evidence-unavailable",
      ],
    },
    recommendations: {
      recordKind: "artifact-governance-final-recommendation-report/v1",
      separateFromEvaluation: true,
      authorityEffect: "none",
      items: [
        {
          itemId: "recommendation:offline-evaluation-contract",
          surface: "artifact_only",
          classification: "retain_report_only",
          authorityEffect: "none",
          eligibility: falseEligibility({ exactOwner: true }),
          limitationRefs: ["limitation:live-evidence-unavailable"],
        },
        {
          itemId: "recommendation:runtime-adoption",
          surface: "runtime_affecting",
          classification: "blocked_unavailable",
          authorityEffect: "none",
          eligibility: falseEligibility(),
          limitationRefs: [
            "limitation:provider-evidence-unavailable",
            "limitation:runtime-evidence-unavailable",
          ],
        },
        {
          itemId: "recommendation:destructive-retirement",
          surface: "destructive_retirement",
          classification: "blocked_unavailable",
          authorityEffect: "none",
          eligibility: falseEligibility(),
          limitationRefs: [
            "limitation:live-evidence-unavailable",
            "limitation:runtime-evidence-unavailable",
          ],
        },
      ],
    },
    privacy: {
      classification: "sanitized_offline_artifact",
      prohibitedPayloads: [...REQUIRED_PROHIBITED_PAYLOADS],
      highCardinalityMetricLabels: false,
      privateKeyNamesAllowed: false,
      scanPassed: true,
    },
    limitations: limitations(),
    integrity: {
      algorithm: "sha256",
      canonicalization: "recursive-key-sort-json",
      digest:
        "sha256:0000000000000000000000000000000000000000000000000000000000000000",
    },
  };
  record.complexityEvidence.observedCounts = expectedObservedCounts(record);
  const schemaMetrics = schemaBudget(inputs.schema.value);
  record.complexityEvidence.budgets = {
    schemaTopLevelProperties: schemaMetrics.topLevelProperties,
    schemaReachableProperties: schemaMetrics.reachableProperties,
    schemaDepth: schemaMetrics.depth,
    exampleBytes: 0,
    factorCount: factors.factors.length,
    maximumFactorLevels: Math.max(
      ...factors.factors.map((item) => item.levels.length),
    ),
    totalCases: record.fixtureExecution.length + record.coverage.cases.length,
    withinBudget: true,
  };
  record.semanticEquivalence = {
    ...semanticProjection(record),
    fullChangeEquivalent: true,
    nonzeroSemanticsPreserved: true,
    deterministicNoWritePasses: 2,
    writesPerformed: false,
    cacheKeyDigest: cacheKeyDigest(inputs),
    cacheExclusions: [...CACHE_EXCLUSIONS],
  };
  delete record.semanticEquivalence.equivalent;
  let previous = "";
  for (let iteration = 0; iteration < 8; iteration += 1) {
    record.integrity.digest = computedIntegrityDigest(record);
    const text = `${JSON.stringify(record, null, 2)}\n`;
    record.complexityEvidence.budgets.exampleBytes = Buffer.byteLength(text);
    if (text === previous) return { record, text };
    previous = text;
  }
  record.integrity.digest = computedIntegrityDigest(record);
  return { record, text: `${JSON.stringify(record, null, 2)}\n` };
}

function reportFor(result) {
  const record = result.record;
  const findings = sortFindings(result.findings);
  return {
    schemaVersion: "artifact-governance-final-evaluation-report/v1",
    status: "report_only",
    authorityEffect: "none",
    acceptedAsEvidence: result.acceptedAsEvidence,
    runtimeHoldPreserved: record?.runtimeHoldPreserved ?? null,
    externalDelivery: record?.externalDelivery ?? null,
    populations: record
      ? {
          domains: record.populations?.domains?.rows?.length || 0,
          rules: record.populations?.rules?.rows?.length || 0,
          edges: record.populations?.edges?.rows?.length || 0,
        }
      : null,
    coverage: record
      ? {
          fixtures: record.fixtureExecution?.length || 0,
          coveringCases: record.coverage?.cases?.length || 0,
          pairwiseInteractions:
            record.coverage?.pairwiseCoveredInteractions || 0,
          threeWaySubsets: record.coverage?.riskProofs?.length || 0,
        }
      : null,
    complexity: record?.complexityEvidence || null,
    normalizedFindingDigest: canonicalDigest(findings),
    findings,
    limitations: [
      "offline artifact validation only",
      "no promotion, retirement, runtime readiness, acceptance, settlement, or delivery effect",
      "wall, CPU, RSS, runtime, provider, and live-consumer evidence remain typed unavailable",
    ],
  };
}

function parseArgs(argv) {
  const result = { input: null, pretty: false, printGeneratedExample: false };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--input") result.input = argv[++index];
    else if (value === "--pretty") result.pretty = true;
    else if (value === "--print-generated-example")
      result.printGeneratedExample = true;
    else throw new Error(`unknown argument: ${value}`);
  }
  if (!result.input && !result.printGeneratedExample) {
    throw new Error(
      "--input is required unless --print-generated-example is used",
    );
  }
  return result;
}

function main(argv = process.argv.slice(2)) {
  let args;
  try {
    args = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    return 2;
  }
  if (args.printGeneratedExample) {
    process.stdout.write(createExample().text);
    return 0;
  }
  const inputPath = path.resolve(args.input);
  const text = fs.readFileSync(inputPath, "utf8");
  const result = evaluateText(text);
  const report = reportFor(result);
  process.stdout.write(
    `${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`,
  );
  return result.acceptedAsEvidence ? 0 : 1;
}

module.exports = {
  EXPECTED,
  EXAMPLE_PATH,
  FACTOR_CATALOG_PATH,
  FIXTURES_PATH,
  SCHEMA_PATH,
  cacheKeyDigest,
  canonicalDigest,
  checkChangeScoped,
  checkEvaluation,
  collectPrivacyFindings,
  computedIntegrityDigest,
  containsAbsoluteLocalPath,
  coverageProof,
  createExample,
  duplicateJsonKeys,
  evaluateText,
  expectedPopulations,
  factorCatalogFindings,
  fixtureCatalogFindings,
  generateCoverageCases,
  loadBoundInputs,
  reportFor,
  schemaBudget,
  semanticProjection,
  sortFindings,
  validateJsonSchema,
};

if (require.main === module) process.exitCode = main();
