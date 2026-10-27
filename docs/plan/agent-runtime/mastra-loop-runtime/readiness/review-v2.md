# Mastra Loop Runtime Readiness Review V2

## Review Identity

- Plan ref: `docs/plan/agent-runtime/mastra-loop-runtime/00-roadmap.md`
- Phase ref:
  `docs/plan/agent-runtime/mastra-loop-runtime/phases/10-mastra-compatibility-and-loop-integration.md`
- Contract version: `plan-execution-readiness/v2`
- Reviewer: independent readiness Agent
- Review mode: report-only
- Review path: full
- Decision: `ready_with_warnings`

## Bound Revisions And Validation

- Canonical source revision:
  `e275132e141090c987e49428dc4086b2f943f068`
- Roadmap digest:
  `sha256:1b262dc4d6e3158b773551fc8ecb4e87498714907a61f9ecf95d461ff9db4181`
- Phase digest:
  `sha256:236b561d618a141ab6f7e7d73b307e71d4d3d97b0b235782567f33b9bde5f61b`
- Prettier: pass.
- Readiness analyzer: zero advisory findings for both roadmap and phase.
- Compatible toolchain: Node `22.22.0`, npm `10.9.4`.
- Isolated framework smoke: exact `@mastra/core@1.79.0` and `zod@4.4.3`
  install, Workflow/RequestContext success, and invalid-context rejection pass.
- Codex CLI observation: `0.164.0`.

## Accepted Active Slice

Implement one behavior-preserving `/chat` vertical slice across Conversation,
Agent Runtime, and Chat Gateway. Mastra executes one metadata-only delegated
model step. The existing application-owned `while`, Codex CLI driver,
deterministic validator, and final-only publication remain authoritative.

The scope chain is `framework -> team -> identity-free personal template ->
private runtime individual assignment`. The implementation uses fixed
assignments, one root source writer, and read-only reviewers; no dynamic Agent
Swarm is selected.

## Warnings, Owners, And Containment

1. The default shell is Node 24/npm 11. The root integration Agent must prefix
   every phase npm/node command with the Node 22 toolchain and stop on drift.
2. Selected paths are already heavily dirty. The review-observed pre-V2 tree
   fingerprint is
   `sha256:2056fc99ec218124fe7472f314f07bcfc606912f7c3868a088a580f37d888e0c`.
   After this review is materialized, the root Agent must compute a new
   activation fingerprint and must neither revert nor attribute pre-existing
   changes to this slice.
3. The current-worktree preflight bound at
   `sha256:c557f38d8a7e2f897c81b9e76d20ac768a12c0f23c34a09ad6791485525338e4`
   returned `deny_overlap` because the same continuing objective already owns
   dirty selected paths; it must not be relabeled as a pass or retried without
   changed facts. Because `source-root` is the sole source writer and every
   peer is read-only, the parallel-writer atomic-claim requirement is not
   active. Before the next source write, bind a local continuation checkpoint,
   `source-root` acknowledgement, request revision, selected-tree fingerprint,
   dirty-path ownership, and the peer read-only policy. Stop and reassess if a
   second writer, ambiguous path ownership, shared-resource concurrency, or a
   cross-worktree effect appears.
4. Execution-plan admission and phase-domain-expertise decisions must bind the
   exact roadmap, phase, and this V2 digest and return a conflict-free ready
   disposition before topology activation.
5. Real direct and Markdown `/chat` Codex canaries remain completion gates. Run
   one bounded attempt of each after package/integration checks and stop on an
   unknown or unchanged failure outcome.

## Verified Boundaries

- Framework, team, personal-template, and individual-assignment semantics match
  the committed scope hierarchy.
- Implementation architecture and product-runtime generator/validator pattern
  are distinct.
- Mastra owns no routing, retry, authority, validation, acceptance, storage,
  memory, tool effect, or settlement decision.
- Prompt, reply, transcript, identity, credential, private reasoning, and live
  handles remain outside Mastra state and tracked evidence.
- The explicit `native` engine is a configured rollback path, never a silent
  fallback.
- The validation ladder, failed-only retry policy, evidence ledger, stop
  conditions, and one-correction budget are proportional to the slice.

## Next Action

Bind the post-V2 activation fingerprint and local continuation assignment, then
run committed-order execution admission. Keep the package-lock update and
external canaries serialized. Source implementation may begin only while the
single-writer boundary remains true. This review grants no authority,
acceptance, Git effect, or settlement by itself.
