# Contract Promotion Protocol

Use this reference when deciding whether design evidence can become a frontend
design-source contract.

## Evidence Classes

| Class | Promote? | Handling |
|---|---:|---|
| Stable design intent | yes | Convert into brief, component contract, taxonomy, or editable model rule. |
| Dynamic runtime value | no exact value | Promote the slot role and value policy, not the current value. |
| Temporary mock value | no | Record as excluded evidence unless it reveals structure or hierarchy. |
| Implementation detail | maybe | Promote only when it defines selector, adapter, or source apply boundary. |
| Visual parity finding | maybe | Promote recurring design contract gaps; leave scores and crops downstream. |
| Unresolved product question | no | Record as a blocker or decision item. |

## Required Contract Fields

A component contract is not ready until it defines:

- component id and user-facing label;
- source surface or route;
- selector strategy;
- anatomy and required subparts;
- information slots and dynamic data policy;
- layout, density, scroll, and responsive behavior;
- editable properties and support level;
- validation owner.

## Promotion Gate

Before promotion, answer:

1. Is this requirement stable across more than one mock value or screenshot?
2. Can dynamic data differ without failing the contract?
3. Does the component have a stable selector or adapter strategy?
4. Is the change visual/information/editability, not product behavior invention?
5. Which downstream loop or tool validates the contract?

If any answer is unknown, promote the known part and record the unknown part as
a gap instead of inventing a contract.
