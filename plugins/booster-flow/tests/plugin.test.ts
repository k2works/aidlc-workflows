// Content and compose checks for the booster-flow and booster-design plugins.
//
// The two plugins are meant to switch on independently: booster-flow changes
// only ceremony (a scope and a construction rule), booster-design adds rules
// and one advisory sensor. This file checks each alone and both together.
//
// Run: bun test plugins/booster-flow/tests/plugin.test.ts

import { describe, expect, test, setDefaultTimeout } from "bun:test";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { NATIVE_FIXTURE_SETUP_TIMEOUT_MS } from "../../../tests/harness/test-budget.ts";
import { validatePluginContent } from "../../../tests/harness/plugin-kit.ts";
import { evaluate } from "../../booster-design/tools/aidlc-sensor-boundary-evidence.ts";

setDefaultTimeout(NATIVE_FIXTURE_SETUP_TIMEOUT_MS);

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(HERE, "..", "..", "..");
const FLOW = join(REPO_ROOT, "plugins", "booster-flow");
const DESIGN = join(REPO_ROOT, "plugins", "booster-design");
const CLAUDE_DIST = join(REPO_ROOT, "dist", "claude", ".claude");
const MEMORY_DIST = join(REPO_ROOT, "dist", "claude", "aidlc");

function composeInto(project: string, name: string): void {
  const root = join(REPO_ROOT, "dist", "plugins", name, "claude");
  const r = spawnSync(process.execPath, [join(root, "hooks", "compose.ts")], {
    cwd: project,
    encoding: "utf-8",
    env: {
      ...process.env,
      CLAUDE_PLUGIN_ROOT: root,
      CLAUDE_PROJECT_DIR: project,
      AIDLC_HARNESS_DIR: ".claude",
    },
  });
  if (r.status !== 0) throw new Error(`${name} compose failed: ${r.stderr}${r.stdout}`);
}

function freshProject(): string {
  const project = join(mkdtempSync(join(tmpdir(), "aidlc-booster-")), "project");
  mkdirSync(project, { recursive: true });
  cpSync(CLAUDE_DIST, join(project, ".claude"), { recursive: true });
  cpSync(MEMORY_DIST, join(project, "aidlc"), { recursive: true });
  return project;
}

function graphNodes(project: string): Array<{ slug: string; scopes?: string[]; sensors?: string[] }> {
  const g = JSON.parse(readFileSync(join(project, ".claude", "tools", "data", "stage-graph.json"), "utf-8"));
  const nodes = g.nodes ?? g.stages ?? g;
  return Array.isArray(nodes) ? nodes : Object.values(nodes);
}

describe("booster plugins: authored content", () => {
  test("booster-flow passes content validation", () => {
    expect(validatePluginContent(FLOW)).toEqual([]);
  });
  test("booster-design passes content validation", () => {
    expect(validatePluginContent(DESIGN)).toEqual([]);
  });
  test("booster-flow keeps plan approval on and drops only summary confirmation and learnings", () => {
    const scope = readFileSync(join(FLOW, "scopes", "booster-flow-lean.md"), "utf-8");
    expect(scope).toMatch(/^plan_approval: on$/m);
    expect(scope).toMatch(/^summary_confirmation: off$/m);
    expect(scope).toMatch(/^learnings: off$/m);
    expect(scope).toMatch(/^guard_policy: off$/m);
  });
  test("neither plugin ships a setting field a plugin may not carry", () => {
    for (const root of [FLOW, DESIGN]) {
      for (const f of ["memory/rules.md", "memory/phases/construction.md"]) {
        let text = "";
        try { text = readFileSync(join(root, f), "utf-8"); } catch { continue; }
        expect(text).not.toMatch(/^(##\s+Guard Policy|\s*[-*]?\s*\**(Mode|Methodology|Ordering)\**\s*:)/m);
      }
    }
  });
});

describe("booster-design boundary-evidence sensor", () => {
  test("passes with a boundaries section that names a check", () => {
    expect(evaluate("## Component Boundaries\nAn ArchUnit test guards them.\n").pass).toBe(true);
  });
  test("passes with a stated deviation", () => {
    expect(evaluate("## Component Boundaries\nDeviation: no tool for this language yet.\n").pass).toBe(true);
  });
  test("fails with no section, an empty section, or no check named", () => {
    expect(evaluate("## Other\nx\n").pass).toBe(false);
    expect(evaluate("## Component Boundaries\n\n## Next\n").pass).toBe(false);
    expect(evaluate("## Component Boundaries\nThree components.\n").pass).toBe(false);
  });
});

describe("booster plugins: composed into an install", () => {
  test("each one alone changes only its own surface", () => {
    const flowOnly = freshProject();
    composeInto(flowOnly, "booster-flow");
    const f = graphNodes(flowOnly);
    expect(f.filter((n) => n.scopes?.includes("booster-flow-lean")).length).toBe(
      f.filter((n) => n.scopes?.includes("mvp")).length,
    );
    expect(f.find((n) => n.slug === "nfr-design")?.sensors).not.toContain("boundary-evidence");
    expect(readFileSync(join(flowOnly, "aidlc/spaces/default/memory/team.md"), "utf-8")).not.toContain(
      "Architecture Defaults",
    );

    const designOnly = freshProject();
    composeInto(designOnly, "booster-design");
    const d = graphNodes(designOnly);
    expect(d.filter((n) => n.scopes?.includes("booster-flow-lean")).length).toBe(0);
    expect(d.find((n) => n.slug === "nfr-design")?.sensors).toContain("boundary-evidence");
    expect(readFileSync(join(designOnly, "aidlc/spaces/default/memory/team.md"), "utf-8")).toContain(
      "Architecture Defaults",
    );
  });

  test("both together compose and compose again without a change", () => {
    const project = freshProject();
    composeInto(project, "booster-flow");
    composeInto(project, "booster-design");
    const team = join(project, "aidlc/spaces/default/memory/team.md");
    const before = readFileSync(team, "utf-8");
    composeInto(project, "booster-flow");
    composeInto(project, "booster-design");
    expect(readFileSync(team, "utf-8")).toBe(before);
    writeFileSync(join(project, ".keep"), "");
  });
});
