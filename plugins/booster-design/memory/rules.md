## Architecture Defaults

- Split the system by business component. Inside each component keep three roles apart: domain, application, adapter. Domain code imports neither adapters nor a framework.
- Components talk through a published contract (an interface or an event). Do not add a shared "common" module for business logic, and do not add foreign keys across components.
- Declare each class's role in code (an annotation, a naming rule or a package) so that a tool can read it, and make the boundary check an automated test that runs with the unit tests. A boundary rule that only lives in a document does not count.
- Where a choice has a real alternative (shared module versus contracts, a database constraint versus a check in code), decide it once, write it in an ADR, then follow it.

## Design Evidence

- The design of every unit that has components names its component boundaries and the automated check that guards them, under a `## Component Boundaries` heading in `logical-components.md`.
- State a boundary check you could not add as a deviation in the same place, with the reason. Do not leave it out silently.
