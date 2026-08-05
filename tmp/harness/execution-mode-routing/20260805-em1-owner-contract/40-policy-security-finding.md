# EM1 Policy And Security Finding

## Verdict

`PASS-BOUNDED` for D0 owner-contract synthesis. The proposed purpose/mode/workstream/
posture/workspace separation is compatible with current hard floors if the first source
slice remains shadow-only and workspace-independent. This verdict does not pass D1-D5,
activate `development_open`, or authorize positive workspace authority.

## Provenance

- `execution_mode`: `local_coordinator_only`
- `executor`: `/root`
- `task_or_agent_ref`: `em1-policy-security-review`
- `reviewed_revision`: `241771a`
- `started_at`: `2026-08-05T21:34:00+09:00`
- `completed_at`: `2026-08-05T21:39:00+09:00`
- `evidence_inspected`:
  - EM0 packets `00`, `01`, and `90`;
  - runtime enforcement posture policy;
  - Conversation governance posture policy;
  - Gateway posture mapper and private recorder;
  - workspace write readiness and unavailable source composition;
  - Decision A record `132`, Decision B packet `133`, and reviews `134`/`135`.
- `files_written`: this finding only
- `provenance_check`: product source and tests unchanged by this reviewer

## Accepted Ownership Contract

| Concern                                       | Accepted owner                             | Security condition                                        |
| --------------------------------------------- | ------------------------------------------ | --------------------------------------------------------- |
| request/purpose/control meaning               | Conversation                               | no runtime/provider/tool/authority selection              |
| mode/profile/transition/budgets               | Agent Runtime                              | profile is never an authority grant                       |
| workstream capability vocabulary              | Agent Runtime                              | legacy aliases normalize only; no route or gate authority |
| trusted selection and anti-corruption mapping | Chat Gateway                               | prompt text cannot elevate capability                     |
| gate posture                                  | existing owner policies, mapped by Gateway | orthogonal to mode/workstream                             |
| workspace capability state                    | authority owner and Gateway boundary       | path/presence never implies read/write authority          |
| final provider/tool/filesystem enforcement    | Agent Runtime/owning final edge            | hard floors and cancellation remain effective             |
| public workflow observation                   | Runtime read model then Gateway projection | D5, value-safe, versioned, no private evidence            |

## Keep / Move / Compatibility / Remove

### Keep

- explicit user denial as a hard floor;
- production `development_open` denial;
- strict omitted/malformed posture behavior;
- bounded campaign expiry and rollback evidence;
- cancellation, route-session closure, sandbox, provider/tool/network, and final-edge checks;
- production/default unavailable workspace source and fail-closed resolver;
- private bounded gate observation.

### Move Or Introduce With Owner

- introduce `HarnessExecutionMode` and effective profile in Agent Runtime;
- introduce capability-conditional workspace resolution in Gateway;
- move runtime topology/model/worker/budget selection out of Conversation;
- introduce explicit `not_requested`, unavailable, untrusted, read-authorized, and
  write-authorized workspace states without mapping a path to authority;
- introduce D5 public observation only after separate privacy/compatibility review.

### Compatibility-Only

- broad Conversation route output while Gateway consumers migrate;
- current Socket/CLI/run event shapes until D4/D5 decisions;
- current workspace-root-bound posture mapping while D2 remains unapproved;
- legacy design/develop/front/back labels only at a bounded normalization boundary.

### Remove

- mode or authority inference from route kind, prompt text, target type, path presence, or
  legacy work-area label;
- any static `workspace_edit_plan -> front/back` expansion as capability proof;
- any UI/design signal that independently selects workers or topology;
- public projection of prompts, raw reasoning, paths not already in approved public fields,
  credentials, decision refs, campaign internals, authority material, or private gate
  evidence.

## Hard-Floor Assessment

Current Runtime `development_open` remains an empty-relaxation posture and requires a
nonempty approved workspace-root set. Current Conversation development posture preserves
evaluated/effective parity. Current workspace resolution calls the configured source but
always returns frozen unavailable evidence. Therefore the first purpose/profile contracts
can be added without weakening an active capability, provided they are inactive/shadow.

The following invariants are mandatory in every mode:

1. explicit user denial cannot be upgraded;
2. production development-open is rejected;
3. positive workspace mutation requires a separately verified authority and D3;
4. model/provider/tool/MCP/network/shell capability remains owner-evaluated;
5. cancellation, expiry, session closure, and final-edge checks cannot be skipped;
6. `allow_degraded` cannot be reported as complete;
7. report-only pattern or gate evidence cannot be animated or enforced as runtime truth;
8. public mode/pattern observation requires D5 and cannot leak private evidence.

## Decision B And G3 Boundary

The current Decision B packet hash is newer than the packet hash reviewed by RETURN reports
`134` and `135`. No fresh exact-byte security or boundary PASS exists. The standing
structural `yes` explicitly does not apply to Decision B. Consequently:

- Decision B remains undecided;
- positive workspace authority is unavailable;
- D3 is blocked;
- G3 remains `not_started`;
- EM2/EM3 may define inactive contracts, but no source slice may activate write authority
  or development-open relaxation.

## Rejected Alternatives

- Reuse `development_open` as the execution mode switch: rejected because posture and
  topology would become coupled.
- Treat missing workspace as implicit model-only authority: rejected; it is capability
  `not_requested`, not authority.
- Add a fake workspace root for request/session scope: rejected.
- Reuse Decision A or a prompt phrase as positive authority settlement: rejected.
- Expose private gate/authority details so React can reconstruct state: rejected.

## Stop / Veto Conditions

- Conversation and Agent Runtime import each other.
- Mode/profile changes effective provider, tool, sandbox, or writer behavior before D1.
- D2 no-workspace posture work starts without a request/session scope contract.
- D3 positive-authority work starts without fresh Decision B reviews and explicit decision.
- D4/D5 public fields or events are added without their contract gates.
- A retained legacy alias selects topology, gate result, or authority.
- React must infer concurrency, loop relation, or active state from time/order.

## Findings

- `accepted`: owner separation and inactive/shadow-first sequence.
- `accepted`: D2, D3, D4, and D5 remain independent decisions.
- `accepted`: model-only and artifact-only capability may use `not_requested` workspace
  state after owner contracts exist.
- `rejected`: any activation or authority widening in EM1-EM4.
- `unresolved`: exact D2 request/session campaign material; intentionally deferred to D2.
- `unresolved`: exact D5 public DTO; intentionally deferred to D5.
- `residual_risk`: broad legacy route contract has many consumers, so compatibility removal
  must be staged and search-verified.

## Fan-In Recommendation

Accept this policy/security lane for D0 if the three module-owner reviews also PASS and the
fan-in freezes the first implementation slice as inactive Conversation purpose projection
plus inactive Agent Runtime mode/profile contracts. Return if any owner requires public
payload changes or positive workspace authority for that first slice.
