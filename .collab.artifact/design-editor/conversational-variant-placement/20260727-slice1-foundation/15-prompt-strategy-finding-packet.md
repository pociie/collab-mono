# Prompt Strategy Finding Packet

## role

`prompt-strategy-agent`

Review-only owner for the Slice 1 ideation model, deterministic direction/count
policy, provider prompt boundary, provider proposal safety compiler, image
concept reference contract, legacy `ai-design-variants/v1` compatibility, and
focused contract tests.

## scope

Reviewed the smallest additive foundation needed for:

- a tool-owned ideation brief and deterministic direction/count plan;
- a reference-only image concept model that cannot be confused with an
  executable preview;
- a versioned provider prompt profile;
- selected-target, selected-control, and typed-value enforcement before a
  provider proposal becomes an `AiDesignVariant`;
- continued read compatibility for
  `design-editor/ai-design-variants/v1`; and
- focused tests that prove these boundaries.

This lane did not edit source or the selected plan. It does not own provider
credentials, image-provider enablement, gallery UI, chat transport selection,
preview transaction semantics, or source apply.

## execution_provenance

- `execution_mode`: `orca_orchestration`
- `executor`: `term_ce4d637c-ba6a-4317-84ab-c00124b67b4e`
- `task_or_agent_ref`: `task_21ddff2bdbc5` /
  `ctx_955affffeedf`
- `started_at`: `2026-07-27T12:03:35+09:00`
- `completed_at`: `2026-07-27T12:11:37+09:00`
- `files_written`:
  - `.collab.artifact/design-editor/conversational-variant-placement/20260727-slice1-foundation/15-prompt-strategy-finding-packet.md`
- `provenance_check`: `orca orchestration dispatch-show --task
task_21ddff2bdbc5 --json` confirmed the live task, dispatch, terminal, and
  zero prior failures.

## evidence_inspected

- `AGENTS.md`
- `config/project-structure/module-boundary-map.mjs`
- `docs/architecture/module-operating-model.md`
- `docs/operations/agent-workflow.md`
- `docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md`
  - especially sections 6, 7.2, 9.2-9.4, 10, 11, 12 Phase 0/1, 13-18
- `.collab.artifact/design-editor/conversational-variant-placement/20260727-slice1-foundation/00-run-context.md`
- `.collab.artifact/design-editor/conversational-variant-placement/20260727-slice1-foundation/01-shared-evidence.md`
- `apps/agent/collab-agent-mcp/src/design-editor/app-adapter.ts`
  - editable model at lines 27-56
  - legacy variant contract at lines 662-707
  - unguarded JSON artifact read/write at lines 800-805
- `apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts`
  - local fallback variants at lines 206-273
  - provider prompt at lines 364-392
  - provider invocation at lines 394-453
  - permissive JSON/operation parsing at lines 455-520
  - fallback-provider success conversion at lines 523-591
  - queue target validation at lines 1119-1143
  - unguarded read-modify-write generation at lines 1417-1453
- `apps/agent/collab-agent-mcp/src/tools/design-editor-tools.ts`
  - current additive opportunity in the enqueue/generate Zod schemas at lines
    22-42
  - public tool wiring at lines 403-496
- `apps/tools/design-editor/src/mcp/toolTypes.ts`
  - duplicated legacy variant read contract at lines 81-126
- `apps/tools/design-editor/src/mcp/designEditorApi.ts`
  - enqueue/generate calls at lines 99-143
- `apps/tools/design-editor/src/mcp/mcpBridgeClient.ts`
- `apps/tools/design-editor/src/DesignEditorApp.tsx`
  - selected controls and selector sent to MCP at lines 384-420
  - provider operations applied directly at lines 423-438
- `apps/tools/agent-runtime-observer/src/contracts/editableDesignModel.ts`
  - promoted node selectors and coarse editable controls
- `apps/tools/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.ts`
  - existing trusted preset expansions and source-safe numeric values
