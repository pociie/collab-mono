---
name: runtime-context-discovery-loop-operation
description: Use when a runtime must discover agent, skill, MCP, or loop capability evidence from a repository and progressively disclose only policy-admitted context without granting execution authority.
---

# Runtime Context Discovery Loop Operation

Run a bounded discover, recommend, admit, materialize, review, and settle loop.

## Required Inputs

- workspace root and source revision or digest basis;
- active request summary or runtime purpose;
- governing repository and module policy refs;
- current context coverage when this is a reload round;
- maximum rounds, descriptor items, admitted items, body items, bytes or token
  estimates;
- caller-owned report or canonical ledger destination.

Stop if the workspace boundary, source identity, budget, or policy owner cannot
be resolved.

## Workflow

1. Discover supported source files inside the workspace root without following
   a symlink outside the root.
2. Emit sanitized inventory and descriptor records. Never include MCP command,
   environment, credential, authorization, or secret-like values.
3. Give the selector only the request summary and opaque descriptor records.
4. Treat every selector result as an advisory candidate with no authority
   effect.
5. Deterministically admit or reject each candidate by known id, supported
   level, digest freshness, duplicate state, safety, and remaining budget.
6. Materialize only admitted body refs, then verify the source digest again.
7. Evaluate context sufficiency and record missing evidence without private
   reasoning.
8. Repeat from candidate selection only when the result is insufficient and all
   relevant budgets remain.
9. Settle with one terminal status and publish the report-only evidence.

## Fail Closed

- Reject unknown ids and unsupported disclosure levels.
- Reject stale source digests and rediscover before retrying.
- Reject selector fields that express paths, commands, environment, grants,
  approvals, assignments, or execution arguments.
- Settle as exhausted instead of silently widening a budget.
- Preserve rejected and unresolved candidates for review.
- Do not activate tools, agents, MCP servers, writes, commits, or external
  effects from this loop.

## Output

Return a report containing descriptor/index identity, candidate and admission
decisions, materialization receipts, sufficiency status, budgets used, terminal
reason, and policy/validation refs. Return summaries and reason codes, not
private reasoning or secret-bearing raw source.

## Reference

Read [Discovery And Disclosure Protocol](references/discovery-and-disclosure-protocol.md)
for record shapes, state transitions, retry rules, and promotion criteria.
