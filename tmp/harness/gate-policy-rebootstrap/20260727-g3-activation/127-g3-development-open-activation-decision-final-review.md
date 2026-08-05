# G3 Development-Open Activation Decision A Final Review

## Verdict

**RETURN — Decision A is correctly separated from positive authority and later
activation, but packet `126` is not yet an exact, internally satisfiable
decision contract.**

The selected Conversation transition is a legitimate Track-A candidate, the
campaign vocabulary is accepted by the current parser, and the packet correctly
keeps Decision B, source authorization, G3/G3.5, Track B/P1-P4, public-contract
changes, and Runtime capability activation outside this decision. Those
boundaries are preserved.

However, five bounded specification defects prevent `PASS-DECIDABLE`:

1. the required effective route change is incompatible with a simultaneous
   byte-identical public route trace requirement;
2. the current owner emits two non-hard approval-related rule rows, while the
   packet defines only one differing row and does not decide the other row's
   fate;
3. a Runtime blocking-guardrail result is required as a Conversation eligibility
   input even though it does not exist at that owner call boundary;
4. the exact explicit-enforced rollback command is syntactically invalid in the
   current environment; and
5. private actor coding and temporal/budget enforcement remain outcomes to prove,
   but their exact accepted values, reference time, and enforcement ownership are
   not completely specified.

These are decision-packet defects, not authorization to edit product or test
source. G3 remains `not_started`; current G2 strict parity and production
false/unavailable workspace authority remain unchanged.

## Review provenance

- Review date: `2026-08-05`
- Review mode: fresh independent read-only plan/decision/source/test review
- Reviewer task: `/root/g3_decision_a_final_review`
- Writer separation: this reviewer did not author packet `126`, readiness audit
  `125`, product source, or tests
- Workspace:
  `/Users/judangs/orca/workspaces/collab-mono/orca-harness-plugin`
- Repository files written by this reviewer: this report only
- Product, test, plan, packet `126`, configuration, authority, runtime, and
  public-surface edits: none
- Activation/server/external/provider/tool/MCP/grant/workspace-write actions:
  none

## Bound evidence and hashes

All hashes below were recomputed from the current worktree.

| Material                            | SHA-256                                                            |
| ----------------------------------- | ------------------------------------------------------------------ |
| Decision A packet `126`             | `3bceb80b6ade222749c357bc12ff4f237e157db6541d31ea7b205c45d345c0a5` |
| Active implementation plan          | `46f7ae2d508c79e52e2775a057a00123adfd3e4e3a03cbcc64eed6d3a727e279` |
| G2 replacement fan-in `124`         | `94d1661792a1ff5a7c88724072b9b85fec69c8a79634ae740326aa2d4d00b793` |
| G3 readiness audit `125`            | `cc7e6212a2b9549473a7ab2ff33cf6f1963e1eaa57a94d2eac8fda69bba4cda0` |
| Conversation finding `10`           | `c889cde74043b49532d5bc3b1f18362f639f92bb081c2ea918adaa60761bb160` |
| Public owner-contract packet `90`   | `35fa9e718c3470cb2de795842d63d6bf974989eace495910597ca75f33a91986` |
| Conversation posture owner          | `a0a789e0070fa797aa7a7f10232e8da3ffc833eb4c12bf0e9341b828209beb36` |
| Conversation route-contract owner   | `d656820d8b29ccee8b4741aaff4e2c9da4c15cdce6425abf0479ccf5e4fdc838` |
| Gateway configuration parser        | `f1da531a0418aac039f4b7b5bb0195910aeeb781eb506fed9685d5d64e8874ad` |
| Gateway posture mapper              | `bcff3a004dc17d00f91194bd52d378ed36718999e890e24c294c74f579871b7a` |
| Gateway Conversation wrapper        | `24f0f909acdd38c3be1128e3d4e7d2e39db443b08e608021464a55a6ac9da268` |
| Gateway Runtime wrapper             | `f08970fbd0dc2fd92c6826069f17a19e1a1eb1c2108b1a92b71974731ff352de` |
| Private recorder port               | `47993545a74ba5d429b8e4419cae6d7f7a60ce57e1bc8203f2bce16b65b57789` |
| Private recorder adapter            | `a54143e15ddcdf0ea06411dd161ab4e8ad47dd9c3a0c6679c4df2a7587998c8b` |
| Developer-ready smoke               | `041da273c81b4ca1ad429c745f0eea864c43321877b404a76cc6dde800e42a02` |
| Production workspace providers      | `3dafeb015893065df1b07c499c9bef49c1c792f104b5a60ab40c42b8e8531dbc` |
| Agent Runtime posture owner         | `2cae31bb08243b6263766004c65c59b122a9510210907815974619b17a5a5176` |
| Agent Runtime preparation lifecycle | `a6d9f2252295803014cbb6ff37d3ab41fa3eac2d5e7868273d7107ea4a6b4c19` |

