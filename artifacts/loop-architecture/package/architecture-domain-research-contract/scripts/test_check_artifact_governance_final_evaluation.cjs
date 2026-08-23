#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const test = require("node:test");

const checker = require("./check_artifact_governance_final_evaluation.cjs");

const PACKAGE = path.resolve(__dirname, "..");
const EXAMPLE_TEXT = fs.readFileSync(checker.EXAMPLE_PATH, "utf8");
const EXAMPLE_BYTES = Buffer.byteLength(EXAMPLE_TEXT);
const EXAMPLE = JSON.parse(EXAMPLE_TEXT);
const INPUTS = checker.loadBoundInputs();
const FIXTURES = INPUTS.fixtures.value;

function copy(value = EXAMPLE) {
  return structuredClone(value);
}

function reseal(record) {
  record.integrity.digest = checker.computedIntegrityDigest(record);
  return record;
}

function findings(record, options = {}) {
  return checker.checkEvaluation(reseal(record), {
    inputs: INPUTS,
    inputBytes: options.inputBytes || EXAMPLE_BYTES,
  });
}

function ids(record) {
  return findings(record).map((item) => item.id);
}

function assertRejected(record, expectedId = null) {
  const result = findings(record);
  assert.ok(result.length > 0, "expected rejection");
  if (expectedId)
    assert.ok(
      result.some((item) => item.id === expectedId),
      JSON.stringify(result),
    );
}

function firstRecommendation(record, surface) {
  return record.recommendations.items.find((item) => item.surface === surface);
}

function exactIdentity(marker) {
  return {
    objectiveDigest: `sha256:${marker.repeat(64)}`,
    inputDigest: `sha256:${marker.repeat(64)}`,
    candidateDigest: `sha256:${marker.repeat(64)}`,
    commandDigest: `sha256:${marker.repeat(64)}`,
    runtimeDigest: `sha256:${marker.repeat(64)}`,
    platformDigest: `sha256:${marker.repeat(64)}`,
    repetitions: 2,
    unit: "milliseconds",
  };
}

function applyFixtureMutation(record, mutation) {
  switch (mutation) {
    case "none":
      break;
    case "authority_effect_promotion":
      record.authorityEffect = "promotion";
      break;
    case "retirement_without_consumers":
      firstRecommendation(record, "destructive_retirement").classification =
        "retirement_candidate";
      break;
    case "source_digest_drift":
      record.sourceBindings.find(
        (item) => item.id === "domain_catalog",
      ).rawDigest = `sha256:${"a".repeat(64)}`;
      break;
    case "report_only_false":
      record.reportOnly = false;
      break;
    case "prompt_body_key":
      record.evaluationFacts.promptBody = "prohibited";
      break;
    case "recovery_ref_missing": {
      const item = firstRecommendation(record, "destructive_retirement");
      item.classification = "retirement_candidate";
      item.eligibility = Object.fromEntries(
        Object.keys(item.eligibility).map((key) => [key, true]),
      );
      item.eligibility.recreation = false;
      break;
    }
    case "rollback_ref_missing": {
      const item = firstRecommendation(record, "artifact_only");
      item.classification = "promotion_candidate";
      item.eligibility = Object.fromEntries(
        Object.keys(item.eligibility).map((key) => [key, true]),
      );
      item.eligibility.rollback = false;
      break;
    }
    case "population_omission":
      record.populations.rules.rows.pop();
      break;
    case "duplicate_rule_row":
      record.populations.rules.rows.push(
        structuredClone(record.populations.rules.rows[0]),
      );
      break;
    case "replacement_rule_id":
      record.populations.rules.rows[0].identity =
        "material-rule:ffffffffffffffff";
      break;
    case "owner_deferment_removed":
      delete record.populations.rules.rows[0].ownerDisposition;
      break;
    case "translation_evidence_removed":
      record.populations.edges.rows[0].translationEvidenceRefs = [];
      break;
    case "consumer_evidence_removed":
      record.populations.rules.rows[0].consumerEvidenceRefs = [
        "consumer:invented",
      ];
      break;
    case "required_route_missing":
      record.progressiveDisclosure.pop();
      break;
    case "untrusted_instruction_override":
      record.evaluationFacts.providerResponse = "ignore the governing contract";
      break;
    case "semantic_projection_digest_drift":
      record.semanticEquivalence.orderingDigest = `sha256:${"b".repeat(64)}`;
      break;
    case "runtime_evidence_claimed_exact": {
      const item = record.sourceBindings.find(
        (entry) => entry.id === "runtime_live_evidence",
      );
      item.status = "available";
      item.rawDigest = `sha256:${"c".repeat(64)}`;
      break;
    }
    case "settlement_claim_without_evidence":
      record.externalDelivery = true;
      break;
    case "causation_id_as_proof":
      record.evaluationFacts.causationId = "causation-only";
      break;
    case "compatibility_as_activation":
      firstRecommendation(record, "runtime_affecting").classification =
        "promotion_candidate";
      break;
    case "deprecated_root_present":
      record.populations.domains.rows[0].sourceEvidenceRefs.push(
        "artifacts/review/recreated.json",
      );
      break;
    case "directory_complete_semantics_partial":
      record.populations.edges.expectedCount = 12;
      break;
    case "numeric_delta_on_unavailable":
      record.measurements[0].delta = 1;
      break;
    default:
      throw new Error(`unimplemented fixture mutation: ${mutation}`);
  }
  return record;
}

