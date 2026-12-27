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
