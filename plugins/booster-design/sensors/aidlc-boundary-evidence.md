---
id: boundary-evidence
kind: deterministic
command: bun {{HARNESS_DIR}}/tools/aidlc-sensor-boundary-evidence.ts
default_severity: advisory
fire_on: gate
description: Reports component-boundary rules whose guarding test is missing, not named, or did not pass in the latest results (booster-design plugin, advisory)
category: document-shape
matches: "**/{aidlc-docs,intents}/**"
input_schema:
  output_path: string
  stage_slug: string
output_schema:
  pass: boolean
  findings_count: integer
  findings: string[]
timeout_seconds: 30
---

# boundary-evidence sensor (booster-design)

ADVISORY. It reads files only and never runs the project's code. It acts at two
stages and passes through every other file.

- **nfr-design**, on `logical-components.md`: the `## Component Boundaries`
  section lists each rule on its own line as
  `- AR-1 | what it forbids | check: \`ClassName#method\``, or states a
  `deviation` with its reason. A rule line with no id or no test reference is a
  finding.
- **code-generation**, on `code-summary.md`: for each listed rule, a source file
  named after the class exists, it contains the method (or the rule id), and the
  latest JUnit-XML results (`test-results`, `surefire-reports` or
  `failsafe-reports` folders) show that test as passed. A missing, skipped or
  failed test is a finding. With no result files at all, the finding says the
  test was not shown to run.
