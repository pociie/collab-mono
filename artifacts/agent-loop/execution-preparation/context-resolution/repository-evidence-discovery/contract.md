# Repository Evidence Discovery Contract

## Purpose

`repository-evidence-discovery/v1` is the report-only Context Resolution record
for turning one bounded repository question into a capability-aware discovery
plan and source-verification trail. It prevents conceptual discovery from being
implemented as guessed synonym lists or broad OR-regex searches.

The contract owns query classification, bounded discovery order, candidate
disposition, and verification evidence. It does not own tool installation,
adapter qualification, repository access, privacy approval, source truth,
execution admission, or acceptance.

## Native-owner boundary

- Context Resolution owns the question, search boundary, method order,
  candidate accounting, and source verification.
- Tool Capability Resolution owns current adapter availability, locality,
  disclosure characteristics, and fallback readiness.
- Language servers, semantic indexes, AST tools, and literal-search tools own
  retrieval mechanics only.
- Canonical repository files retain truth; retrieval rank and symbol graphs are
  navigation evidence, not authority.

Do not create a separate Loop Architecture Component for this concern unless a
future requirement proves a reusable high-level decision outside Context
Resolution. The present gap is an operation specialization inside its existing
native owner.

## Query classes and required first move

| Query intent              | Preferred first admitted capability                                   | Bounded fallback                                                         |
| ------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `conceptual_discovery`    | `semantic_retrieval` using the objective question                     | `file_inventory` or `structural_outline`; exact literals only when known |
| `known_symbol_navigation` | `workspace_symbol`, `definition`, `references`, or `implementation`   | exact symbol literal, then source read                                   |
| `relationship_trace`      | `references`, `implementation`, `call_hierarchy`, or `type_hierarchy` | definition/source read with an explicit limitation                       |
| `structure_inspection`    | `structural_outline` over named files or a bounded subtree            | file inventory, then selected source ranges                              |
| `exact_lookup`            | `owner_source_read` or `exact_literal_search` for one known literal   | `require_context`                                                        |

Known owner paths may be read before discovery. Once a stable symbol is found,
subsequent relationship work uses symbol navigation instead of another round
of synonym expansion. Structural outline narrows an unfamiliar file or module;
it does not claim type resolution, references, or call-graph semantics.

## Prohibited discovery shape

The following is invalid for conceptual discovery:

```text
Orca|orca|terminal|pane|layout|visibility|projection|observer|handoff|spawn
```

`exact_literal_search` is admitted only when:

- the request already carries the literal;
- the step uses `queryForm: exact_literal` and `matchMode: literal`;
- one step searches one literal; and
- the literal is used to confirm or locate known evidence, not to approximate a
  concept through guessed synonyms.

Do not silently split a rejected OR-regex into many speculative literal
searches. Reclassify the question, use an admitted semantic or structural
capability, narrow the scope, or return `require_capability`/`require_context`.

## Operation

1. Bind the objective revision, natural-language repository question, intent,
   known paths/symbols/literals, root scope, exclusions, and budgets.
2. Consume a current Tool Capability Resolution snapshot. A configured or
   installed tool is not enough; record locality, readiness, freshness, and the
   binding reference.
3. Select the least sufficient capability according to the query class.
4. Reject remote or mixed semantic retrieval unless the exact external
   transmission decision is `admitted`.
5. Emit bounded ordered steps. Each step names one capability, one query form,
   explicit targets, result limit, dependencies, and fallback disposition.
6. Account for each returned candidate as selected or excluded. A selected
   candidate is read from the canonical source at a bounded range and records a
   revision reference before it becomes verified evidence.
7. Stop on exhausted rounds, repeated fingerprints, stale index state,
   unresolved privacy, unavailable required capability, or scope expansion.

## Capability evidence and limitations

The contract is provider-neutral. These current implementations demonstrate
that the capability classes are feasible; they are not framework defaults.

| Capability class     | Primary evidence                                                                                                                                                                                     | Limitation retained by this contract                                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| semantic retrieval   | [Sema README](https://github.com/get-sema/sema) describes a local Tree-sitter/SBERT/BM25 index and Codex MCP setup.                                                                                  | The project labels itself experimental. Current installation, index freshness, language coverage, and local-only behavior require qualification. |
| semantic retrieval   | [mgrep README](https://github.com/mixedbread-ai/mgrep) documents natural-language search and `mgrep install-codex`.                                                                                  | It also states that files are pushed to a cloud-backed Mixedbread Store; private repositories need separate disclosure and privacy admission.    |
| symbol navigation    | [LSP 3.18](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.18/specification/) defines workspace symbols, definitions, references, implementations, and hierarchy requests. | Availability and precision depend on the language server and workspace/index state.                                                              |
| structural outline   | [ast-grep outline](https://ast-grep.github.io/reference/cli/outline) exposes imports, exports, symbols, and members.                                                                                 | The outline feature is syntax-local and documented as an alpha preview; it does not resolve types, references, or call graphs.                   |
| MCP delivery surface | [Codex MCP documentation](https://developers.openai.com/docs/extend/mcp) documents local and remote server setup.                                                                                    | MCP connectivity proves neither capability quality nor permission to disclose repository content or invoke effects.                              |

Observed: 2026-09-22. Re-qualify any adapter before use; product behavior and
documentation may change.

## Deterministic invariants

The checker enforces:

- unique identities, a canonical digest, and bounded non-empty scope;
- contiguous step order and resolvable dependencies;
- selected steps backed by an available or explicitly degraded capability;
- intent-compatible first discovery capability;
- natural-language semantic questions without OR-pattern expansion;
- exact-literal searches bound to one declared literal in literal mode;
- no remote/mixed semantic selection without admitted transmission;
- candidate-to-step lineage and canonical source revision/range verification;
- finite result, file, and round budgets plus explicit stop conditions; and
- `authorityEffect: none`.

## Validation

```sh
python3 artifacts/agent-loop/execution-preparation/context-resolution/repository-evidence-discovery/scripts/check_repository_evidence_discovery.py \
  artifacts/agent-loop/execution-preparation/context-resolution/repository-evidence-discovery/examples/repository-evidence-discovery.example.json

python3 artifacts/agent-loop/execution-preparation/context-resolution/repository-evidence-discovery/scripts/test_check_repository_evidence_discovery.py
```

The checker proves record shape and local invariants only. It cannot prove that
a semantic result is relevant, a language server is correct, an index is
current, a source claim is true, or a runtime followed the plan.

## Adoption boundary

Adopt the contract in shadow/report-only operation first. Compare it with the
current literal-search baseline on representative conceptual, exact, symbol,
structure, stale-index, unavailable-tool, and privacy-denied cases. Promotion
requires retrieval quality, missed-owner-source, false-positive, latency,
token, disclosure, fallback, and recovery evidence plus owner acceptance.
