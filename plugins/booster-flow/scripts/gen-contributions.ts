// Regenerates contributions/<phase>/<slug>.md: one per core stage that declares
// the `mvp` scope, each adding `booster-flow-lean`. Run from the repository root:
//   bun plugins/booster-flow/scripts/gen-contributions.ts
import { mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const STAGES = "core/aidlc-common/stages";
const OUT = "plugins/booster-flow/contributions";
rmSync(OUT, { recursive: true, force: true });
for (const phase of readdirSync(STAGES)) {
  for (const file of readdirSync(join(STAGES, phase)).filter((f) => f.endsWith(".md"))) {
    const text = readFileSync(join(STAGES, phase, file), "utf-8");
    const fm = text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
    const slug = fm.match(/^slug:\s*(\S+)/m)?.[1];
    const scopes = fm.match(/^scopes:\n((?:\s+- .*\n?)+)/m)?.[1] ?? "";
    if (!slug || !/^\s+- mvp\s*$/m.test(scopes)) continue;
    mkdirSync(join(OUT, phase), { recursive: true });
    writeFileSync(
      join(OUT, phase, `${slug}.md`),
      `---\ntarget: ${slug}\nplugin: booster-flow\nadds:\n  scopes:\n    - booster-flow-lean\n---\n`,
    );
  }
}