Packet `126` therefore matches the required dispatch hash exactly. Its embedded
plan, `124`, `125`, Conversation owner, configuration, and mapper fingerprints
also match current material.

## Accepted decision boundaries

### Decision A and Decision B remain independent — PASS

Packet `126` selects only the route-semantic transition and a bounded evidence
campaign. It explicitly says that positive workspace authority requires a
separate Decision B defining issuer, verifier, subject, root/request/run
binding, approval relationship, issue/expiry/revocation, hostile-material
containment, final-edge consumption, and rollback.

It also requires independent PASS reviews and exact records for both decisions,
followed by a combined implementation-readiness review. It forbids combining A
and B in one packet, record, implementation task, or fan-in. This is consistent
with readiness audit `125` and the current production binding to
`UnavailableWorkspaceWriteAuthoritySourceService`.

### No source authorization before Decision B — PASS

Packet `126` is explicit that `yes` is a semantic/campaign selection only. The
future implementation DAG grants no current write authority, and no source
writer may start until both decisions and the combined readiness review pass.
No product or test source changed while packet `126` was materialized or during
this review.

### Track and capability containment — PASS

The packet does not imply or authorize:

- G3 PASS or a live activation run;
- G3.5, Track B, or P1-P4 selection/work;
- a nonempty Agent Runtime relaxation allowlist;
- provider, tool, MCP, shell, credential, network, external action, deployment,
  grant, or distributed A2A behavior;
- public type/export/schema additions; or
- path-existence, host-writability, campaign posture, or a test-runtime flag as
  positive authority.

The exact campaign arrays use only values accepted by the current Track-A
parser. Unknown keys/values, production open, missing campaign, malformed JSON,
mode/environment mismatch, expired configuration, root miss, request-scope
miss, and denied route-runtime capability already fail closed.

### Hard-safety intent — PASS, subject to the timing correction below

The packet keeps explicit denial, absent/invalid authority, missing path/context,
`allowed=false`, high risk, agent configuration, review/recovery/workflow
management, non-workspace approvals, A1-A4, Runtime tool/sandbox/guardrail,
empty provider/MCP allowlists, and default/production behavior strict. It also
forbids synthetic approval and Gateway inference of owner meaning.

The hard-floor list is complete enough as an invariant set. The defect is that
one later Runtime result is incorrectly placed inside the earlier Conversation
eligibility predicate, not that the Runtime floor itself should be relaxed.

## Returning findings

### HIGH — material route activation and byte-identical public trace are mutually incompatible

Packet `126:25-40,93-101` requires the matched request's effective route to
change from `require_approval/write_after_approval/approval_required` to
`allow/write_granted/enabled`, including topology, governance outcome, approval
policy, and control-plane visibility. The same packet says public
Socket/CLI/reply/status/trace serialized bytes remain unchanged
(`126:138-141,278-279`).

Current Gateway source publishes the routed contract and its derived workflow
expectation through the existing trace event:

- `PromptRunSubmissionWorkflow.send(...)` obtains the routed prompt before
  execution; and
- `publishRouteWorkflowExpectationTrace(...)` emits both
  `routeWorkflowExpectation` and the routed prompt's route-contract snapshot.

Because the routed prompt consumes the exact owner **effective** route contract,
the selected semantic transition necessarily changes existing field values in
that public trace for the matched request. Strict-baseline byte identity is
therefore impossible unless the Gateway publishes the evaluated contract
instead, hides the real effective behavior, or adds a new projection rule. The
first two misrepresent execution; the third is a new material decision that is
not stated here.