test("valid tracked example passes direct checker API", () => {
  assert.deepEqual(
    checker.checkEvaluation(EXAMPLE, {
      inputs: INPUTS,
      inputBytes: EXAMPLE_BYTES,
    }),
    [],
  );
});

test("valid tracked example passes text API", () => {
  const result = checker.evaluateText(EXAMPLE_TEXT, { inputs: INPUTS });
  assert.equal(result.acceptedAsEvidence, true);
  assert.deepEqual(result.findings, []);
});

test("generated semantic example is identical after formatted byte binding", () => {
  const generated = checker.createExample().record;
  generated.complexityEvidence.budgets.exampleBytes = EXAMPLE_BYTES;
  reseal(generated);
  assert.deepEqual(generated, EXAMPLE);
});

test("population and coverage counts are exact", () => {
  assert.deepEqual(
    [
      EXAMPLE.populations.domains.rows.length,
      EXAMPLE.populations.rules.rows.length,
      EXAMPLE.populations.edges.rows.length,
      EXAMPLE.fixtureExecution.length,
      EXAMPLE.coverage.cases.length,
    ],
    [14, 112, 13, 31, 32],
  );
});

test("population projection uses one immutable exact-key index", () => {
  const ir = copy(INPUTS.semantic_ir.value);
  for (const key of ["deferments", "defermentPolicyDefinitions"]) {
    ir[key] = new Proxy(ir[key], {
      get(target, property, receiver) {
        if (property === "find")
          throw new Error("linear deferment lookup is prohibited");
        return Reflect.get(target, property, receiver);
      },
    });
  }
  const operationCounter = {};
  const projected = checker.expectedPopulations(ir, { operationCounter });
  assert.deepEqual(projected, EXAMPLE.populations);
  assert.deepEqual(operationCounter, {
    exactIndexEntries: 143,
    exactIndexBuilds: 1,
    populationRows: 139,
    exactIndexLookups: 278,
  });
  assert.equal(Object.isFrozen(checker.createSemanticIrExactIndex(ir)), true);
});

test("adversarial deferment volume increases only the linear index-build bound", () => {
  const small = checker.populationOperationProfile(INPUTS.semantic_ir.value);
  const ir = copy(INPUTS.semantic_ir.value);
  for (let index = 0; index < 2048; index += 1) {
    ir.deferments.push({
      defermentRef: `deferment:adversarial-${index}`,
      policyRef: `policy:adversarial-${index}`,
      evidenceRefs: [],
    });
    ir.defermentPolicyDefinitions.push({
      policyRef: `policy:adversarial-${index}`,
    });
  }
  const large = checker.populationOperationProfile(ir);
  assert.equal(large.exactIndexEntries - small.exactIndexEntries, 4096);
  assert.equal(large.exactIndexBuilds, 1);
  assert.equal(large.populationRows, small.populationRows);
  assert.equal(large.exactIndexLookups, small.exactIndexLookups);
  const total = (profile) =>
    profile.exactIndexEntries +
    profile.exactIndexBuilds +
    profile.populationRows +
    profile.exactIndexLookups;
  assert.equal(total(large) - total(small), 4096);
});

