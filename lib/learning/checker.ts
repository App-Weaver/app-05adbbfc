import type { CheckResult, ExerciseCheck } from "./types";

/**
 * Removes C# comments while leaving string and char literals intact, and
 * reports whether (), [] and {} are balanced outside of literals.
 */
export function analyzeCSharp(source: string): { code: string; balanced: boolean } {
  let out = "";
  const stack: string[] = [];
  let balanced = true;
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  let i = 0;
  const n = source.length;
  while (i < n) {
    const c = source[i];
    const next = source[i + 1];
    if (c === "/" && next === "/") {
      while (i < n && source[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && next === "*") {
      const end = source.indexOf("*/", i + 2);
      i = end === -1 ? n : end + 2;
      out += " ";
      continue;
    }
    const verbatim = (c === "@" && (next === '"' || (next === "$" && source[i + 2] === '"'))) ||
      (c === "$" && next === "@" && source[i + 2] === '"');
    if (verbatim) {
      const start = i;
      i = source.indexOf('"', i) + 1;
      while (i < n) {
        if (source[i] === '"' && source[i + 1] === '"') i += 2;
        else if (source[i] === '"') { i++; break; }
        else i++;
      }
      out += source.slice(start, i);
      continue;
    }
    if (c === '"' || c === "'" || (c === "$" && next === '"')) {
      const start = i;
      const quote = c === "$" ? '"' : c;
      i += c === "$" ? 2 : 1;
      while (i < n && source[i] !== quote && source[i] !== "\n") {
        if (source[i] === "\\") i++;
        i++;
      }
      i++;
      out += source.slice(start, Math.min(i, n));
      continue;
    }
    if (c === "(" || c === "[" || c === "{") stack.push(c);
    else if (c in pairs) {
      if (stack.pop() !== pairs[c]) balanced = false;
    }
    out += c;
    i++;
  }
  return { code: out, balanced: balanced && stack.length === 0 };
}

export function checkExercise(source: string, checks: ExerciseCheck[]): { passed: boolean; results: CheckResult[] } {
  const { code, balanced } = analyzeCSharp(source);
  const results: CheckResult[] = [
    {
      label: "Code is non-empty and brackets are balanced",
      passed: code.trim().length > 0 && balanced,
      hint: "Every (, [ and { needs a matching closing character.",
    },
  ];
  for (const check of checks) {
    let matched = false;
    try {
      matched = new RegExp(check.pattern, check.flags ?? "").test(code);
    } catch {
      matched = false;
    }
    results.push({ label: check.label, passed: check.forbid ? !matched : matched, hint: check.hint });
  }
  return { passed: results.every((r) => r.passed), results };
}
