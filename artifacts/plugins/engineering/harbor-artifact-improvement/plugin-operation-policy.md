# Harbor Artifact Improvement Plugin Operation Policy

## Purpose

This policy governs this Plugin package from authorship through retirement. It
does not define a Plugin-to-Loop binding contract, grant authority, install a
Tool, accept an outcome, or make runtime memory part of reusable Plugin source.

The report-only
`artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml` operates
portfolio discovery, collision analysis, qualification evidence binding, and
lifecycle proposals from this policy. It cannot change this policy, mutate the
package, or approve a transition.

## Capability Responsibilities

Every capability declares package membership as `required` or `conditional`.
A required member is indispensable to this Plugin's cohesive Harbor purpose
and its absence invalidates the package. A conditional member is disclosed and
selected only for a matching work requirement. Membership never implies that a
consumer Loop depends on the Plugin or that every member is loaded or invoked.

Skills are model-invoked procedures. The package may expose a thin host Skill
that discovers and routes to an exact native Skill, but must not copy the
native procedure or redefine its acceptance contract.

Tools are deterministic or provider-backed operations. Each Tool entry states
its native implementation, owner, input/output contracts, invocation kind,
effect class, and safety hints. A reference-only Tool is a candidate for Tool
Capability Resolution, not a callable host Tool. Callable MCP or app Tools
require an honest host manifest, trust policy, and separate runtime admission.

## Progressive Disclosure

1. Inspect `plugin.md` front matter and reject negative-cue matches early.
2. Load `artifact-plugin.json` only for a plausible candidate.
3. Verify required-member closure, then compare only relevant conditional
   capability entries with the package rubric.
4. Load one selected native Skill or Tool contract at the last responsible
   moment.
5. Add active work-loop context from its runtime memory after selection.

Discovery metadata must remain sufficient to distinguish direct, indirect, and
negative requests without loading all capability bodies.

## Lifecycle

| Stage           | Package-owned record                                                      | Required outcome                      |
| --------------- | ------------------------------------------------------------------------- | ------------------------------------- |
| author          | descriptor, front matter, host manifest, local schema, rubric, and policy | exact local and native ownership refs |
| qualify         | local checker, negative cases, native member checks, and rubric result    | no mandatory failure                  |
| package         | version-aligned Codex projection and exposed/reference-only kinds         | host projection is honest             |
| attest          | repository revision, member identities, and validation receipt            | drift can be detected                 |
| distribute      | source-tree or host package identity                                      | selected version is exact             |
| materialize     | host/environment compatibility receipt                                    | no implicit Tool exposure             |
| admit           | Plugin selection plus separate capability and effect decisions            | selection grants no authority         |
| execute         | native invocation/result evidence                                         | effects stay inside admitted scope    |
| observe         | low-cardinality metrics and source-namespaced evidence                    | no sensitive metric labels            |
| improve         | bounded proposal addressed to the smallest native or package owner        | observation does not self-promote     |
| update          | new version and complete requalification                                  | no silent member drift                |
| rollback/retire | replacement decision, evidence retention, projection revocation           | no unresolved active use              |

Only package source records durable lifecycle policy. Current stage, invocation
state, lifecycle events, and work assignments remain runtime facts.

## Runtime Memory And Evidence

- Mutable observations, lifecycle events, evaluation state, context amendments,
  and improvement hypotheses belong under the active `.collab/memory/**` source
  namespace.
- Sanitized portable evidence may be published under
  `.collab/artifacts/<work>/<run>/**` after the work-loop owner's publication
  checks.
- Prompts, transcripts, private reasoning, secrets, credentials, provider
  sessions, and runtime handles are never tracked as Plugin artifacts.
- A Plugin-local `generated/` directory is prohibited.
- Runtime evidence may propose a change, but only the native/package owner may
  accept it into a newly versioned and requalified source artifact.

## Invalidation And Recovery

Invalidate the current qualification when a native member contract, discovery
cue, host projection, Codex consumer-compatibility declaration, execution
profile, local rubric, safety hint, or admission-policy reference changes.
Installation, enablement, authentication, and effective host policy remain
consumer-owned runtime facts. On failure, select the last qualified version or
mark the package unavailable, retain the evidence in the runtime owner's
namespace, and never widen execution as a fallback.

Retirement removes or revokes distributed projections after active runtime
uses settle. Historical evidence is retained by its work-loop owner; it is not
copied into this package.
