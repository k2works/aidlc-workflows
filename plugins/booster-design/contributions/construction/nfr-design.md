---
target: nfr-design
plugin: booster-design
adds:
  sensors:
    - boundary-evidence
fragments:
  - anchor: after-step:4
    order: 100
---

## fragment: after-step:4

### Step (booster-design): State the component boundaries

In `logical-components.md`, add a `## Component Boundaries` section. List only
the components this unit touches and the role each class plays (domain,
application, adapter). Then list each boundary rule on its own line:

`- AR-1 | domain code imports no adapter | check: \`ArchitectureTest#domain_has_no_adapter_dependency\``

The id (`AR-1`) and the test in backticks (`Class#method`) are both required: a
sensor reads them later and looks for that test. If you could not add a check
for a rule, write the line as a `deviation` with the reason. Do not create empty
packages or folders for components this unit does not use; add them in the unit
that needs them.
