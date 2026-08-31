# Harbor Codex Credential-Mechanism Preflight

This provider-specific preflight prevents Harbor from starting a model trial
with an empty selected Codex credential mechanism. It records only mechanism
class, non-secret availability states, an inert initialization-probe digest,
and the environment-auth revision digest.

The preflight never stores or hashes a credential value. Exactly one of
`openai_api_key` or `codex_auth_json` is selected. A present-but-empty key,
missing or unreadable auth file, unrecognized non-secret credential shape, or
failed inert probe produces `hold`. A recognized mechanism without a completed
probe produces `require_context`. Only `qualified` may feed Harbor model-token
admission, and any auth-environment change invalidates the receipt.