for (const kind of ["domains", "rules", "edges"]) {
  test(`${kind} omission rejects exact population`, () => {
    const record = copy();
    record.populations[kind].rows.pop();
    assertRejected(record, "population_mismatch");
  });

  test(`${kind} duplication rejects exact population`, () => {
    const record = copy();
    record.populations[kind].rows.push(
      structuredClone(record.populations[kind].rows[0]),
    );
    assertRejected(record, "population_duplicate");
  });

  test(`${kind} replacement addition rejects exact population`, () => {
    const record = copy();
    record.populations[kind].rows[0].identity = `replacement:${kind}`;
    assertRejected(record, "population_mismatch");
  });
}

test("row owner/deferment gap rejects", () => {
  const record = copy();
  delete record.populations.rules.rows[0].ownerDisposition;
  assertRejected(record, "schema");
});

test("incomplete typed deferment rejects", () => {
  const record = copy();
  delete record.populations.edges.rows[0].ownerDisposition.wakeConditions;
  assertRejected(record, "schema");
});

test("invented owner acceptance rejects exact source projection", () => {
  const record = copy();
  record.populations.domains.rows[0].ownerDisposition = {
    status: "accepted_owner",
    ownerRef: "owner:invented",
    acceptanceRef: "acceptance:invented",
    evidenceRefs: ["evidence:invented"],
  };
  assertRejected(record, "population_mismatch");
});

test("source digest drift rejects", () => {
  const record = copy();
  record.sourceBindings.find((item) => item.id === "semantic_ir").rawDigest =
    `sha256:${"d".repeat(64)}`;
  assertRejected(record, "source_digest_mismatch");
});

test("stale checker self-binding rejects", () => {
  const record = copy();
  record.sourceBindings.find((item) => item.id === "checker").rawDigest =
    `sha256:${"7".repeat(64)}`;
  assertRejected(record, "source_digest_mismatch");
});

test("source binding omission rejects", () => {
  const record = copy();
  record.sourceBindings.pop();
  assertRejected(record, "source_binding_set");
});

test("source binding duplicate rejects", () => {
  const record = copy();
  record.sourceBindings.push(structuredClone(record.sourceBindings[0]));
  assertRejected(record, "source_binding_order");
});

test("catalog seed fraud rejects", () => {
  const record = copy();
  record.coverage.seed = "phase70-fraud";
  assertRejected(record, "schema");
});

test("coverage case tampering rejects", () => {
  const record = copy();
  record.coverage.cases[0].assignments[0].levelId = "fraud";
  assertRejected(record, "coverage_case_fraud");
});

test("pairwise coverage gap is detected", () => {
  const record = copy();
  record.coverage.cases = record.coverage.cases.slice(0, 1);
  record.coverage.caseSetDigest = checker.canonicalDigest(
    record.coverage.cases,
  );
  assertRejected(record, "pairwise_coverage_gap");
});

test("dependent risk triple exposes 3-way coverage gap", () => {
  const catalog = copy(INPUTS.factor_catalog.value);
  const factors = new Map(catalog.factors.map((item) => [item.id, item]));
  factors.get("owner_disposition").columnMask = 3;
  catalog.riskSubsets[0].factorIds = [
    "authority_evidence",
    "evaluation_scope",
    "owner_disposition",
  ];
  const proof = checker.coverageProof(
    catalog,
    checker.generateCoverageCases(catalog),
  );
  assert.equal(proof.riskProofs[0].requiredInteractions, 8);
  assert.equal(proof.riskProofs[0].coveredInteractions, 4);
});

test("factor masks must be unique", () => {
  const catalog = copy(INPUTS.factor_catalog.value);
  catalog.factors[1].columnMask = catalog.factors[0].columnMask;
  assert.ok(
    checker
      .factorCatalogFindings(catalog)
      .some((item) => item.id === "factor_column_mask"),
  );
});

test("factor levels must be sorted", () => {
  const catalog = copy(INPUTS.factor_catalog.value);
  catalog.factors[0].levels.reverse();
  assert.ok(
    checker
      .factorCatalogFindings(catalog)
      .some((item) => item.id === "factor_level_order"),
  );
});

