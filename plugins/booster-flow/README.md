# booster-flow

Prototype AIDLC plugin. It adds the `booster-flow-lean` scope (the `mvp` stages with
`learnings: off` and `summary_confirmation: off`) and a construction rule that
recommends small Bolts and continuing automatically after the skeleton.
It keeps `plan_approval: on`: nothing here removes a human gate.

Turn it on with `aidlc plugin select`, then start work with the `booster flow lean`
keywords or choose the scope. Off, the install is bare core again.

The scope's stage membership is a set of contributions, one per `mvp` stage,
generated from core by `scripts/gen-contributions.ts`; run it again after a core
stage changes its scopes.

## Choosing the scope

- **New work:** run `/booster-flow-lean <what to build>`. The scope is fixed from
  the start, so nothing has to be switched.
- **Work already running** (for example one started on `mvp`): type
  `/aidlc --scope booster-flow-lean`. The engine's switch itself takes under a
  second and keeps the stages done so far; it turns learnings and summary
  confirmation off from that point. Typing two hyphens on a phone keyboard can
  turn them into a dash and the command fails: paste the command instead of
  typing it, or ask in your own words and check that the reply says it switched
  to booster-flow-lean (the plain-words form is not documented for scope
  switches, only for ceremony and depth).
- Plan Approval stays on in both. The scope does not remove a question or a
  gate; see the Design Questions rule in `memory/phases/construction.md`.
