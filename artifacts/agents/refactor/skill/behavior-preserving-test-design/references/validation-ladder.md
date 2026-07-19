# Validation Ladder

Use this ladder after adding or updating tests for behavior-preserving refactors.

## 1. Focused Test

Run the smallest affected test first.

```sh
npm --prefix <package> test -- <focused-test-file>
```

Examples:

```sh
npm --prefix features/agent-runtime test -- features/agent-runtime/domain/context-package/runtime-context-inspection.test.ts
npm --prefix features/agent-runtime test -- features/agent-runtime/test/prepare-runtime-execution-materials.test.ts
```

Use the package's actual test runner if different.

## 2. Related Domain Or Use-Case Tests

If a domain object, policy, or use-case collaborator is shared, run the nearest related tests.

Examples:

```sh
npm --prefix features/agent-runtime test -- features/agent-runtime/test/runtime-preparation.test.ts
npm --prefix features/agent-runtime test -- features/agent-runtime/test/runtime-tool-projection.test.ts
npm --prefix features/agent-runtime test -- features/agent-runtime/test/evaluate-execution-confidence-use-case.test.ts
```

## 3. Typecheck

Run typecheck after TypeScript source, test, export, or public contract changes.

```sh
npm --prefix <package> run typecheck
```

Example:

```sh
npm --prefix features/agent-runtime run typecheck
```

## 4. Full Package Tests

Run the full package tests when:

- a public contract changed or was re-exported;
- a common domain object changed;
- a shared use-case runner, assembler, or port changed;
- compatibility wrappers were added or removed;
- the slice affects runtime execution, preparation, context, handoff, tooling, quality, or improvement behavior broadly.

```sh
npm --prefix <package> test
```

Example:

```sh
npm --prefix features/agent-runtime test
```

## 5. Architecture Or Fitness Checks

Use search checks when the refactor claims to preserve architecture boundaries.

Examples:

```sh
rg "from ['\\\"].*(adapters|composition)" features/agent-runtime/application
rg "from ['\\\"].*(application|adapters|composition)" features/agent-runtime/domain
rg "features/agent-runtime/(domain|application|adapters)" apps features --glob '*.ts'
```

Adapt paths and forbidden patterns to the module.

## 6. Reporting

Report validation in this shape:

```text
Validation:
- focused: <command> -> passed/failed/not run
- typecheck: <command> -> passed/failed/not run
- full tests: <command> -> passed/failed/not run
- architecture checks: <command> -> passed/failed/not run
```

If a command fails:

- identify whether it is a pre-existing failure or introduced by the slice;
- stop broadening validation until the focused failure is understood;
- do not mark the slice complete.

If a command cannot run:

- state the missing dependency, environment issue, or time constraint;
- state what risk remains;
- leave follow-up validation explicit.

## Coverage Expectations

For refactor work, meaningful coverage is more important than numeric coverage.

Required coverage by behavior:

- current public behavior is preserved;
- new domain decision is directly tested;
- compatibility wrapper is tested if retained;
- mutation isolation is tested when snapshots or collections are returned;
- injected collaborator seam is tested when a use-case is thinned;
- edge path is tested when the decision can block, warn, reject, request reload, or fail.

Do not add tests only to raise line coverage.
