## Walking Skeleton

Once the first slice works end to end and its integrated checks pass, recommend **Continue automatically**. It covers completion approvals only. It never replaces a design question, Plan Approval, the verification command or a summary confirmation that is on: those stay human decisions.

## Design Questions

- A lighter ceremony removes confirmations, not questions. In the design stages (functional design, NFR requirements, NFR design, infrastructure design) still ask the person about a choice that is hard to undo or that changes what they approved: a data key or the rules for deleting or anonymising personal data, security and access rules, an external contract, and anything that changes the first release's scope.
- A choice with a clear default may be decided without asking. List each one in that stage's output under `## Decisions made without asking`, with the alternative you did not take, so the person can read what was decided for them.

## Bolt Size

- Plan one Bolt for one Unit, or for a few Units that depend on each other. Prefer a Unit a person can review in a day.
- If a Unit needs more than about a dozen steps in its plan, go back to Units generation and split it before building.
