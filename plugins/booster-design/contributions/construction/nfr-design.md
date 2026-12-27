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

In `logical-components.md`, add a `## Component Boundaries` section. List the
components this unit touches, the role each class plays (domain, application,
adapter) and the published contract each component exposes. Name the automated
check that guards these boundaries (a test that runs with the unit tests). If
you could not add one, write the reason under the same heading as a deviation.