Exact correction required:

1. Replace strict-baseline byte identity for the activated matched request with
   exact schema/key/event-name compatibility.
2. Enumerate the only permitted existing-field value deltas caused by the
   selected owner transition: disposition/authority-derived route contract,
   topology, governance outcome, approval/tool policy, and existing
   control-plane visibility.
3. Retain byte identity for scope-miss, default, clean rollback, and explicit
   enforced rows.
4. Continue to forbid campaign, actor, gate evaluation, stable reason, private
   recorder, or authority-provenance fields in every public projection.
5. If existing effective values may not change publicly, define and separately
   review an owner-correct projection contract rather than claiming both
   activation and byte parity.

### HIGH — the exact differing-rule inventory is under-specified

Current Conversation owner source emits two approval-related non-hard rows for
the eligible strict candidate:

1. `ordinary-workspace-edit-approval`; and
2. `route-approval-required` from the generic outcome rule.

Both currently carry `require_approval -> require_approval`, `wouldBlock=false`,
and the candidate reason. Packet `126:103-110` defines the differing values for
an unspecified “exact rule evaluation,” while `126:122-123,326` requires the
**single** differing rule to be `ordinary-workspace-edit-approval` and stops if
any other rule differs.

After the top-level owner result becomes `allow` and its complete effective
contract becomes `ready`, leaving `route-approval-required` unchanged is
internally misleading. Changing that row to `allow` violates the single-rule
condition. Removing or renaming it changes the rule inventory but is not
decided by packet `126`.

Exact correction required:

- normatively state whether `route-approval-required` is retained, removed, or
  replaced for the eligible transition;
- if retained, define its exact evaluated/effective decisions, `hardSafety`,
  `wouldBlock`, and reason;
- define the complete expected rule-ID multiset for the eligible row and each
  hard-floor miss; and
- make the Gateway cardinality/consistency rule match that owner result without
  traversing or reconstructing the route contract.

This correction remains owner-owned and does not require a Gateway copy of
Conversation route semantics.

### HIGH — Runtime blocking-guardrail state is unavailable at Conversation decision time

Eligibility item `126:79` requires that no effective Runtime blocking guardrail
apply before the Conversation owner returns the relaxed route. The current
Conversation evaluation input contains intent, original route, evaluated route
contract/decision, path presence, and write access only. It has no Runtime
preparation or guardrail carrier.

Current Gateway sequencing confirms why:

1. opening readiness resolves workspace authority and calls Conversation
   routing;
2. structured routing may call the same Conversation owner again; and
3. Agent Runtime execution preparation and its effective blocking guardrail are
   produced later in route-execution preparation.

Satisfying item 11 literally would require a new cross-owner input/timing seam,
or Gateway retroactive recomputation of Conversation eligibility. Neither is
authorized, and the latter violates the owner boundary.

Exact correction required:

- keep the Conversation eligibility predicate limited to facts available at
  the Conversation owner boundary;
- state that later Agent Runtime effective blocking material independently
  vetoes execution without rewriting the already recorded Conversation
  evaluated/effective evidence; and
- require a test where the exact Conversation transition is produced but a
  later Runtime hard floor stops before driver/host invocation with zero host
  calls.

If the intended semantics instead require Runtime-first route eligibility, the
packet must return as a new public/timing contract decision with an exact
carrier and ordering model.

### MEDIUM — the explicit-enforced rollback command is not executable as written

Packet `126:311-315` places `env -u` after `NAME=value` assignments:

```sh
env COLLAB_GATE_ENFORCEMENT_MODE=enforced \
  COLLAB_GATE_ENVIRONMENT=test \
  -u COLLAB_GATE_DEVELOPMENT_CAMPAIGN \
  npm ...
```

The current `/usr/bin/env` stops option parsing after assignments. A read-only
probe reproduced `env: -u: No such file or directory` with exit status `127`.
The canonical order passes:

```sh
env -u COLLAB_GATE_DEVELOPMENT_CAMPAIGN \
  COLLAB_GATE_ENFORCEMENT_MODE=enforced \
  COLLAB_GATE_ENVIRONMENT=test \
  npm --prefix apps/components/generic-sub-domain/chat-gateway run developer-ready-smoke
```

