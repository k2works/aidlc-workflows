## Architecture Defaults

- Split the system by business component. Inside each component keep three roles apart: domain, application, adapter. Domain code imports neither adapters nor a framework. Add a component's roles in the unit that first needs them; do not create empty packages for later units.
- Components talk through a published contract (an interface or an event). Do not add a shared "common" module for business logic.
- Declare each class's role in code (an annotation, a naming rule or a package) so that a tool can read it, and make the boundary check an automated test that runs with the unit tests. A boundary rule that only lives in a document does not count.
- Where a choice has a real alternative (shared module versus contracts, a database constraint versus a check in code), decide it once, write it in an ADR, then follow it.

## Data Integrity

- Do not drop a foreign key, NOT NULL, UNIQUE or CHECK constraint because the tables belong to different components. Keep those inside a component. Across components, a missing foreign key is allowed only with a named replacement guard (a test, or one checked place in code), written as a `deviation` under Component Boundaries.
- Do not move integrity out of the database into code only to make the code look cleaner. Move it only when the database cannot express it, and say so.

## Keep The Checks The Project Already Has

- Adding the boundary rules does not replace the checks a unit already needs: output escaping on pages, a secret scan, and keeping command entry points off the page routes. Keep them at the depth the stage rules ask for; do not run a lighter version because the boundary tests were added.

## Design Evidence

- The design of every unit that has components names its component boundaries under a `## Component Boundaries` heading in `logical-components.md`. Each rule is one line with an id and the test that guards it (`AR-1 | what it forbids | check: \`Class#method\``). A rule with no test is written as a `deviation` with the reason; it is never left out silently.
- Before the unit's code summary is final, run the tests so that each boundary test has a fresh result, and list each rule id with its result in `code-summary.md`.
