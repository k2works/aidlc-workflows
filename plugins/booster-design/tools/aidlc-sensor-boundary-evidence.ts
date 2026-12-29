// aidlc-sensor-boundary-evidence.ts: advisory check that a unit's component
// boundaries are guarded by tests that exist, were run, and passed
// (booster-design plugin). Self-contained: a plugin tool ships in its own delta
// and must not import a sibling core tool.
//
// Two moments, picked by the stage the dispatcher names:
//   nfr-design      the design (logical-components.md) lists each boundary rule
//                   with an id and the test that guards it
//   code-generation (code-summary.md) every listed test exists in the source
//                   tree, mentions its rule, and has a passing JUnit-XML result
// The check reads files only. It never runs the project's own code.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, extname, join, sep } from "node:path";

export interface Rule {
  id: string;
  ref: string;
  line: string;
}
export interface Result {
  pass: boolean;
  findings_count: number;
  findings: string[];
}

const SKIP_DIRS = new Set([".git", "node_modules", "build", "target", "dist", "out", ".gradle", ".idea", "aidlc", ".claude"]);
const MAX_FILES = 20000;
const MAX_BYTES = 1_000_000;

const result = (findings: string[]): Result => ({
  pass: findings.length === 0,
  findings_count: findings.length,
  findings,
});

/** The lines under `## Component Boundaries`, up to the next `##` heading. */
export function boundarySection(markdown: string): string[] | null {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((l) => /^##\s+Component Boundaries\s*$/i.test(l));
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
  if (end < 0) end = lines.length;
  return lines.slice(start + 1, end);
}

/** A rule line: `- AR-1 | what it forbids | check: \`Class#method\``. A line that
 * says `deviation` is a stated deviation and needs no test. */
export function parseRules(section: string[]): { rules: Rule[]; unreadable: string[]; deviations: number } {
  const rules: Rule[] = [];
  const unreadable: string[] = [];
  let deviations = 0;
  for (const raw of section) {
    const line = raw.trim();
    if (!/^[-*]\s/.test(line)) continue;
    if (/\bdeviation\b/i.test(line)) {
      deviations++;
      continue;
    }
    const id = line.match(/^[-*]\s+\**([A-Z][A-Z0-9]*-\d+)\b/)?.[1];
    const ref = line.match(/`([^`]+)`/)?.[1];
    if (id && ref) rules.push({ id, ref, line });
    else unreadable.push(line.slice(0, 80));
  }
  return { rules, unreadable, deviations };
}

/** Design check (nfr-design): the section exists and every rule names its test. */
export function evaluateDesign(markdown: string): Result {
  const section = boundarySection(markdown);
  if (!section) return result(["no `## Component Boundaries` section"]);
  const { rules, unreadable, deviations } = parseRules(section);
  const findings = unreadable.map((l) => `rule line has no id and \`test\` reference: ${l}`);
  if (rules.length === 0 && deviations === 0 && unreadable.length === 0) {
    findings.push("`## Component Boundaries` lists no rule and no deviation");
  }
  return result(findings);
}

function* walk(dir: string, budget: { left: number }): Generator<string> {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (budget.left <= 0) return;
    const p = join(dir, name);
    let st: ReturnType<typeof statSync>;
    try {
      st = statSync(p);
    } catch {
      continue;
    }
    if (st.isDirectory()) {
      if (!SKIP_DIRS.has(name)) yield* walk(p, budget);
    } else {
      budget.left--;
      yield p;
    }
  }
}

/** Find XML result files the common JUnit writers leave behind. */
function resultFiles(root: string): string[] {
  const out: string[] = [];
  const budget = { left: MAX_FILES };
  const visit = (dir: string, inResults: boolean): void => {
    let entries: string[];
    try {
      entries = readdirSync(dir);
    } catch {
      return;
    }
    for (const name of entries) {
      if (budget.left-- <= 0) return;
      const p = join(dir, name);
      let st: ReturnType<typeof statSync>;
      try {
        st = statSync(p);
      } catch {
        continue;
      }
      if (st.isDirectory()) {
        if (name === ".git" || name === "node_modules" || name === "aidlc") continue;
        visit(p, inResults || /^(test-results|surefire-reports|failsafe-reports)$/.test(name));
      } else if (inResults && name.endsWith(".xml")) out.push(p);
    }
  };
  visit(root, false);
  return out;
}

type Outcome = "passed" | "failed" | "skipped" | "absent";

