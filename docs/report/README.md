# Engineering Reports

`docs/report/**` contains source-managed, reviewable reports that explain what
an engineering change found, decided, produced, validated, and left unresolved.
Reports may link immutable receipts and exact candidates, but they are not the
canonical runtime ledger, generated output directory, execution contract, or
acceptance authority. Mutable run state remains in its owning runtime boundary;
plans remain under `docs/plan/**` and reusable knowledge under
`docs/reference/**` or `artifacts/knowledge/**`.

Do not persist credentials, raw prompts, private reasoning, unredacted tool
output, or mutable local handles. Update a report when its described candidate,
validation, scope, or residual risk materially changes.
