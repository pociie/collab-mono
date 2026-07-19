# Domain Collaboration Refactor Process

Use this reference when a refactoring task needs a detailed, repeatable process for turning broad responsibility analysis into bounded-context and aggregate-root design.

## Extraction Sequence

The agent-runtime planning work followed this sequence:

1. Capture the module responsibility boundary.
2. Identify what the module must not own.
3. List external use cases as capabilities.
4. Avoid one-to-one mapping from current source objects to future use cases.
5. Derive reusable collaboration domains from repeated use-case needs.
6. Identify candidate objects in each domain.
7. Assign DDD roles: aggregate root, entity, value object, policy, domain service, factory, event.
8. Define object roles and responsibilities.
9. Identify polymorphic roles only where behavior varies.
10. Identify policies needed by each collaboration.
11. Identify aggregates and root candidates.
12. Compose bounded contexts from related aggregates.
13. Choose one root aggregate per bounded context.
14. Add collaboration methods to that root.
15. Define cross-aggregate reference rules.
16. Add code pattern guidance.
17. Add validation and governance rules.

## Responsibility Boundary Template

Use this structure before changing code:

```md
## Module Role

This module owns:

- ...

This module does not own:

- ...

## External Use Cases

1. ...
2. ...

## Reusable Collaboration Domains

| Domain | Reused by | Notes |
|---|---|---|
| ... | ... | ... |
```

Good use-case wording describes a capability:

- "Determine whether a task can be executed."
- "Prepare a runtime execution package."
- "Resolve context deficiency before execution."

Avoid use-case wording that mirrors current source code:

- "Call InstructionRoutePlanner."
- "Run DynamicWorkflowCompanionMaterializationSettlement."
- "Create FooService."

## Domain Object Table

For each collaboration domain, use this table:

```md
| Object | DDD role | Collaboration role | Responsibilities |
|---|---|---|---|
| RootName | Aggregate root | ... | ... |
| EntityName | Entity | ... | ... |
| ValueName | Value object | ... | ... |
| PolicyName | Policy | ... | ... |
| ServiceName | Domain service | ... | ... |
```

Role means what the object provides to other objects in the collaboration.
Responsibility means what the object must guarantee or decide.

## Bounded Context Composition

Do not immediately merge every related aggregate.
Choose between two patterns.

### Pattern A: Collaboration Root Context

Use when the collaboration lifecycle itself must be stored, inspected, retried, or observed.

```ts
class RuntimePreparation {
  admit(plan: Plan): void;
  attachContextPackage(contextPackage: ContextPackage): void;
  attachConfiguration(configuration: Configuration): void;
  applyGate(gate: Gate): void;
  applyClearance(clearance: Clearance): void;
  canPrepareRuntimePackage(): boolean;
}
```

The root stores refs:

```ts
this.material.acceptContextPackage(contextPackage.ref());
```

It does not store another aggregate's mutable entity.

### Pattern B: Existing Aggregate Root Context

Use when one aggregate is already the natural lifecycle owner.

```ts
class Collaboration {
  requireCheckpointGate(checkpointRef: CheckpointRef, gate: Gate): void {
    this.ensureCheckpointExists(checkpointRef);
    this.attachGateRef(checkpointRef, gate.ref());
  }
}
```

The root may inspect another aggregate's public behavior or store a ref.
It must not mutate that aggregate's internal entities.

## Factory Rule

Factories create or rehydrate aggregate roots only.

Preferred:

```ts
export interface GateFactory {
  create(input: GateCreateInput): Gate;
  rehydrate(snapshot: GateSnapshot): Gate;
}
```

Avoid:

```ts
export interface GateFactory {
  assess(input: GateAssessmentInput): GateDecision;
  policy(): GatePolicy;
}
```

Judgment belongs to policy or domain service:

```ts
const gateInput = gateAssessment.assess(input);
const gate = gateFactory.create(gateInput);
```

## Aggregate Code Pattern

Use private fields and intention-revealing methods.