function testOutcome(xmlFiles: string[], cls: string, method: string): Outcome {
  let seen: Outcome = "absent";
  for (const f of xmlFiles) {
    let xml: string;
    try {
      xml = readFileSync(f, "utf-8");
    } catch {
      continue;
    }
    for (const m of xml.matchAll(/<testcase\b([^>]*?)(\/>|>([\s\S]*?)<\/testcase>)/g)) {
      const attrs = m[1];
      const name = attrs.match(/\bname="([^"]*)"/)?.[1] ?? "";
      const classname = attrs.match(/\bclassname="([^"]*)"/)?.[1] ?? "";
      const base = name.replace(/\(.*$/, "");
      if (base !== method || !(classname === cls || classname.endsWith(`.${cls}`))) continue;
      const body = m[3] ?? "";
      if (/<(failure|error)\b/.test(body)) return "failed";
      seen = /<skipped\b/.test(body) ? "skipped" : "passed";
    }
  }
  return seen;
}

/** Evidence check (code-generation): each listed test exists, mentions its rule,
 * and passed in the latest JUnit-XML results under the project. */
export function evaluateEvidence(markdown: string, root: string): Result {
  const section = boundarySection(markdown);
  if (!section) return result(["no `## Component Boundaries` section in this unit's design"]);
  const { rules } = parseRules(section);
  if (rules.length === 0) return result([]);
  const findings: string[] = [];
  const sources = new Map<string, string[]>();
  const budget = { left: MAX_FILES };
  for (const p of walk(root, budget)) {
    const stem = basename(p, extname(p));
    const list = sources.get(stem) ?? [];
    list.push(p);
    sources.set(stem, list);
  }
  const xml = resultFiles(root);
  for (const rule of rules) {
    const [clsRaw, method] = rule.ref.split("#");
    const cls = basename(clsRaw, extname(clsRaw));
    const files = sources.get(cls) ?? [];
    if (files.length === 0) {
      findings.push(`${rule.id}: no source file named ${cls}`);
      continue;
    }
    const texts = files.flatMap((f) => {
      try {
        return statSync(f).size <= MAX_BYTES ? [readFileSync(f, "utf-8")] : [];
      } catch {
        return [];
      }
    });
    if (method && !texts.some((t) => t.includes(method))) {
      findings.push(`${rule.id}: ${cls} has no ${method}`);
      continue;
    }
    if (!texts.some((t) => t.includes(rule.id) || (method !== undefined && t.includes(method)))) {
      findings.push(`${rule.id}: ${cls} does not mention the rule`);
      continue;
    }
    if (!method) continue;
    if (xml.length === 0) {
      findings.push(`${rule.id}: no test result files found, so the test was not shown to run`);
      continue;
    }
    const outcome = testOutcome(xml, cls, method);
    if (outcome === "absent") findings.push(`${rule.id}: ${cls}#${method} is not in the latest test results`);
    else if (outcome !== "passed") findings.push(`${rule.id}: ${cls}#${method} ${outcome} in the latest test results`);
  }
  return result(findings);
}

/** `.../<record>/construction/<unit>/<stage>/<file>` -> the unit's design file,
 * and the project root (the folder that holds `aidlc/`). */
export function locate(outputPath: string): { design: string; root: string } | null {
  const parts = outputPath.split(sep);
  const c = parts.lastIndexOf("construction");
  const a = parts.lastIndexOf("aidlc", c);
  if (c < 0 || a < 0 || c + 2 >= parts.length) return null;
  return {
    design: join(parts.slice(0, c + 2).join(sep) || sep, "nfr-design", "logical-components.md"),
    root: parts.slice(0, a).join(sep) || sep,
  };
}

export function main(argv: string[]): void {
  const flag = (n: string): string | undefined => {
    const i = argv.indexOf(n);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const outputPath = flag("--output-path");
  const stage = flag("--stage");
  if (!outputPath) {
    process.stderr.write("aidlc-sensor-boundary-evidence: --output-path is required\n");
    process.exit(1);
  }
  let r = result([]);
  if (stage === "nfr-design" && basename(outputPath) === "logical-components.md" && existsSync(outputPath)) {
    r = evaluateDesign(readFileSync(outputPath, "utf-8"));
  } else if (stage === "code-generation" && basename(outputPath) === "code-summary.md") {
    const where = locate(outputPath);
    r =
      where && existsSync(where.design)
        ? evaluateEvidence(readFileSync(where.design, "utf-8"), where.root)
        : result(["this unit has no logical-components.md to read the boundary rules from"]);
  }
  process.stdout.write(`${JSON.stringify(r)}\n`);
}

if (import.meta.main) main(process.argv.slice(2));
