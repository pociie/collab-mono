# functional-requirement-improvement Governance

This Loop owns one bounded `functional-requirement-improvement-disposition/v1` result and its local validation,
recovery, and settlement. An improvement disposition is report-only and requires a separate owner decision before source or lifecycle mutation.

The evaluation-guided Artifact improvement Loop separately owns one
`evaluation-guided-improvement-decision/v1`. It may select only from a closed,
proposal-only native-owner control space after settled evaluation and reward
decisions. Its finite local recovery never owns Workset execution, reward
reduction, inter-Loop ordering, source mutation, holdout acceptance, or a
successor round. A successor round is a new composing Workflow invocation.

It does not own inter-Loop ordering, runtime assignment, acceptance,
integration, lifecycle mutation, or provider effects. Those remain with the
composing Workflow and separately named owners.
