# Phase 4C Browser Review

## Environment

- Current branch Web: `http://127.0.0.1:5174`
- Current branch Admin: `http://localhost:3013`
- Isolation reason: ports 5173 and 3003 were already owned by another local
  worktree.
- Browser driver: Orca embedded browser

The Web Vite proxy now accepts `COLLAB_TEAM_HTTP_ORIGIN`, defaulting to the
existing `http://localhost:3003`, so isolated worktrees can point at the exact
Admin instance under review.

## Observed Flow

1. Welcome renders `Collab.AI`, the three-step introduction, and one stable
   `시작하기` button.
2. The unlock view labels the bootstrap code, masks it, and keeps submit
   disabled until a value exists.
3. A valid setup session routes to the storage step.
4. Notion is selected by default, requires an explicit confirmed page ID and
   integration token, and explains that arbitrary first-page discovery is not
   used.
5. Obsidian is visible but disabled with the create-if-absent reason.

## Accessibility And Responsive Evidence

The accessibility snapshots expose named headings, textboxes, radiogroup,
radios, and buttons. At the iPhone 12 profile (`390 × 844`, scale 3):

```text
document width: 390
scroll width:   390
horizontal overflow: none
primary control width: 324
```

The storage form requires a small vertical scroll (`scrollHeight: 859`) but all
controls remain within the viewport width. The viewport was reset to
`1440 × 900` after review.

## Result

Accepted for the implemented Welcome, unlock, and storage-choice states.
Invitation UI, complete-flow live Notion mutation, recovery redemption, and
Obsidian first-time bootstrap remain outside this browser acceptance.