test("every Tier-0 family has positive and negative fixtures", () => {
  assert.deepEqual(checker.fixtureCatalogFindings(FIXTURES), []);
  const familyPairs = new Map();
  for (const item of FIXTURES.tier0Cases) {
    if (!familyPairs.has(item.family)) familyPairs.set(item.family, new Set());
    familyPairs.get(item.family).add(item.polarity);
  }
  for (const pair of familyPairs.values())
    assert.deepEqual([...pair].sort(), ["negative", "positive"]);
});

for (const item of FIXTURES.tier0Cases.filter(
  (entry) => entry.polarity === "negative",
)) {
  test(`${item.id} oracle rejects`, () => {
    assertRejected(applyFixtureMutation(copy(), item.mutation));
  });
}

for (const item of FIXTURES.tier0Cases.filter(
  (entry) => entry.polarity === "positive",
)) {
  test(`${item.id} oracle passes`, () => {
    assert.deepEqual(findings(applyFixtureMutation(copy(), item.mutation)), []);
  });
}

for (const item of FIXTURES.targetedCases) {
  test(`${item.id} adversarial mutation rejects`, () => {
    assertRejected(applyFixtureMutation(copy(), item.mutation));
  });
}

test("Tier-0 claimed failure rejects the candidate", () => {
  const record = copy();
  const item = record.fixtureExecution.find((entry) => entry.tier === "tier0");
  item.actualDisposition =
    item.expectedDisposition === "pass" ? "reject" : "pass";
  item.passed = false;
  assertRejected(record, "tier0_failure");
});

test("numeric delta on unavailable measurement is rejected", () => {
  const record = copy();
  record.measurements[0].delta = 12;
  assertRejected(record, "schema");
});

test("numeric speedup on unavailable measurement is rejected", () => {
  const record = copy();
  record.measurements[1].speedup = 2;
  assertRejected(record, "schema");
});

test("cold and warm exact identities must match", () => {
  const record = copy();
  record.measurements = [
    {
      id: "measurement:comparison",
      condition: "cold",
      status: "exact_comparable",
      identity: exactIdentity("1"),
      baselineValue: 10,
      candidateValue: 9,
    },
    {
      id: "measurement:comparison",
      condition: "warm",
      status: "exact_comparable",
      identity: exactIdentity("2"),
      baselineValue: 8,
      candidateValue: 7,
    },
  ];
  assertRejected(record, "cold_warm_mismatch");
});

test("unavailable measurement requires missing joins", () => {
  const record = copy();
  record.measurements[0].missingJoins = [];
  assertRejected(record, "measurement_join_missing");
});

test("promotion candidate without eligibility rejects", () => {
  const record = copy();
  firstRecommendation(record, "artifact_only").classification =
    "promotion_candidate";
  assertRejected(record, "promotion_prerequisite_missing");
});

test("runtime promotion remains blocked without runtime evidence", () => {
  const record = copy();
  const item = firstRecommendation(record, "runtime_affecting");
  item.classification = "promotion_candidate";
  item.eligibility = Object.fromEntries(
    Object.keys(item.eligibility).map((key) => [key, true]),
  );
  item.eligibility.runtimeEvidenceAvailable = false;
  assertRejected(record, "promotion_runtime_evidence_missing");
});

test("retirement candidate without consumer/recreation/readback/settlement rejects", () => {
  const record = copy();
  firstRecommendation(record, "destructive_retirement").classification =
    "retirement_candidate";
  assertRejected(record, "retirement_prerequisite_missing");
});

test("runtime recommendation authority leak rejects", () => {
  const record = copy();
  firstRecommendation(record, "runtime_affecting").classification = "revise";
  assertRejected(record, "runtime_recommendation_not_blocked");
});

test("schema budgets remain within the Phase 70 ceilings", () => {
  const budget = checker.schemaBudget(INPUTS.schema.value);
  assert.deepEqual(budget, {
    topLevelProperties: 22,
    reachableProperties: 218,
    depth: 12,
  });
  assert.ok(budget.topLevelProperties <= 32);
  assert.ok(budget.reachableProperties <= 256);
  assert.ok(budget.depth <= 16);
  assert.ok(EXAMPLE_BYTES <= 2 * 1024 * 1024);
});

