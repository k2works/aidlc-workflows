# booster-design

Prototype AIDLC plugin. It carries the architecture defaults of claude-code-booster as
short team rules (`memory/rules.md`) and one advisory sensor (`boundary-evidence`)
bound to `nfr-design`. It ships no knowledge files, no stages and no scope.

Turn it off with `aidlc plugin select` and the install is bare core again. It
changes nothing about ceremony; pair it with `booster-flow` for that, or use
either alone.

TDD fields (`Methodology`, `Ordering`) and Guard Policy cannot come from a plugin,
so they are not here: write them in `team.md`.
