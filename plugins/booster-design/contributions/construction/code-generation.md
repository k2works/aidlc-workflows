---
target: code-generation
plugin: booster-design
adds:
  sensors:
    - boundary-evidence
fragments:
  - anchor: end-of-body
    order: 100
---

## fragment: end-of-body

### Step (booster-design): Show the boundary tests ran

Before `code-summary.md` is final, run the unit's tests so that each test named
under `## Component Boundaries` in `nfr-design/logical-components.md` has a
fresh result file, and list in `code-summary.md` each rule id with the result
(passed, failed or skipped). Do not weaken or delete a boundary test to make it
pass: record a failure as a deviation instead.
