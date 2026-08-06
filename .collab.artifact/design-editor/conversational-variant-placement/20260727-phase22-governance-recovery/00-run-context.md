# Phase 22 Transactional Governance Recovery Context

## selected finding

Phase 21 provider audit P0:
`20260727-phase21-completion-audit/30-provider-and-operational-audit.md`
identified that restart reconciliation terminalizes the image operation but
does not converge its separate transactional governance ledger.

## bounded slice

Make restart recovery of a stale, authorized image operation converge both
durable artifacts:

1. a reserved ledger authorization is released before operation
   terminalization;
2. an already released ledger record is an idempotent replay;
3. an already settled ledger record remains settled and its actual settlement
   is projected to the operation rather than overwritten as a zero-cost
   release;
4. a crash after ledger reconciliation but before operation finalization is
   recoverable by repeating the same reconciliation;
5. the production composition supplies the same run-local transactional ledger
   used during authorization;
6. active operation IDs remain excluded.

## non-scope

- changing how consumed provider units are counted;
- adding vision-critic billing;
- provider credential or paid endpoint use;
- source apply;
- UI behavior or public MCP tools.

## stop conditions

- recovery would need to infer or recreate a missing authorization;
- a terminal governance record would have to be overwritten;
- an active operation would be released;
- operation and ledger could not converge through repeatable idempotent steps.

## validation

- focused governance/store/composition tests;
- full collab-agent-mcp tests and build;
- repository typecheck and fitness;
- no provider HTTP request.
