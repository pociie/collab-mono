# G3 Positive Workspace Authority Decision B Boundary Final Review

## Verdict

**RETURN — the selected test-only bootstrap/provider-override direction is a
bounded and necessary private ingress, and production/default strict-unavailable
parity plus Decision A separation are preserved, but packet `133` is not yet an
exact implementation boundary.**

Do not ask for the Decision B user settlement, create a Decision B record,
materialize combined readiness, dispatch a writer, or activate G3 from the
reviewed packet. Correct the three boundary defects below and obtain a new
independent review over the replacement packet hash.

## Reviewed material

| Material                         | Observed result        | SHA-256                                                            |
| -------------------------------- | ---------------------- | ------------------------------------------------------------------ |
| Decision B packet `133`          | reviewed exact bytes   | `07261a1e9257f3d923ec933ac143c814b3a42c755d0d47b4bfbd2fea9aeb4953` |
| Decision B readiness audit `130` | PASS-STOP              | `622178b496c272ec10f3f0d916553834fb4aad20d21e5d40699f27970415e2ad` |
| Active implementation plan       | G2 passed; G3 separate | `46f7ae2d508c79e52e2775a057a00123adfd3e4e3a03cbcc64eed6d3a727e279` |
| Decision A packet `126`          | selected               | `0ef80c4e79b4d6c5f4c31294acada0d46af2daad5762afb393011a2d6fcaebfc` |
| Decision A review `131`          | PASS                   | `9e5988afff74081ca7d0d0c6c9c6f5f1075eb7afd396b51874bb2aa262a2f287` |
| Decision A record `132`          | yes, semantics only    | `8bf0dfc05ca1bae98872c63f51b6d0c9f09e2229ea116c7063fd1092912c40f7` |

The requested packet hash and every packet-bound predecessor hash above were
recomputed from current bytes and matched. This review made no source, test,
plan, packet, or decision-record change.

## Findings requiring correction

### 1. The packet does not enumerate the exact writer file set — RETURN

Audit `130` requires the Decision B packet to enumerate every allowed file and
decide the exact paths in the authority, composition, carrier, approval,
cancellation, final-edge, and proof families before a writer starts
(`130`, lines 257-270).

Packet `133` instead lists only implementation families and explicitly defers
the exact file list and non-overlap decision to combined readiness (`133`, lines
275-301). That is weaker than the selected audit contract and leaves the future
writer boundary indeterminate. In particular, current source shows that the
private carrier stops at more than one application handoff: the positive
evidence is created in opening, is consumed by routing material and structured
routing, is omitted from `PromptRouteCollaborationSnapshot`, and is also absent
from `PromptRunRouteExecutionReadinessContext.handoffReadiness()`.

The corrected packet must contain an exhaustive allowlist of existing files to
modify, new files to create, and test/evidence files to add. It must assign one
owner per file and state that combined readiness may only confirm that list,
not expand it. Any newly discovered file must trigger STOP and a replacement
Decision B packet.

### 2. Canonical-root projection and private-authority non-leakage conflict — RETURN

Packet `133` defines the positive routing projection as
`workspacePath: canonicalRoot` (`133`, lines 164-173), then says the private
session's canonical root is never publicly projected (`133`, lines 181-190).
It later requires that private authority never enter prompt, model, route
contract, trace, or public material (`133`, lines 330-331 and 374-375).

Those statements do not currently describe one testable boundary. Current
source copies `workspaceWriteAccess.workspacePath` into routing knowledge and
the routing context, then passes that routing context and the evidence object
into structured-route preparation. Opening also passes the path and write
boolean into Conversation routing. Audit `130` intentionally permits an
existing **boolean/path projection** while prohibiting private provenance from
public/model material (`130`, lines 180-187 and 239-255).

The corrected packet must therefore distinguish these two categories exactly:

- the canonical path and boolean that already belong to the admitted routing
  projection, including every current consumer that may observe them; and
- authority-only material—issuer/session identity, decision and settlement
  refs, nonce/bootstrap data, revisions, lifecycle state, principal binding,
  target/content digest, and private carrier identity—which may not cross into
  a model, prompt, route/public DTO, trace, status, reply, or recorder.

If the canonical path itself is intended to be secret/private for this
campaign, the proposed projection is invalid and the packet must select a
different carrier design. If it is the existing nonsecret routing path, remove
the claim that canonical root never projects and bind the non-leak proof to the
authority-only set above.

