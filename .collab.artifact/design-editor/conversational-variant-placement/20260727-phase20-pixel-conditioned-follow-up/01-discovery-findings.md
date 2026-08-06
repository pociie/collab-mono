# Phase 20 Discovery Findings

1. The existing port already modeled bounded conditioning references, but
   production candidate compilation never attached one.
2. The OpenAI adapter truthfully declared `conditioning.mode = none` and always
   called `/v1/images/generations`.
3. Durable follow-up lineage already pinned the selected image artifact,
   SHA-256, prompt profile/hash, parent set/fingerprint, and artifact revision.
4. Official OpenAI documentation states that `/v1/images/edits` can generate a
   new image from one or more image references; local binary artifacts can be
   supplied as multipart image fields.
5. Operator pricing remains intentionally explicit because edit requests also
   incur reference-image input cost.

Official source:
<https://developers.openai.com/api/docs/guides/image-generation>