- `apps/tools/design-editor/src/settings-model/modulePriorityPropertyRegistry.ts`
  - existing UI-side ranges and enum evidence
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/ai-design-variants.json`
  - existing `v1` readers need compatibility;
  - historical unparseable gateway replies were stored as
    `source: "provider"` variants using local fallback operations.

## accepted_findings

### 1. Provider output is currently an executable vocabulary

`providerVariantsFromJson` accepts any provider-authored selector, any name
beginning with `--`, and any non-empty CSS value. It then emits an
`AiDesignVariant` that the browser maps directly to preview operations.
Starting a name with `--` is not a control allowlist, and a non-empty string is
not a value validator.

The provider proposal must become data for a trusted compiler. It must not
remain the executable operation contract.

### 2. Partial filtering is unsafe

The current parser silently removes malformed operations and succeeds when one
operation remains. That can change the meaning of a proposed variant and leave
only half of an intended atomic control change.

The smallest safe rule is candidate-atomic validation: one unknown,
out-of-scope, duplicate, or invalid control blocks the complete candidate. No
partial candidate is exposed as generated.

### 3. The fallback path misstates provider success

`fallbackProviderVariants` converts an unparseable gateway reply into trusted
local CSS operations but labels the result `source: "provider"`. Existing
artifacts show this state repeatedly.

Malformed, unavailable, approval-waiting, timeout, and failed provider results
must be explicit generation states. Local examples may remain as
`test-fixture` or `local-design-rules`, but must never be substituted for a
successful provider result.

### 4. Selector pinning must occur before prompting and again after parsing

The provider does not need to author `targetSelector`. The promoted selector
must be resolved from the selected node plus the exact selected overlay, then
checked against that node's declared selector, editable-property targets, or
declared subparts.

For Slice 1:

- exactly one `targetNodeId` is supported per generation request;
- at most one selected overlay selector is supported;
- the overlay selector must exactly match a selector declared by that node;
- the compiled variant always receives this resolved selector;
- a provider-supplied selector is accepted only when absent or exactly equal;
  a mismatch blocks the candidate; and
- no provider selector is copied into the executable result.

`assertQueueTargets` currently validates node and property IDs but does not
validate `targetOverlaySelectors`; that gap must be repaired in the same safety
slice.

### 5. The first allowlist should be typed controls, not raw CSS

The smallest usable first registry is the four coarse controls already exposed
for `module-priority-table`. Other nodes must return
`blocked: unsupported-target-control-registry` until they have equivalent
trusted entries; they must not receive the module-table fallback.

| Control ID                       | Provider value                          | Trusted compiler output                                                                                              |
| -------------------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `module-table-density`           | enum `compact \| target \| comfortable` | fixed row-height, header-size, and body-size operation group already evidenced in `sourcePatchPlan.ts`               |
| `module-table-min-width`         | finite number, `720..1120`              | `--module-table-min-width: <n>px`                                                                                    |
| `module-table-cell-padding`      | finite number, `0..18`                  | `--module-table-cell-padding-x: <n>px`                                                                               |
| `module-table-selected-row-tone` | enum `option-e \| strong \| quiet`      | fixed background, hover-background, and border-color token-reference group already evidenced in `sourcePatchPlan.ts` |

Values outside their range are rejected, not clamped. Numeric inputs accept
only a finite decimal scalar, not CSS text. Provider values containing
`var(`, `url(`, `calc(`, semicolons, braces, comments, or scientific notation
are rejected. Trusted compiler expansions may contain the approved
token-reference `var(...)` values because those strings come from the registry,
not the provider.

The provider proposal shape should be:

```ts
type ProviderControlProposal = {
  controlId: string;
  value: string | number;
};
```

It should not include a CSS variable name. Each control may occur at most once
per candidate, and it must be present in the request's
`targetPropertyIds`.

### 6. The smallest tool-owned ideation model is one normalized aggregate

Slice 1 does not need the complete future analysis/critic pipeline to define a
stable boundary. The minimum model is:

```ts
type DesignDiversityAxis =
  | 'visual-metaphor-chart-grammar'
  | 'information-hierarchy-density'
  | 'layout-composition'
  | 'color-mood-material'
  | 'interaction-motion'
  | 'accessibility-legibility'
  | 'target-data-compatibility'
  | 'implementation-feasibility';

type DesignIdeationBrief = {
  schemaVersion: 'design-editor/ideation-brief/v1';
  request: string;
  targetSnapshot?: {
    nodeId: string;
    selector: string;
    targetKind?: string;
    label?: string;
  };
  preserve: string[];
  change: string[];
  avoid: string[];
  usageContext?: string;
  requestedCount?: number;
  requestedDirections?: string[];
  referenceArtifactIds?: string[];
};

type DesignDirectionPlan = {
  id: string;
  family: 'conservative' | 'core' | 'divergent' | 'experimental';
  axes: DesignDiversityAxis[];
  hypothesis: string;
  promptIntent: string;
  feasibility: 'executable' | 'convertible' | 'reference-only';
};

type DesignConceptCountPlan = {
  targetCount: number;
  batchSize: number;
  minimum: 4;
  maximum: 12;
  maxRegenerationRounds: 1;
  reason:
    | 'user-requested'
    | 'low-complexity'
    | 'default-balanced'
    | 'high-complexity'
    | 'broad-exploration';
};
```

The tool owns normalization, direction selection, and count planning. The MCP
adapter owns only provider-facing DTO validation and prompt compilation.

### 7. Count planning can be deterministic and adaptive without provider code

Use this first policy:

- a valid explicit user count wins, then is bounded to `4..12`;
- otherwise `low` complexity targets `4`, `medium` targets the default `6`,
  and `high` targets `8`;
- broad exploration adds `2`, still bounded to `12`;
- focused/balanced exploration adds `0`;
- `batchSize` equals `targetCount` in Slice 1; and
- `maxRegenerationRounds` is `1`, though production image regeneration remains
  disabled in this slice.

The policy must be a pure function. It must not read process environment,
provider quota, current Editor theme, time, randomness, or network state.
Provider capability may lower the effective maximum in a later adapter step,
but must never raise the tool-owned bound.

### 8. Direction planning must select relevant axes rather than fill a fixed list

The first deterministic planner may use normalized brief signals:

- chart/graph requests select `visual-metaphor-chart-grammar`;
- compact/dense/scan requests select `information-hierarchy-density`;
- layout/grid/width/composition requests select `layout-composition`;
- color/tone/surface/mood requests select `color-mood-material`;
- contrast/readability/accessibility requests select
  `accessibility-legibility`;
- motion/interaction requests select `interaction-motion`;
- feasibility and target-data compatibility are constraints, not mandatory
  diversity axes unless the brief calls for them; and
- when no specific axis is present, use
  `information-hierarchy-density` as the single conservative fallback.

Direction IDs and ordering must be stable for identical normalized input. A
direction cannot differ from another direction only by color wording.

### 9. Image concepts need a reference-only discriminant

The minimum image model is:

```ts
type DesignImageConcept = {
  kind: 'image-concept';
  id: string;
  directionId: string;
  title: string;
  rationale: string;
  altDescription: string;
  artifactRef: string;
  mimeType: 'image/png' | 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
  aspectRatio: string;
  contentHash: string;
  origin:
    | { kind: 'test-fixture'; fixtureId: string }
    | {
        kind: 'provider';
        providerId: string;
        modelId: string;
        promptProfileVersion: string;
        seed?: string;
      };
  executable: false;
  sourceApplyAllowed: false;
};
```

Provider `unavailable`, `failed`, `cancelled`, `partial`, and `blocked` belong
to the concept-set generation state, not to a fabricated
`DesignImageConcept`. A concept has a stable artifact reference, dimensions,
content type, and hash; a temporary remote URL is not an artifact reference.

Slice 1 may render only `origin.kind: "test-fixture"` concepts and must label
them as fixtures. No image concept contains preview operations, source
candidate data, or Editor theme preferences.

### 10. The concept set should be additive and reference legacy variants

Use a new artifact rather than changing the v1 schema in place:

```ts
type DesignConceptSetArtifact = {
  schemaVersion: 'design-editor/design-concept-sets/v1';
  appId: string;
  runId: string;
  revision: number;
  generatedAt: string;
  sets: DesignConceptSet[];
  notes: string[];
};

type DesignConceptSet = {
  id: string;
  requestId: string;
  idempotencyKey: string;
  targetSnapshot: DesignIdeationBrief['targetSnapshot'];
  brief: DesignIdeationBrief | null;
  directions: DesignDirectionPlan[];
  countPlan: DesignConceptCountPlan | null;
  generationState:
    | 'planned'
    | 'generating'
    | 'partial'
    | 'completed'
    | 'unavailable'
    | 'blocked'
    | 'failed'
    | 'cancelled';
  executableVariantIds: string[];
  imageConcepts: DesignImageConcept[];
  createdAt: string;
};
```

The set references executable v1 variant IDs rather than copying their mutable
preview/selection status. This keeps the existing v1 artifact authoritative
for existing executable variants during Slice 1.

### 11. Legacy v1 remains readable but not implicitly trusted

Compatibility rules:

- do not rename or change
  `design-editor/ai-design-variants/v1`;
- keep the existing `aiDesign` response property and existing MCP tool names;
- add `conceptSets` as an optional sibling in MCP/browser result DTOs;
- when the new artifact is absent, group v1 variants by `requestId` into an
  in-memory compatibility projection with `brief: null`,
  `countPlan: null`, `imageConcepts: []`, and
  `origin: "legacy-v1"` metadata;
- do not infer a direction plan or provider success that v1 never recorded;
- old variants remain displayable;
- before previewing an old variant, revalidate its target, control mapping, and
  value against the new safety registry; and
- a legacy variant that cannot be revalidated is readable but
  `executionEligibility: "blocked"`.

Newly compiled v1 variants should add optional validation metadata without
making it required for old readers:

```ts
validation?: {
  profileVersion: "design-editor/provider-control-safety/v1";
  targetNodeId: string;
  targetSelector: string;
  controlIds: string[];
};
```

### 12. Revision and idempotency are part of the minimum safe writer

The new artifact writer must accept `expectedRevision` and
`idempotencyKey`.

- a stale `expectedRevision` rejects the complete write;
- replaying the same idempotency key with the same normalized plan returns the
  existing set;
- replaying the same key with a different normalized plan is a conflict; and
- a generation failure records state without appending executable variants.

The current generic `readDesignEditorArtifact` plus
`writeDesignEditorArtifact` sequence does not supply these guarantees.

### 13. The provider prompt must be versioned and minimize leaked context

The Slice 1 profile should be
`design-editor/variant-control-proposal/v1`. Compile the normalized brief,
resolved target snapshot, allowed control IDs/value schemas, direction, and
count plan as an `INPUT_AS_DATA` JSON block. Put fixed role, output schema, and
guards outside that block.

Remove `Workspace root` from the provider prompt; the provider does not need a
filesystem location to propose preview control values. Do not include Editor
theme preferences unless the normalized brief explicitly requests them. Do
not ask for a selector, CSS variable, source file, markup, code, credential, or
workspace contents.

The output safety compiler remains authoritative even when the user text asks
the model to ignore these instructions.

## rejected_findings

- Rejected replacing or widening
  `design-editor/ai-design-variants/v1` in place. Existing readers and stored
  evidence require an additive artifact and projection.
- Rejected keeping provider-authored CSS variable names with only a prefix
  check. A syntactically valid custom property can still be out of scope.
- Rejected a generic CSS sanitizer as the primary control boundary. Typed
  control IDs plus trusted compiler expansions are smaller and stronger.
- Rejected silently pinning a mismatched provider selector while still calling
  the candidate successful. A mismatch should be visible as blocked evidence.
- Rejected operation-by-operation filtering. Candidate validation must be
  atomic.
- Rejected using `fallbackProviderVariants` on provider failures. Fixtures and
  local rules need explicit origins and must not imply provider success.
- Rejected importing the browser-side
  `settings-model/*PropertyRegistry` into the Node MCP package. The first MCP
  registry should be an app-adapter anti-corruption map for the four promoted
  controls; broader registry sharing needs a separately owned public contract.
- Rejected executable image concepts, raw remote image URLs, image-to-DOM
  insertion, and any source candidate emitted from an image concept.
- Rejected a fixed count of three and rejected defaulting to twelve. The
  accepted deterministic policy preserves default six and bounds `4..12`.
- Rejected injecting current Design Editor display theme preferences into
  image or variant art direction without an explicit brief constraint.
- Rejected enabling a production image provider in Slice 1. This packet only
  freezes its future port-facing contract and explicit unavailable states.

## unresolved_decisions

1. Runtime artifact root ownership is inconsistent in current evidence.
   `app-adapter.ts` reads/writes `resources/artifacts/design-editor`, while the
   current generated run evidence and repository rule use
   `.collab.artifact/...`. The coordinator must select one runtime artifact
   root before adding `design-concept-sets.json`; this worker does not recommend
   a dual-write.
2. The exact fixture asset and gallery label are owned by the
   variant-experience/visual lane. This lane requires only
   `origin.kind: "test-fixture"` and a stable local artifact reference.
3. Supporting more than `module-priority-table` in Slice 1 requires additional
   app-adapter control registry entries with equally explicit parsers. If the
   UI acceptance requires every current node, that is additional bounded work,
   not permission to retain permissive raw CSS.
4. The coordinator owns whether optional `ideationBrief`, `directions`,
   `countPlan`, `expectedRevision`, and `idempotencyKey` are added to the
   existing generate tool or introduced through a new planning tool. The
   smallest compatibility choice is optional fields on the existing enqueue
   and generate inputs.

## implementation_recommendations

Implement in this order.

### A. Tool-owned pure models and planners

Create:

- `apps/tools/design-editor/src/ideation/designIdeationModel.ts`
  - define the exact accepted brief, axis, direction, count, image-concept, and
    concept-set read models above;
  - keep `executable: false` and `sourceApplyAllowed: false` literal fields on
    image concepts.
- `apps/tools/design-editor/src/ideation/designDirectionPlanner.ts`
  - normalize arrays, select request-relevant axes, produce stable direction
    IDs/order, and exclude Editor theme unless explicitly requested.
- `apps/tools/design-editor/src/ideation/designConceptCountPolicy.ts`
  - implement the accepted pure `4..12`, default `6`, one-regeneration-round
    policy.
- `apps/tools/design-editor/src/ideation/designConceptCompatibility.ts`
  - group v1 variants by request without rewriting them;
  - mark projected sets `legacy-v1`;
  - leave brief/direction/count unknown rather than inventing them.

Do not place provider SDKs, environment reads, filesystem access, React, or MCP
transport DTOs in these files.

### B. MCP adapter proposal compiler and prompt profile

Create:

- `apps/agent/collab-agent-mcp/src/design-editor/design-variant-control-registry.ts`
  - define the four accepted pilot controls, their exact value parsers, and
    trusted operation expansion;
  - export `resolvePromotedTarget`,
    `compileProviderControlProposals`, and a structured blocked reason;
  - reject unknown selected overlays, unknown/unrequested/duplicate controls,
    invalid values, and whole-candidate partial failure.
- `apps/agent/collab-agent-mcp/src/design-editor/design-ideation-prompt-profile.ts`
  - export the literal profile version and a pure prompt compiler;
  - output only `controlId` plus typed value proposals;
  - serialize user text only inside `INPUT_AS_DATA`;
  - omit selector authorship, raw CSS, workspace root, source edits, and
    implicit Editor theme.
- `apps/agent/collab-agent-mcp/src/design-editor/design-concept-set-store.ts`
  - own the additive artifact reader/writer, expected-revision rejection, and
    idempotency conflict behavior after the coordinator resolves artifact root.

Update:

- `apps/agent/collab-agent-mcp/src/design-editor/app-adapter.ts`
  - add additive optional ideation/count/validation DTOs;
  - do not change required fields of `AiDesignVariant` or the v1 schema
    literal.
- `apps/agent/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts`
  - replace `designVariantPrompt`, `providerOperation`,
    `providerVariantsFromJson`, and `fallbackProviderVariants` wiring with the
    profile plus control compiler;
  - validate selected overlays during enqueue;
  - write explicit generation failure state;
  - continue emitting compiled executable variants into the legacy v1
    artifact and reference their IDs from the concept set.

Coordinator-owned public integration updates:

- `apps/agent/collab-agent-mcp/src/tools/design-editor-tools.ts`
  - add optional normalized brief/plan, `expectedRevision`, and
    `idempotencyKey` fields without changing existing required inputs;
  - preserve existing tool names and `aiDesign` payload;
  - add optional `conceptSets` output.
- `apps/tools/design-editor/src/mcp/toolTypes.ts`
  - keep the legacy DTO intact and add optional concept-set/validation fields.
- `apps/tools/design-editor/src/mcp/designEditorApi.ts`
  - pass the optional plan/concurrency fields while preserving old call sites.

### C. Exact focused tests

Create
`apps/tools/design-editor/src/ideation/designDirectionPlanner.test.ts`:

- identical normalized briefs produce identical direction IDs and order;
- a compact table request selects hierarchy/density and does not inject chart,
  motion, or color axes;
- a chart request selects chart grammar;
- explicit accessibility language selects accessibility/legibility;
- color-only wording cannot create multiple directions that differ only by
  color phrasing;
- Editor theme names are absent unless present in the user brief.

Create
`apps/tools/design-editor/src/ideation/designConceptCountPolicy.test.ts`:

- default medium/balanced input returns `6`;
- low returns `4`, high returns `8`, and high+broad returns `10`;
- explicit values below/above the range resolve to `4`/`12`;
- explicit in-range count wins;
- provider maximum may lower but never raise the tool bound;
- the result is stable and `maxRegenerationRounds` is `1`.

Create
`apps/tools/design-editor/src/ideation/designConceptCompatibility.test.ts`:

- a v1 artifact remains unchanged after projection;
- variants are grouped by request ID and retain existing IDs/status;
- projected sets have no fabricated brief, direction, count, or image concept;
- a fixture image concept is non-executable and source-apply false;
- provider unavailable state contains no fabricated image concept;
- an image concept cannot type-check as an executable variant.

Create
`apps/agent/collab-agent-mcp/src/design-editor/design-variant-control-registry.test.ts`:

- exact selected target plus `module-table-density: compact` compiles to the
  fixed trusted operation group;
- min-width `720` and `1120` pass; `719`, `1121`, `Infinity`, scientific
  notation, `calc(...)`, `url(...)`, `var(...)`, and semicolon payloads fail;
- unknown, unrequested, and duplicate controls block the whole candidate;
- one invalid operation prevents all valid sibling operations from emitting;
- `.other-app *`, `body`, and undeclared selected overlay selectors are
  rejected;
- a provider selector mismatch is blocked and never appears in a variant;
- all emitted selectors equal the resolved promoted selector;
- non-module targets return `unsupported-target-control-registry`;
- no blocked result contains preview operations.

Create
`apps/agent/collab-agent-mcp/src/design-editor/design-ideation-prompt-profile.test.ts`:

- the prompt contains the literal profile version and strict control-value
  schema;
- request text is serialized as input data;
- a prompt-injection string cannot alter the compiled output schema or allowed
  control list;
- workspace root, credentials, raw source, and Editor theme are absent by
  default;
- requested Editor theme is included only as an explicit brief constraint.

Create
`apps/agent/collab-agent-mcp/src/design-editor/design-concept-set-store.test.ts`:

- expected revision succeeds once and stale revision is rejected;
- same key plus same normalized plan returns the existing set;
- same key plus different plan is a conflict;
- failed/blocked generation records no v1 executable variant;
- old v1-only storage loads through compatibility projection;
- a legacy v1 variant is displayable but cannot preview until safety
  revalidation passes.

Because `apps/agent/collab-agent-mcp` currently has no test script or test
dependency, add the smallest package-scoped runner as part of the implementation
decision. Preferred repository-consistent choice: add Vitest as a dev
dependency and `"test": "vitest run --exclude 'dist/**'"` to that package. Do
not claim the MCP safety repair is tested when only `tsc` runs.

## validation_refs

Required focused validation after implementation:

```sh
npm --prefix apps/tools/design-editor run test -- src/ideation/designDirectionPlanner.test.ts src/ideation/designConceptCountPolicy.test.ts src/ideation/designConceptCompatibility.test.ts
npm --prefix apps/tools/design-editor run typecheck
npm --prefix apps/agent/collab-agent-mcp run test -- src/design-editor/design-variant-control-registry.test.ts src/design-editor/design-ideation-prompt-profile.test.ts src/design-editor/design-concept-set-store.test.ts
npm --prefix apps/agent/collab-agent-mcp run build
```

Required adversarial assertions:

- no provider-authored selector reaches an executable variant;
- no provider-authored CSS variable name reaches an executable variant;
- no unrequested control reaches an executable variant;
- no invalid sibling is filtered into partial success;
- no provider failure creates a provider-success variant or image concept;
- no legacy v1 item previews without current safety validation;
- no image concept exposes preview operations or source apply;
- no implicit Editor theme appears in a compiled provider prompt.

After coordinator integration crosses the MCP/browser boundary, also run:

```sh
npm --prefix apps/tools/design-editor run test
npm --prefix apps/tools/design-editor run build
node apps/tools/design-editor/scripts/run-design-editor-task.mjs smoke:shell
npm run typecheck
npm run fitness
```

No validation command was run by this review-only lane because it changed no
source; packet shape and repository paths were checked directly.

## residual_risk

- A four-control pilot intentionally blocks provider generation for other
  current nodes until equivalent typed registries exist. Expanding by raw CSS
  would remove the safety proof.
- The current gateway still receives one combined textual prompt, so prompt
  injection cannot be considered solved by formatting alone. The trusted
  output compiler is the enforcement boundary.
- The current artifact write helper is not atomic and does not provide a lock
  or compare-and-swap primitive. Revision checks reduce stale writes but do not
  alone prevent two processes from passing the same check concurrently; the
  store implementation needs serialized or atomic file replacement.
- Historical v1 artifacts may contain provider-labeled fallback operations or
  values that predate the registry. Read compatibility must not imply execution
  eligibility.
- Artifact-root drift must be resolved before persistence tests are meaningful.
- Production image provider capability, quota, cancellation, partial results,
  deduplication, and critique remain Slice 2 work.