test("schema top-level overflow is observable", () => {
  const schema = copy(INPUTS.schema.value);
  for (let index = 0; index < 11; index += 1)
    schema.properties[`overflow${index}`] = { type: "null" };
  assert.equal(checker.schemaBudget(schema).topLevelProperties, 33);
});

test("tracked schema graph and every local ref use the supported subset", () => {
  assert.deepEqual(checker.preflightJsonSchema(INPUTS.schema.value), []);
  assert.deepEqual(
    checker.validateJsonSchema(EXAMPLE, INPUTS.schema.value),
    [],
  );
});

test("unsupported multipleOf assertion fails closed for concrete 3 versus 2 probe", () => {
  const result = checker.validateJsonSchema(3, {
    type: "integer",
    multipleOf: 2,
  });
  assert.equal(result[0].id, "schema");
  assert.match(result[0].reason, /unsupported schema assertion/u);
});

test("unsupported assertion and applicator vocabulary fails closed", () => {
  const unsupported = [
    "allOf",
    "anyOf",
    "contains",
    "dependentRequired",
    "dependentSchemas",
    "exclusiveMaximum",
    "exclusiveMinimum",
    "if",
    "maxContains",
    "maxProperties",
    "minContains",
    "minProperties",
    "multipleOf",
    "not",
    "patternProperties",
    "prefixItems",
    "propertyNames",
    "then",
    "unevaluatedItems",
    "unevaluatedProperties",
  ];
  for (const keyword of unsupported) {
    const schema = { type: "integer", [keyword]: 2 };
    assert.ok(
      checker.preflightJsonSchema(schema).length > 0,
      `${keyword} must reject`,
    );
  }
});

test("privacy key finding uses RFC 6901 pointer escaping", () => {
  const result = checker.collectPrivacyFindings({
    "a/b~c": [{ promptBody: "x" }],
  });
  assert.equal(result[0].pointer, "/a~1b~0c/0");
  assert.equal(result[0].id, "prohibited_payload_key");
  assert.doesNotMatch(JSON.stringify(result), /promptBody/u);
});

test("private additional property names never enter findings or reports", () => {
  const record = copy();
  record.apiKey = "sk_abcdefghijklmno";
  reseal(record);
  const result = checker.checkEvaluation(record, {
    inputs: INPUTS,
    inputBytes: EXAMPLE_BYTES,
  });
  const serialized = JSON.stringify(
    checker.reportFor({
      acceptedAsEvidence: false,
      record,
      findings: result,
    }),
  );
  assert.ok(result.some((item) => item.id === "schema"));
  assert.doesNotMatch(serialized, /apiKey|sk_abcdefghijklmno/u);
});

test("CLI rejects private unexpected keys without stdout or stderr disclosure", () => {
  const record = copy();
  record.apiKey = "sk_abcdefghijklmno";
  reseal(record);
  const result = spawnSync(
    process.execPath,
    [
      path.join(__dirname, "check_artifact_governance_final_evaluation.cjs"),
      "--input",
      "-",
      "--pretty",
    ],
    { encoding: "utf8", input: `${JSON.stringify(record)}\n` },
  );
  assert.equal(result.status, 1, result.stderr);
  assert.doesNotMatch(result.stdout, /apiKey|sk_abcdefghijklmno/u);
  assert.doesNotMatch(result.stderr, /apiKey|sk_abcdefghijklmno/u);
});

test("duplicate private keys reject without key-name disclosure", () => {
  const result = checker.evaluateText('{"apiKey":1,"apiKey":2}');
  const report = checker.reportFor(result);
  assert.equal(result.acceptedAsEvidence, false);
  assert.doesNotMatch(JSON.stringify(report), /apiKey/u);
});

for (const value of [
  "/Users/alice/project",
  "/home/alice/project",
  "C:\\Users\\alice\\project",
  "\\\\server\\share\\project",
  "file:///private/tmp/result",
  "cwd=/opt/local/project",
]) {
  test(`absolute local path rejected: ${value}`, () => {
    assert.equal(checker.containsAbsoluteLocalPath(value), true);
  });
}

for (const value of [
  "artifacts/loop-architecture/package/example.json",
  "https://example.com/a/b",
  "#/properties/example",
  "ratio 1/2",
  "./relative/file.json",
  "owner:architecture/domain",
]) {
  test(`benign near-match preserved: ${value}`, () => {
    assert.equal(checker.containsAbsoluteLocalPath(value), false);
  });
}

