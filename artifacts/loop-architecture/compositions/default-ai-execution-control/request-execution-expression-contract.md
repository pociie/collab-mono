# Request Execution Expression Contract

## Purpose

`request-execution-expression/v1` is the report-only, request-scoped join
between one exact `prompt-work-request/v2` and one exact
`loop-architecture-component-composition/v2`.

It proves that every request semantic unit and every closed Composition surface
has an explicit disposition before a consumer claims that the request was
fully represented. It does not centralize the meaning owned by Components,
Loops, Workflows, Gates, Agents, Agent Swarms, or runtime contracts. The
projection contains refs, digests, membership, and dispositions only.

`complete_expression` means that the representation is closed. It does not
mean that a Workflow, Agent, Swarm, tool, provider, effect, validation,
acceptance, delivery, or settlement occurred.

## Inputs

The checker consumes three exact values:

1. one `prompt-work-request/v2`;
2. one `loop-architecture-component-composition/v2`; and
3. one `request-execution-expression/v1` projection.

The projection binds the exact bytes of the first two inputs with SHA-256. Its
request ref is the opaque request revision rather than the CLI carrier path;
the Composition ref remains repository-relative. A changed request or
Composition is a new projection revision; consumers must not reuse a projection
whose digest no longer matches.

The prompt body remains runtime-only. The request supplies stable refs and
structured engineering context, while the projection accounts for those
semantic units by JSON-pointer path. It never stores or reconstructs prompt
text.

## Closed Partitions

The checker derives every inventory from its native source rather than trusting
an inventory declared by the projection.

### Request semantic units

The request partition covers:

- objective, problem, and expected outcomes;
- beneficiaries and quality scenarios;
- project/module boundaries, tradeoffs, non-goals, risks, and compatibility;
- environment snapshot, runtime posture, capability, permission, sandbox, and
  data constraints;
- acceptance criteria, validation obligations, required evidence, acceptance
  and decision owners, rollback, and optional accepted outcome;
- functional concerns, accepted Artifact kinds, and required capabilities;
- Artifact-reuse policy;
- Agent responsibilities, signals, and constraints;
- routing facts, optional output disposition, and privacy policy.

Each occurrence is identified by its exact JSON-pointer path. Repeating the
same semantic ref in two paths still creates two separately accounted
occurrences. This prevents set de-duplication from hiding a lost requirement.

### Composition surfaces

The Composition partition covers:

- every stage and its exact Component binding;
- every domain-concern group and its exact stage membership;
- every exposed output and producing Component;
- every reusable Artifact family;
- every declared capability-fallback kind; and
- every native execution boundary in the closed vocabulary.

The projection does not repeat port or policy bodies. Its request and
Composition digests bind those native definitions by reference.

## Dispositions

### Request semantic units

- `mapped`: one or more valid consumer bindings represent the unit;
- `hold`: the unit is preserved but a named gap prevents a complete
  expression; or
- `superseded`: a successor request invalidated this projection.

A request semantic unit cannot be `not_required`. If it entered the accepted
request contract, it must remain represented, held, or superseded.

### Stages and exposed outputs

The selected six-mode and topology requirement determine the active stage set.
An active stage is `activated` or `hold`; an inactive stage is exactly
`not_required`. An output from an active stage is `expected` or `hold`; an
output from an inactive stage is exactly `not_required`.

Absence is never equivalent to `not_required`.

### Domain concerns

Every Composition domain concern is `represented`, `hold`, or `superseded` and
repeats its exact stage membership. This is a grouping projection only; the
native Components retain stage meaning.

### Artifact families and capability fallbacks

Every declared family and fallback is `considered`, `not_required`, `hold`, or
`superseded`. `considered` means that the request-scoped resolver evaluated the
surface; it does not prove selection, capability, or activation.

### Native execution boundaries

The projection accounts exactly once for:

- `ownership`;
- `plan_phase`;
- `capability`;
- `instruction_admission`;
- `target`;
- `effect`;
- `privacy`;
- `validation`;
- `acceptance`;
- `recovery`; and
- `settlement`.

Each is `required`, `not_required`, `hold`, or `superseded` and names its native
owner and contract. `required` means that the runtime must resolve that native
decision separately; it is not a positive decision or authority grant.

## Aggregate Rules

`overall.disposition=complete_expression` is valid only when:

- every request semantic unit is `mapped`;
- every active stage is `activated` and every inactive stage is
  `not_required`;
- every output from an active stage is `expected` and every other output is
  `not_required`;
- every domain concern is represented;
- every Artifact family and fallback is explicitly considered or
  `not_required`;
- every native boundary is `required` or `not_required`; and
- no missing or conflicting fact remains.

Any non-superseded `hold` or unresolved fact forces `overall.disposition=hold`.
A superseded row forces `overall.disposition=superseded`. An aggregate claim
cannot compensate for an omitted or invalid member.

## Consumer Binding

A mapped request unit names at least one existing projection consumer using a
closed prefix:

- `stage:<stage-id>`;
- `concern:<domain-concern-id>`;
- `output:<exposed-output-id>`; or
- `boundary:<native-boundary-id>`.

The checker rejects unknown consumer ids. These bindings indicate where the
unit is represented; they do not transfer its native ownership. The checker
also validates a Composition-owned role-to-consumer compatibility table so a
consumer cannot make every requirement appear covered by pointing all rows to
`stage:routing`. A stage binding is valid only when that stage is active for
the selected mode and topology; otherwise the unit must bind a compatible
domain concern or native boundary.

## Change And Lifecycle Use

Create or refresh the projection:

1. after binding the exact request and Composition revisions;
2. after six-mode and topology resolution;
3. before runtime preparation consumes the Composition;
4. after a material request, source, capability, privacy, effect, or lifecycle
   change; and
5. before a consumer claims complete request representation.

The projection is immutable for its bound digests. A correction creates a
successor projection and marks the predecessor superseded; it does not rewrite
the earlier projection or fabricate operation evidence.

## Privacy And Authority Boundary

Tracked projections must not contain prompt bodies, transcripts, private
reasoning, credentials, personal data, mutable provider handles, or replayable
authority. The schema, checker, example, and results remain `report_only`, set
`authorityEffect: none`, and are not accepted as execution evidence.

Runtime adoption requires a separate adapter, current capability and authority
evidence, native operation receipts, validation, acceptance, delivery, and
settlement. This contract neither implements nor installs that adapter.

## Validation

```sh
node artifacts/loop-architecture/compositions/default-ai-execution-control/scripts/check_request_execution_expression.cjs \
  --request artifacts/loop-architecture/compositions/default-ai-execution-control/examples/prompt-work-request.v2.minimal.example.json \
  --composition artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json \
  --projection artifacts/loop-architecture/compositions/default-ai-execution-control/examples/request-execution-expression.v1.example.json

node --test \
  artifacts/loop-architecture/compositions/default-ai-execution-control/scripts/test_request_execution_expression.cjs
```

Passing validation proves schema and partition consistency only.