Packet `126` calls these exact future command contracts, so the command must be
corrected before the packet can be accepted. The clean rollback command already
uses valid option ordering.

### MEDIUM — actor, temporal, and budget evidence need exact executable semantics

Readiness audit `125` required Decision A to decide a stable, non-sensitive
actor code. Packet `126:133-135` says only that it is “derived from” the campaign
owner. It does not define the literal code or deterministic mapping, leaving a
writer free to retain the raw owner value, hash it differently, or introduce a
new identity vocabulary while claiming conformance.

The campaign also says expiry is exactly 30 minutes after “activation,” while
the current campaign shape has no activation timestamp. The mapper supplies
Runtime `activatedAt` from configuration resolution time, whereas the future
smoke must construct the campaign before spawning the child process. Packet
`126:275-277` additionally requires “future” campaigns and worker/retry/cost/
expiry overruns to fail closed, but it does not define:

- what time is the authoritative activation reference;
- the allowed startup skew and exact expiry comparison;
- what “future campaign” means without a `startsAt` field;
- whether budget values must equal the evidence envelope or merely not exceed
  it; or
- which current owner enforces consumption rather than only parsing positive
  integers.

The current parser accepts the exact YAML vocabulary and values, but it accepts
any positive worker/retry/cost budget and any future expiry instant. Parsing is
not the required enforcement proof.

Exact correction required:

1. Bind private evidence to one literal actor code, for example
   `g3_track_a_project_owner`, accepted only for the exact reviewed owner value.
2. Define activation time as one existing timestamp, or add a separately
   reviewed field if an additional timestamp is essential.
3. Define the exact 30-minute comparison and allowable skew, and remove the
   undefined “future campaign” row unless an expressible not-before rule is
   selected.
4. State exact accepted budget values/inequalities and identify the enforcement
   boundary or prove that the credential-free one-request smoke has zero
   worker/retry and a deterministic bounded-cost mechanism.
5. Keep expiry rechecks before each Conversation and Agent Runtime owner handoff,
   with scope miss/expiry mapped to enforced and no differing decision.

## Decision matrix

| Review requirement                                    | Result | Evidence/conclusion                                                                                           |
| ----------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------- |
| Packet hash is exact                                  | PASS   | Required `3bceb8...c0a5` matches current bytes                                                                |
| Transition is a real non-hard Track-A candidate       | PASS   | Finding `10` and current owner candidate classification                                                       |
| Complete owner recomputation is selected              | PASS   | Conversation owns the effective authority, route contract, topology, governance, policy, and control surfaces |
| Complete rule-transition inventory                    | RETURN | Generic `route-approval-required` row is not normatively reconciled                                           |
| Gateway exact pass-through/no route traversal         | PASS   | Packet requires exact returned owner object and forbids reconstruction                                        |
| Cross-owner timing is implementable                   | RETURN | Runtime guardrail is unavailable at Conversation evaluation time                                              |
| Private actor evidence is exact                       | RETURN | Stable code derivation is unspecified                                                                         |
| Campaign vocabulary fits current parser               | PASS   | Exact keys/modules/capabilities/denials/path/scope/budget fields are accepted                                 |
| Scope and production misuse are bounded               | PASS   | Exact request/root, local/test only, malformed/unknown/production fail closed                                 |
| Expiry and budgets have exact enforcement semantics   | RETURN | Reference time, future row, inequalities, and consumption owner are incomplete                                |
| Activation/clean rollback command contract            | PASS   | Future-only activation and clean `env -u` rollback are correctly bounded                                      |
| Explicit-enforced command contract                    | RETURN | `env -u` option ordering exits `127`                                                                          |
| Decision A and Decision B are not combined            | PASS   | Independent packet/review/record plus combined readiness required                                             |
| No source authorization before Decision B             | PASS   | Explicit semantic-only result and future DAG disclaimer                                                       |
| No G3/G3.5/Track B/P1-P4 implication                  | PASS   | Explicit exclusions and consequences preserve `not_started`/`not_selected`                                    |
| No Runtime/provider/tool/MCP/grant capability implied | PASS   | Runtime allowlist remains empty and A1-A4 remain strict                                                       |
| Public compatibility claim is satisfiable             | RETURN | Matched effective trace values cannot remain byte-identical to strict                                         |
| Standing structural `yes` may bind after PASS         | PASS   | User instruction is sufficient only after exact PASS review and a hash-bound record                           |