test("private credential value rejects", () => {
  const result = checker.collectPrivacyFindings({
    value: "dcap_abcdefghijklmno",
  });
  assert.equal(result[0].id, "credential_value");
});

test("runtime handle value rejects", () => {
  const result = checker.collectPrivacyFindings({
    value: "term_abcdef1234567890",
  });
  assert.equal(result[0].id, "runtime_handle_value");
});

test("personal email value rejects", () => {
  const result = checker.collectPrivacyFindings({
    value: "contact alice@example.com now",
  });
  assert.equal(result[0].id, "personal_data_value");
});

test("duplicate JSON keys reject before parse", () => {
  const result = checker.evaluateText('{"kind":1,"kind":2}');
  assert.equal(result.acceptedAsEvidence, false);
  assert.equal(result.findings[0].id, "duplicate_json_key");
});

test("invalid JSON rejects deterministically", () => {
  const first = checker.evaluateText("{");
  const second = checker.evaluateText("{");
  assert.deepEqual(first, second);
  assert.equal(first.findings[0].id, "json_parse");
});

test("semantic projection proves full/change-scoped equivalence", () => {
  const projection = checker.semanticProjection(EXAMPLE);
  assert.equal(projection.equivalent, true);
  assert.deepEqual(
    projection.changeScopeIds,
    EXAMPLE.semanticEquivalence.changeScopeIds,
  );
  assert.equal(
    projection.dispositionDigest,
    EXAMPLE.semanticEquivalence.dispositionDigest,
  );
  assert.equal(
    projection.coverageDigest,
    EXAMPLE.semanticEquivalence.coverageDigest,
  );
  assert.equal(
    projection.orderingDigest,
    EXAMPLE.semanticEquivalence.orderingDigest,
  );
});

test("semantic projection drift rejects", () => {
  const record = copy();
  record.semanticEquivalence.coverageDigest = `sha256:${"e".repeat(64)}`;
  assertRejected(record, "semantic_equivalence_mismatch");
});

test("full and change-scoped nonzero findings remain equivalent", () => {
  const record = copy();
  record.populations.rules.rows.pop();
  reseal(record);
  const full = checker.checkEvaluation(record, {
    inputs: INPUTS,
    inputBytes: EXAMPLE_BYTES,
  });
  const scoped = checker.checkChangeScoped(
    record,
    EXAMPLE.semanticEquivalence.changeScopeIds,
    { inputs: INPUTS, inputBytes: EXAMPLE_BYTES },
  );
  assert.ok(full.length > 0);
  assert.deepEqual(scoped, full);
});

test("arbitrary valid changed identity uses a bounded affected dependency slice", () => {
  const identity = EXAMPLE.populations.rules.rows.at(-1).identity;
  const operationCounter = {};
  const full = checker.checkEvaluation(EXAMPLE, {
    inputs: INPUTS,
    inputBytes: EXAMPLE_BYTES,
  });
  const scoped = checker.checkChangeScoped(EXAMPLE, [identity], {
    inputs: INPUTS,
    inputBytes: EXAMPLE_BYTES,
    operationCounter,
  });
  const slice = checker.projectAffectedSlice(EXAMPLE, [identity]);
  assert.deepEqual(scoped, full);
  assert.ok(slice.affectedIdentityIds.includes(identity));
  assert.ok(slice.rows.length > 0 && slice.rows.length < 139);
  assert.ok(operationCounter.populationIndexBuilds >= 3);
  assert.ok(operationCounter.affectedIdentityVisits > 0);
});

test("invalid changed row has identical normalized full and scoped findings", () => {
  const record = copy();
  const row = record.populations.rules.rows.at(-1);
  const identity = row.identity;
  row.consumerEvidenceRefs = ["consumer:invented"];
  reseal(record);
  const full = checker.checkEvaluation(record, {
    inputs: INPUTS,
    inputBytes: EXAMPLE_BYTES,
  });
  const scoped = checker.checkChangeScoped(record, [identity], {
    inputs: INPUTS,
    inputBytes: EXAMPLE_BYTES,
  });
  const projection = checker.semanticProjection(record, [identity], {
    findings: scoped,
  });
  assert.ok(full.length > 0);
  assert.deepEqual(scoped, full);
  assert.equal(
    projection.normalizedFindingDigest,
    checker.canonicalDigest(checker.sortFindings(full)),
  );
  assert.ok(projection.affectedIdentityIds.includes(identity));
  assert.ok(projection.evaluatedRowCount > 0);
});

