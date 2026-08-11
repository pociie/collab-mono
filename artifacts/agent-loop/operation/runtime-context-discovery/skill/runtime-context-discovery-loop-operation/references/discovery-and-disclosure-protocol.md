# Discovery And Disclosure Protocol

## Record Boundaries

The protocol uses six distinct records:

| Record                  | Owner                        | Required content                                             |
| ----------------------- | ---------------------------- | ------------------------------------------------------------ |
| descriptor index        | repository discovery adapter | index digest, source revision, sanitized descriptors         |
| recommendation          | selector adapter             | candidate ids, requested levels, confidence, concise reasons |
| admission decision      | deterministic domain policy  | admitted/rejected refs, reason codes, resulting budget       |
| materialization receipt | materializer adapter         | ref, level, verified source digest, size estimate            |
| sufficiency decision    | context review collaboration | status, missing-evidence codes, next action                  |
| settlement              | loop/application root        | rounds, totals, terminal status, unresolved refs             |

Do not merge recommendation and admission into one “selection” record. Their
separation proves that model output did not become authority.

## Descriptor Contract

A descriptor may contain:

- stable opaque id;
- kind: agent, skill, MCP, or loop;
- display name and short sanitized summary;
- declared purpose, tags, and supported disclosure ceiling;
- repository-relative source ref or an opaque ref when path disclosure is not
  needed;
- content digest and source revision;
- authority effect fixed to `none`.

A descriptor must not contain executable commands, command arguments,
environment values, credentials, authorization data, raw initialization
scripts, private reasoning, or an effective tool grant.

## Admission Order

Apply rules in stable order so the same input produces the same decision:

1. reject malformed or duplicate candidate refs;
2. reject ids absent from the current descriptor index;
3. reject levels above the descriptor ceiling;
4. reject stale or mismatched source identity;
5. reject forbidden/sensitive descriptor evidence;
6. reject candidates exceeding item/body/byte/token budgets;
7. admit the remaining candidates in deterministic candidate order.

If several candidates have equal priority, preserve the selector order and use
the opaque id only as a final stable tie-breaker. Do not use filesystem order.

## State Transitions

```text
discovered
  -> recommended
  -> admitted | rejected
  -> materialized
  -> sufficient | retryable_insufficient
  -> sufficient | exhausted | stale | blocked
```

Materialization is impossible without admission. Effective execution is not a
state in this protocol.

## Retry Rules

- Retry only `retryable_insufficient` results.
- Rediscover before retry when a source revision or digest changed.
- Do not reconsider rejected unknown, forbidden, or unsupported candidates
  unless the descriptor index or policy revision changes.
- Deduct material already loaded from subsequent round budgets.
- Stop at the first sufficient decision or when any hard budget is exhausted.
- Return missing-evidence and unresolved refs at terminal insufficiency.

## Model Failure And Fallback

A timeout, invalid structured output, unknown candidate id, or policy-bearing
model field does not fail open. The caller may use a bounded deterministic
fallback, return no candidates, or settle insufficient. The report records the
fallback source without storing raw provider output that may contain unsafe
content.

## Evidence And Privacy

Record content digests, stable refs, sizes, reason codes, and validation refs.
Do not record secrets, raw environment maps, replayable authority, provider
credentials, or private chain-of-thought. A concise, externally reviewable
rationale summary is allowed.

## Promotion

Report-only operation may be considered for effective runtime use only after:

- descriptor sanitization and root-containment tests pass for every supported
  format;
- recommendation/admission separation is visible in trace evidence;
- bounded retry and rollback are tested;
- effective output and public contract parity are accepted;
- security and product owners accept any change to tool/MCP activation;
- the lifecycle status is promoted through common loop governance.