## Findings by severity

### Critical

None.

### High

- Material route activation conflicts with strict-baseline public trace byte
  identity.
- The complete approval-rule transition inventory is not decided.
- Runtime blocking-guardrail state is placed at an unavailable earlier owner
  boundary.

### Medium

- The exact explicit-enforced rollback command exits before the smoke.
- Actor coding and temporal/budget enforcement semantics are incomplete.

### Low

None.

## Focused validation

| Command/check                                      | Fresh result                                                                                       |
| -------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Conversation owner focus                           | PASS, `2 files / 40 tests`                                                                         |
| Gateway configuration/mapper/Conversation boundary | PASS, `3 files / 32 tests`                                                                         |
| Conversation package typecheck                     | PASS                                                                                               |
| Chat Gateway package typecheck                     | PASS                                                                                               |
| Harness plan packet strict check                   | PASS, `0` issues / `0` warnings                                                                    |
| Loop architecture check                            | PASS, `0` issues / `0` warnings                                                                    |
| Loop link check                                    | PASS, `0` issues / `0` warnings                                                                    |
| Harness engineering fitness                        | Initial sandbox pycache denial; PASS with `PYTHONPYCACHEPREFIX=/tmp/codex-g3-review-pycache`       |
| Explicit-enforced `env` syntax probe               | FAIL as written, exit `127`; canonical option-before-assignment form PASS                          |
| Packet/source hash continuity                      | PASS for every fingerprint listed above                                                            |
| Activation/loopback smoke                          | Not run; packet does not authorize activation and known `listen EPERM 127.0.0.1` remains non-green |

The passing current-source tests prove G2 strict parity and parser behavior;
they do not cure the contradictory or missing future Decision A semantics.

## Exact bounded packet correction

Revise packet `126` only, preserving its current hash in this RETURN history.
The replacement packet must:

1. define public schema/key compatibility and the exact permitted existing-field
   value delta for the matched activation, while retaining byte identity for
   enforced/scope-miss/rollback rows;
2. define the complete eligible rule multiset and every row's exact
   evaluated/effective/hard-safety/`wouldBlock`/reason values;
3. move Runtime guardrail enforcement to the later Runtime veto boundary, or
   return with a separately reviewed timing/carrier decision;
4. define the literal private actor code and exact time/budget enforcement
   semantics;
5. correct the explicit-enforced command option order; and
6. retain every current Decision A/B separation, hard floor, STOP condition,
   no-source-before-B rule, and no-G3/G3.5/Track-B/P1-P4/capability implication.

After that bounded correction, obtain a new independent final review. Do not
create a Decision A `yes` record from this RETURN review.

## Standing structural yes

The user's standing structural instruction **would be sufficient** to bind an
exactly reviewed, structurally consistent Decision A without another repetitive
chat confirmation. It is not sufficient now because the prerequisite
independent result is RETURN rather than PASS.

No decision record may bind the standing instruction to current packet `126`.
The standing instruction also cannot be reused for Decision B, G3 activation,
G3.5, Track B/P1-P4, a public change, or any excluded capability.

## Final disposition

**RETURN packet `126` for the bounded corrections above.**

Preserve G2 as `passed`, G3 as `not_started`, formal G0B as `conditional`, Track
B/P1-P4 as `not_selected`, production workspace authority as
false/unavailable, the Agent Runtime relaxation allowlist as empty, and all
public/provider/tool/MCP/grant/external/A2A surfaces unchanged.

The next allowed move is a corrected Decision A packet and a fresh independent
review. Decision B materialization may proceed separately only under its own
readiness/decision workflow; it must not be combined with this correction.

## Report integrity

The final byte-level SHA-256 cannot be embedded in this file without changing
the digest. It is computed after formatting and diff checks and supplied in the
reviewer handoff.
