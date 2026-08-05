# Pointer Lifecycle Contract

## identity

An initiating pointer is:

```text
pointerId + normalized pointerType + isPrimary=true
```

Only button zero can create this identity. The identity is fixed at gallery
`pointerdown`, before recipe compilation, preview reset, or snapshot refresh.

## state transition

```text
primary pointerdown
  -> preparing(listener active)
    -> early pointerup/cancel -> cancelled, gallery restored
    -> stable snapshot
      -> placement layer listeners installed
      -> pending listener released
      -> matching pointer move/up/cancel only
        -> cancel -> gallery focus
        -> compatible commit -> final status focus
```

Secondary touch, a different primary pen, or a reused ID with a different
pointer type cannot move, capture, commit, or cancel the initiating placement.

## layout stability

Post-reset placement snapshot reads are bounded to four. Two consecutive reads
must return the same `layoutContextRevision`. A missing or continuously changing
snapshot fails closed instead of starting placement with a stale revision.