```ts
class ContextPackage {
  private readonly items: ContextItem[] = [];
  private readonly findings: ContextFinding[] = [];

  include(item: ContextItem): void {
    this.ensureItemIsNew(item.ref());
    this.items.push(item);
  }

  requestReload(loadRequest: LoadRequest): void {
    this.ensureReloadTargetIsKnown(loadRequest);
    this.reloadRequests.push(loadRequest);
  }

  private ensureItemIsNew(itemRef: ContextItemRef): void {
    if (this.hasItem(itemRef)) {
      throw new Error('Context package already contains this item.');
    }
  }

  private hasItem(itemRef: ContextItemRef): boolean {
    return this.items.some((item) => item.ref().equals(itemRef));
  }
}
```

Avoid embedding hard-to-read checks inside public methods:

```ts
if (!this.items.some((item) => item.ref().equals(loadRequest.itemRef()))) {
  ...
}
```

## Method Return Rules

- Mutating aggregate methods return `void`.
- Public aggregate read methods answer domain questions instead of exposing raw internal state.
- Public read methods return domain-named value objects, snapshots, refs, or decision objects.
- Prefer value objects when the read result is reused inside the module.
- Use snapshots for persistence, read-model projection, external module collaboration, or UI delivery.
- Keep primitive booleans mostly private, unless the question is truly local and not reused.
- Never expose mutable internal collections or entities from public read methods.
- Domain services return value objects, decisions, or aggregate create input.
- Policies return decision value objects.
- Factories return aggregate roots.

Preferred public read behavior:

```ts
class Channel {
  acceptanceFor(instructionRef: InstructionRef): ChannelAcceptance {
    return ChannelAcceptance.from({
      instructionRef,
      status: this.status,
      policy: this.policy,
    });
  }

  private isOpen(): boolean {
    return this.status.isOpen();
  }
}

class ChannelAcceptance {
  accepted(): boolean {
    return this.reasons.length === 0;
  }

  rejectionReasons(): readonly ChannelAcceptanceReason[] {
    return this.reasons;
  }
}
```

Avoid public primitive decisions or mutable collection exposure:

```ts
channel.canAccept(): boolean;
conversation.messages(): Message[];
```

Use guard clauses instead of nested branches:

```ts
const validation = resultValidation.validate(input);

if (!validation.accepted()) {
  run.fail(failureInterpretation.interpret(validation.failure()));
  return run;
}

run.complete(validation.result());
return run;
```

## Cross-Aggregate Rules

Allowed:

- pass an aggregate root into another root method;
- read public behavior from that aggregate;
- store the aggregate ref;
- use snapshots in domain services;
- publish domain events for later coordination.

Forbidden:

- store another aggregate's entity;
- mutate another aggregate's entity;
- expose another aggregate's mutable collection;
- pass SDK, CLI, filesystem, storage, or framework objects into domain code;
- use a factory as a policy or domain service.

## Bounded Context Planning Table

Use this table when planning a refactor:

```md
| Bounded context | Root aggregate | Participating aggregates | Collaboration methods | Policies | Invariants |
|---|---|---|---|---|---|
| ... | ... | ... | ... | ... | ... |
```

For each context, answer:

- What lifecycle does the root own?
- Which participating aggregates remain independent?
- Which refs or snapshots connect them?
- Which public read methods are needed?
- Which domain value objects do those read methods return?
- Where are those value objects reused inside the module?
- Which policy decides permission, sufficiency, compatibility, or risk?
- Which invariant prevents invalid collaboration?

## Validation

Use automated checks when possible:

- import boundary checks for domain/application/adapters/composition;
- lint or architecture fitness functions for forbidden imports;
- tests for aggregate invariants;
- tests for factory return types;
- tests for public read value object behavior;
- tests for policy decisions;
- tests for application use-cases staying thin.

Manual review questions:

- Does this public aggregate read method return raw primitives or mutable internals where a domain value object would carry meaning?
- Is the method answering a domain question, or is it only exposing data?
- Is this result used inside the module, and should that collaboration be named as a value object?
- Is this use-case still coordinating too much business logic?
- Does a method name describe a domain event or just a setter?
- Does any aggregate own another aggregate's entity?
- Does the root interface expose the collaboration consumers need?
- Could a policy or domain service replace a conditional in the use-case?
