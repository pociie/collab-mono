# Active Work Change Impact Human Operational View

## Purpose

This directory defines a deterministic Korean/English projection of one
canonical active-work change-impact packet. The existing machine schema,
evaluator, JSON result, decision names, exit behavior, and report-only authority
remain canonical. The human view adds no approval, ownership, lifecycle, Git,
integration, or source-changing authority.

## Truth Boundary

- `canonicalPacket` contains exactly one packet accepted by the existing
  machine evaluator. The projection does not redefine or copy its semantics.
- `sourceRecords` bind observed evidence to optional current revisions and
  explicit invalidation keys.
- `decisionReceipts` restate a complete canonical human decision, its bindings,
  expiry, eligible follow-up effects, and effects it does not authorize.
- `history` contains append-only safe references. It contains no mutable current
  state and no arbitrary prose.
- generated Markdown is a one-way view. Never reverse-parse it into an authority
  record.

`docs/plan/**` is planning history / 계획 이력. It may explain why a slice was
chosen, but it is not current operational state. Durable protocol belongs in
this package and generated run evidence belongs under
`.collab/artifacts/active-work-change-impact/<digest>/`.

## Fixed Reading Order

Every rendered document uses this order exactly:

1. Current state / 현재 상태
2. Why it matters / 왜 중요한가
3. Decisions needed / 필요한 결정
4. Next actions / 다음 조치
5. Ownership / 소유권
6. Evidence / 근거
7. Sources / 출처
8. History / 이력

## Derived Status

The renderer evaluates the canonical packet by importing the existing evaluator
and then applies this fail-closed precedence:

1. `safety_blocked`
2. `revalidation_required`
3. `resolving_ownership`
4. `awaiting_owner_acknowledgements`
5. `awaiting_human_decision`
6. `held_by_human`
7. `approved_pending_effects`
8. `ready_for_successor`
9. `superseded`

An explicit supersession suppresses the two positive action states, allowing
`superseded` to be selected without outranking safety, freshness, ownership,
acknowledgement, HITL, or hold signals.

Freshness is derived from observed/current source revisions and canonical
bindings. The markers are `FRESH`, `STALE_TARGET`, `STALE_ASSIGNMENTS`,
`STALE_REQUEST`, `STALE_CONTRACT`, `SOURCE_STATE_CHANGED`, and
`UNKNOWN_FRESHNESS`. Any non-fresh marker suppresses positive action language
and displays:

> 재검증 전 실행 금지 / Do not act before revalidation

`FRESH` requires complete `target`, `assignments`, `request`, `contract`, and
`source` coverage, with a current revision on every covering record. Target,
assignment, request, and contract observations must equal their canonical
packet binding even when observed and current values equal one another.

## Safe Projection

Only normalized opaque ids, refs, repository-relative paths, conflict domains,
digests, commits, timestamps, enums, and fixed renderer text may appear. The
envelope has no raw-content field. The renderer does not print change-request
prose, terminal transcripts, secrets, private reasoning, or unchecked strings.
Unsafe refs and paths fail closed without echoing their value.

The same semantic policy is enforced manually and by the human-view schema.
After case-folding and removing allowed separators, it rejects credential,
secret, access-token, generic token/private, bearer, password, API-key,
private-key, raw-prompt, prompt, content, and instruction markers in every
rendered identifier, reference, path, domain, revision, collector, owner,
worktree, acknowledgement, receipt, and history slot. The explicit `sk-proj`
secret-key prefix is rejected without treating generic `key` text as secret.
Separator insertion, camel case, and lowercase concatenation do not bypass the
policy. Ordinary Orca refs, Git refs, fixture refs, commits, digests, artifact
paths, and `source:domain` remain valid.

Source records declare `sourceKind`, `authorityClass`, `observedAt`,
`observedRevisionOrDigest`, optional `currentRevisionOrDigest`, invalidation
keys, collector, and supersession refs. A missing current revision for a
freshness-relevant source becomes `UNKNOWN_FRESHNESS`.

Decision receipts must match the canonical decision, request, packet, target,
assignment-set, and contract bindings. They declare expiry and invalidation,
and list `effectsAuthorized` separately from `effectsNotAuthorized`. A receipt
is evidence of human intent only; it never performs those effects. Eligible
follow-up effects are bounded by the exact canonical decision: successor,
pause-and-replan, and owner-transfer intent each have distinct allowlists;
`defer` and `reject` have none. Owner-transfer approval never grants the
`ownership_transfer` effect, and every non-authority effect remains explicit in
`effectsNotAuthorized`.

## Rendering

```sh
python3 artifacts/agent-loop/operation/active-work-change-impact/scripts/render_active_work_change_impact_human_view.py \
  --input <human-view-envelope.json>
```

Write stdout, when a run owner chooses to persist it, to:

```text
.collab/artifacts/active-work-change-impact/<digest>/human-view.md
```

Generated runtime output is not committed. The illustrative Phase 2 fixture is
an anonymized contract example, never evidence about current work.

## Validation

```sh
python3 -m unittest \
  artifacts/agent-loop/operation/active-work-change-impact/scripts/test_active_work_change_impact.py \
  artifacts/agent-loop/operation/active-work-change-impact/scripts/test_render_active_work_change_impact_human_view.py
```

See [Source Ledger](source-ledger.md) for design inputs and truth-category
separation.
