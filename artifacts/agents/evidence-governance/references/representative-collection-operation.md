# Representative Collection Operation

## Purpose

Prepare and validate the evidence boundary that precedes a collection-owner
decision. This procedure is reconstructable instruction input for the reusable
profiles; it is not a prompt body, live assignment, authorization, or managed
record.

## Ordered Procedure

```text
exact candidate, plan and pending run
  -> planned cohort and data-item inventory
  -> non-compensatory authorization and privacy gates
  -> minimum closed allowlist candidate
  -> managed-record custody metadata verification
  -> owner decision request or typed not-ready result
  -> fresh canonical-run validation
```

### 1. Freeze inputs

Resolve the exact candidate scope, plan ref and digest, run ref, cohort and data
item definitions, measurement contracts, current role bindings, and all
limitation and invalidation refs. A label or matching filename is insufficient.

### 2. Classify candidate data

For every requested item, retain its planned disposition, purpose, necessity,
source, steward, quality dimensions, access, retention,
correction/withdrawal/deletion, publication, and prohibited-payload refs. Reject
unplanned and `prohibited_collection` items. Do not convert reference-only or
temporary data into managed records.

### 3. Apply the readiness rubric

Evaluate these gates independently:

| Gate                     | Pass condition                                                  |
| ------------------------ | --------------------------------------------------------------- |
| exact binding            | candidate, plan bytes, run, cohort and item refs resolve        |
| owner and basis          | proposed owner and current authority basis are evidenced        |
| purpose and minimization | every item is necessary for a declared purpose                  |
| closed allowlist         | exact cohort and non-prohibited item refs are enumerated        |
| custody                  | opaque managed-system ref, custodian and policy refs exist      |
| validity                 | decision time, expiry and event invalidations are explicit      |
| rights                   | correction, withdrawal, deletion and recomputation routes exist |
| repository boundary      | raw payload and local locator publication remain false          |
| independence             | verifier relationship and conflicts are disclosed               |

Use `pass`, `limited`, `fail`, or `unknown` per gate. `fail` and `unknown` are
non-compensatory. Only after all hard gates pass may the report compare evidence
strength, minimization, auditability, reversibility, operating cost, and reuse.
Do not calculate an overall score.

### 4. Curate the decision candidate

Produce proposed values for the canonical run's collection-authorization
fields, but mark them as a candidate requiring the named owner's explicit
decision. Personal preference may narrow the scope, shorten validity, or demand
stronger evidence. It cannot create authority, relax a gate, or upgrade weak or
missing evidence.

### 5. Verify custody metadata

The verifier receives only metadata and opaque refs. Check system and custodian
identity, policy version/digest, access boundary, audit path, retention and
expiry, deletion/withdrawal handling, lineage/digest method, incident handling,
and repository/publication boundaries. Stop if payload access is requested or
if the verifier authored the custody claim it is asked to validate.
Record the result through `engineering-managed-record-custody-readiness/v1`.
The input finding digest identifies the pre-verification assertions; the output
finding binds its own exact plan/run/operation/policy inputs plus the distinct
assignment, relationship, conflict and verification evidence. Do not replace
an `unknown` or `limited` hard check with `pass` from policy text alone.

### 6. Return to the canonical owner

The outcome is one of:

- `ready_for_owner_decision`;
- `ready_with_limitations` when no hard gate is missing and the owner is
  explicitly allowed to retain the limitation;
- `not_ready` with exact missing or conflicting facts; or
- `invalid` for prohibited data, self-authority, payload leakage, stale binding,
  or another hard conflict.

Only a separate collection-owner receipt can change the canonical run from
`awaiting_collection_authorization`. After that decision, rerun the canonical
run checker. A curator or verifier completion event has no lifecycle effect.

## Evidence Retention

Tracked output contains refs, digests, gate results, limitations, and sanitized
findings only. Raw payload, concrete private storage locator, credentials,
prompts, transcripts, private reasoning, and replayable approval material stay
outside tracked artifacts. Mutable assignments and handles stay under
`.collab/memory/**`; settled sanitized output may enter a source-namespaced
`.collab/artifacts/**` bundle.

## Stop And Reassessment

Stop on candidate, plan, run, owner, basis, cohort, item, policy, custodian,
validity, rights, verifier relationship, or repository-boundary drift. Repeated
unchanged missing external facts do not create another equivalent task; retain
the wake condition for new owner or custody evidence.