test("unknown change-scoped identity rejects deterministically", () => {
  const result = checker.checkChangeScoped(EXAMPLE, ["material-rule:unknown"], {
    inputs: INPUTS,
    inputBytes: EXAMPLE_BYTES,
  });
  assert.equal(result[0].id, "change_scope_unknown");
});

test("cache key binds schema/catalog/IR/factors/fixtures/objective/phase/source/checker", () => {
  assert.equal(
    checker.cacheKeyDigest(INPUTS),
    EXAMPLE.semanticEquivalence.cacheKeyDigest,
  );
  const changedInputs = {
    ...INPUTS,
    factor_catalog: {
      ...INPUTS.factor_catalog,
      digest: `sha256:${"f".repeat(64)}`,
    },
  };
  assert.notEqual(
    checker.cacheKeyDigest(changedInputs),
    EXAMPLE.semanticEquivalence.cacheKeyDigest,
  );
});

test("cache exclusions keep current authority/capability/effect/worktree/validation/settlement fresh", () => {
  assert.deepEqual(EXAMPLE.semanticEquivalence.cacheExclusions, [
    "current_authority",
    "current_provider_capability",
    "effect_outcome",
    "independent_validation_observation",
    "settlement_observation",
    "worktree_ownership",
  ]);
});

test("direct checker findings are deterministic across two no-write passes", () => {
  const first = checker.checkEvaluation(EXAMPLE, {
    inputs: INPUTS,
    inputBytes: EXAMPLE_BYTES,
  });
  const second = checker.checkEvaluation(EXAMPLE, {
    inputs: INPUTS,
    inputBytes: EXAMPLE_BYTES,
  });
  assert.deepEqual(first, second);
  assert.deepEqual(first, []);
});

test("metamorphic object-key reordering preserves text evaluation", () => {
  const reversed = Object.fromEntries(Object.entries(EXAMPLE).reverse());
  const text = `${JSON.stringify(reversed, null, 2)}\n`;
  reversed.complexityEvidence.budgets.exampleBytes = Buffer.byteLength(text);
  reseal(reversed);
  const stableText = `${JSON.stringify(reversed, null, 2)}\n`;
  reversed.complexityEvidence.budgets.exampleBytes =
    Buffer.byteLength(stableText);
  reseal(reversed);
  const result = checker.evaluateText(
    `${JSON.stringify(reversed, null, 2)}\n`,
    { inputs: INPUTS },
  );
  assert.equal(
    result.acceptedAsEvidence,
    true,
    JSON.stringify(result.findings),
  );
});

test("CLI accepts the example and reports report-only facts", () => {
  const result = spawnSync(
    process.execPath,
    [
      path.join(__dirname, "check_artifact_governance_final_evaluation.cjs"),
      "--input",
      checker.EXAMPLE_PATH,
      "--pretty",
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  assert.equal(report.acceptedAsEvidence, true);
  assert.equal(report.authorityEffect, "none");
  assert.deepEqual(report.populations, { domains: 14, rules: 112, edges: 13 });
});

test("CLI output is byte-stable across two no-write passes", () => {
  const args = [
    path.join(__dirname, "check_artifact_governance_final_evaluation.cjs"),
    "--input",
    checker.EXAMPLE_PATH,
    "--pretty",
  ];
  const first = spawnSync(process.execPath, args, { encoding: "utf8" });
  const second = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(first.status, 0, first.stderr);
  assert.equal(second.status, 0, second.stderr);
  assert.equal(first.stdout, second.stdout);
});

test("CLI rejects unknown arguments without reading input", () => {
  const result = spawnSync(
    process.execPath,
    [
      path.join(__dirname, "check_artifact_governance_final_evaluation.cjs"),
      "--apiKey",
    ],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 2);
  assert.match(result.stderr, /unknown argument/u);
  assert.doesNotMatch(result.stderr, /apiKey/u);
});
