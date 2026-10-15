# Human Communication Projection Contract

## Purpose

This contract lets a selected Agent Architecture express an instruction,
explanation, correction, question, answer, update, handoff, validation result,
completion notice, or stop notice without depending on one orchestration tool.
The output remains useful when a person copies it manually, a local runtime
delivers it, or a provider adapter maps it to native message operations.

The common contract never contains an Orca Run, Task, Dispatch, terminal, or
worktree handle; an OpenAI agent identifier or tool call; or an equivalent
provider control-plane locator. Such values may exist in adapter-private
runtime state and may produce opaque evidence refs, but they do not define the
message, its meaning, or its completion.

## One Record, Two Views

The canonical input is a structured record so an Agent or checker can preserve
identity, order, evidence, and lifecycle state. The algorithm derives two
different outputs from that one record:

1. `humanView` contains complete prose in plain text, Markdown, and semantic
   HTML. It is runtime-private because it contains the actual message body.
2. `portableReceipt` contains refs, digests, role IDs, lifecycle states, and
   reason codes only. This is the only projection designed for durable reuse.

JSON is therefore not the human explanation. It is the loss-resistant control
record from which a readable explanation is rendered.

## Required Narrative Order

Every message uses the following order. Each item is a complete sentence or a
list of complete sentences, not a keyword fragment or property dump.

1. **Situation** explains the relevant state and why the message exists.
2. **Intent** says what the recipient should understand or do.
3. **Constraints** state what must remain true and what must not happen.
4. **Evidence** explains each supporting observation and cites its exact refs.
5. **Next action** names the immediate bounded action, or explicitly says that
   no action is requested.
6. **Reply or completion condition** tells the recipient how to acknowledge,
   answer, stop, or demonstrate completion.

The algorithm rejects placeholders and fragments that do not end with sentence
punctuation. It does not attempt to prove natural-language meaning. Material
messages must still use the repository's requirement-context handoff resolver
for receiver projection and semantic alignment.

## Semantic HTML Structure

The HTML renderer uses document semantics rather than presentation-only tags:

```html
<article data-communication-kind="candidate_handoff">
  <header>
    <h1>Candidate handoff</h1>
    <dl><!-- sender, recipient, materiality --></dl>
  </header>
  <section aria-labelledby="...-situation">
    <h2 id="...-situation">Situation</h2>
    <p>...</p>
  </section>
  <section aria-labelledby="...-constraints">
    <h2 id="...-constraints">Constraints</h2>
    <ol>
      <li>...</li>
    </ol>
  </section>
  <figure>
    <figcaption>Evidence</figcaption>
    <ol>
      <li>...</li>
    </ol>
  </figure>
  <aside><!-- non-authority and observer boundary --></aside>
  <footer><!-- current lifecycle disposition --></footer>
</article>
```

The renderer escapes all authored text before inserting it into HTML. Heading
depth represents the message (`h1`) and its named sections (`h2`); it does not
encode workflow authority or role rank.

## Lifecycle Separation

For a material message, `delivery`, `acknowledgement`, and
`semantic_alignment` are always required. The author may additionally require
`application` and `verification`. Each observation needs an exact external
evidence ref and digest once it leaves its initial state.

| Milestone          | What it establishes                                    | What it does not establish                  |
| ------------------ | ------------------------------------------------------ | ------------------------------------------- |
| delivery           | a transport reported delivery                          | receipt, understanding, or action           |
| acknowledgement    | the recipient published an exact receiver projection   | semantic alignment or future behavior       |
| semantic alignment | the external resolver aligned the declared projections | private cognition, acceptance, or authority |
| application        | evidence says the instruction was applied              | correctness or acceptance                   |
| verification       | a named check passed, failed, or held                  | publication or settlement                   |
| acceptance         | an external acceptance owner recorded a disposition    | ownership transfer or settlement            |
| ownership transfer | an external owner transferred the exact claim          | output acceptance                           |
| settlement         | an external owner settled the named resource           | semantic truth                              |

The algorithm reports the first unmet required milestone and never manufactures
the missing observation. A failed, rejected, misaligned, or held observation
produces `hold` with an exact reason code.

## Observer Boundary

Observer roles are explicit and cannot equal the sender or recipient. They may
surface evidence-bound mismatch or staleness, but they cannot create the
sender's intent, the recipient's acknowledgement, semantic alignment,
validation, acceptance, transfer, or settlement. A management session consumes
the portable receipt and external evidence; it does not infer progress from a
chat transcript, a running session, a terminal line, or agent count.

## Runtime Adapter Boundary

A runtime adapter may map a ready projection to its native send, follow-up,
activation, wait, or interruption operations. That mapping is replaceable and
outside this Component. Adapter failure leaves the message at
`ready_to_deliver` or `await_delivery`; it does not invalidate the message or
force creation of a new Agent, session, Task, or Workflow node.

The output has `authorityEffect: none` and `runtimeEffect: none`. It does not
activate an Agent, transfer ownership, accept work, publish an artifact, or
settle a resource.

## Session UI Projection

When a future request asks for sessions, workers, or handoff state to be visible
in an operator UI, the same communication record carries a provider-neutral
`sessionUiProjection`. Its display block contains a short session title, worker
label, activity sentence, and handoff sentence. Its observation block may cite
only a UI inventory or UI receipt; terminal output and text sent to a terminal
are not UI-state or control evidence. Its control block contains abstract
intents such as `rename_surface`, `open_adjacent_surface`, `focus_surface`, or
`set_layout_ratio` and always requires external Tool Capability Resolution.

Loop Architecture does not map those intents to commands. Workspace Agent
Operations owns provider mappings and fallbacks, while Tool Capability
Resolution owns capability selection. A visible label does not prove that an
Agent is running, a handoff was received, or a control request succeeded.