### 3. Final-edge denial cannot guarantee zero earlier provider/external calls — RETURN

Packet `133` requires real-run binding and approval settlement before the final
edge, but then states that **any** final-edge failure produces zero driver,
provider, tool, MCP, grant, network, or external calls (`133`, lines 231-249).
That guarantee is temporally impossible for this flow. Current route
collaboration prepares model execution and calls structured routing before the
future carrier can reach the write edge. A final root, revision, settlement,
target, or consume mismatch can therefore occur only after earlier permitted
model/provider collaboration has already happened.

The corrected packet must scope the final-edge denial guarantee to facts it can
truthfully enforce: zero `mkdir`, zero `writeFile`, zero local-applier call, no
authority consumption on pre-consume denial, and zero new downstream host/tool/
provider call caused after that denial. It must separately retain the Decision
A Runtime-veto row's stronger zero-host-call guarantee; that earlier veto row
must not be generalized to late Decision B failures.

## Boundary results that pass

### Explicit private bootstrap versus implicit flag authority — PASS

The selected file-plus-nonce bootstrap is explicit, process-private, bounded to
the final Decision B record and one test mutation, consumed before listener
readiness, and absent when both private environment values are omitted. The
packet rejects one-variable, malformed, replayed, production, flag-only,
campaign-only, path-only, and host-writable cases. It constructs the positive
provider only after bootstrap validation. This is the minimal launched-process
ingress contemplated by audit `130`; it is not merely a `NODE_ENV`, test-runtime,
campaign, or path inference.

The correction must preserve the bootstrap as a capability passed by the
explicit evidence runner. The two environment values are transport for that
capability, never independently sufficient authority. No public Socket, CLI,
HTTP, model, package, or production issuance ingress may be added.

### Production/default strict-unavailable parity — PASS

Current `WORKSPACE_PROVIDERS` has one `WORKSPACE_WRITE_AUTHORITY_SOURCE`
binding, `UnavailableWorkspaceWriteAuthoritySourceService`. Current
`WorkspaceWriteAccessReadiness.resolve()` calls `prepare()` but discards every
source result and always returns a deeply frozen false/unavailable projection.
Packet `133` keeps that provider list byte-identical and permits only a separate
post-bootstrap test-runtime override. Omission, production, flag-only, and
rollback rows remain strict-unavailable.

### Architecture direction and public ingress containment — PASS, subject to corrections

The proposed ownership families follow the module direction: domain owns
authority vocabulary and invariants; application owns ports, carrier
orchestration, run/settlement coordination, and the final-edge use case;
outbound adapters own the in-memory registry plus filesystem/clock integration;
composition alone constructs the test override. No package export, root
workspace/dependency, transport DTO, Agent Runtime source, provider/tool/MCP
contract, or Conversation meaning change is selected.

This result becomes actionable only after finding 1 supplies exact paths and
finding 2 supplies an unambiguous projection boundary. Adapter code must not
become the hidden owner of domain lifecycle transitions; it may store and
inspect owner-private state behind application ports.

### Decision A separation and scope necessity — PASS

The packet treats Decision A as route semantics only and Decision B as positive
workspace-authority provenance plus final-edge consumption only. The standing
structural `yes` is explicitly excluded, an independent explicit user decision
is required, and neither decision authorizes source work without combined
readiness.

Decision B is necessary for the selected one-file positive write proof because
current source has no positive issuer, no run-binding caller, no approval
settlement verifier, no carrier after route collaboration, and no authority
consumer before `LocalWorkspaceEditApplierService`. The scope does not add a
general workspace authorization product feature or production-positive path.

## Required replacement review

A replacement packet is reviewable only when it:

1. preserves all currently bound hashes as history and receives a new SHA-256;
2. adds the exhaustive, owner-assigned source/test file allowlist;
3. resolves the boolean/path projection versus private-authority terminology
   and names all observable boundaries;
4. narrows late final-edge denial guarantees to zero mutation/downstream work
   while keeping the separate earlier Runtime-veto invariant exact;
5. preserves explicit-bootstrap-only selection, byte-identical production
   composition, one-use lifecycle, restart invalidation, A1-A4, and empty
   Runtime relaxation; and
6. repeats independent boundary and security/non-leak review over the exact
   replacement hash.

Until then the only valid state is **PASS-STOP / G3 `not_started`**.
