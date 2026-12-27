# sdd-engineering run cost — 2026-12-27

Session: blog homepage, greenfield React + Vite + TypeScript.
Spec: `docs/specs/homepage/SPEC-blog-homepage-2026-12-27-1447.md`
Plan: `docs/plans/blog-homepage.md`

## Cost snapshot

| Agent | Tokens | % of total | Duration | Outcome |
|-------|--------|------------|----------|---------|
| sdd-engineering:implementer | 125,068 | 38% | 1,216s | 14/14 steps, 58 tests pass |
| architecture-review:architecture-reviewer | 59,967 | 18% | 126s | 0 CRITICAL · 3 MAJOR · 4 MINOR · 3 INFO |
| sdd-engineering:plan-verifier | 56,453 | 17% | 169s | 14/15 REQs full, 1 gap |
| sdd-engineering:implementation-planner (#2) | 31,779 | 10% | 189s | plan written |
| sdd-engineering:implementation-planner (#1, blocked) | 20,998 | 6% | 9s | **wasted** — `Status: draft` gate |
| sdd-engineering:spec-creator (#2) | 18,405 | 6% | 112s | spec written |
| sdd-engineering:spec-creator (#1) | 13,637 | 4% | 27s | **wasted** — wizard only, lost continuation |
| **Total** | **326,307** | **100%** | **~31 min** | |

Wasted tokens from re-spawns: **~35k (11% of total)**.
Duplicate prompt content across runs: **~1.2k input tokens**.
Parallel wall-clock savings: review pair overlapped for ~125s.

## Learning candidates

```
2026-12-27 · workflow · spec-creator writes Status: draft; planner refuses until Status: approved — flip before spawning the planner or waste ~21k tokens on a gate rejection · evidence: sdd-engineering:implementation-planner (#1)

2026-12-27 · tooling · agents return `agentId` + "use SendMessage with to: <id>" but SendMessage is not exposed in this harness — treat every agent as single-shot and re-spawn with full context · evidence: spec-creator #1 → #2 re-spawn

2026-12-27 · testing · plan-verifier counts a test as "coverage" if it passes and sits in the expected file; it does not read the test to check whether it actually exercises the production module — tautological tests slip past it · evidence: loadPosts.test.ts caught by architecture-reviewer, not plan-verifier

2026-12-27 · prompt-engineering · implementer skipped two ACs that appeared verbatim in a step's test list (AC-16 "clear keyword", EC-1 "one post featured"); need explicit "each listed AC must have a 1:1 it() block" rule in the implementer prompt or plan template · evidence: sdd-engineering:implementer vs HomePage.test.tsx

2026-12-27 · architecture · for frontend-only diffs, architecture-reviewer's default rules (Fastify/Drizzle/serializer) do not apply — prompt must explicitly scope reviewer to frontend concerns or you get noise/misses · evidence: this session's reviewer prompt
```

## Recommendations ranked by impact

- **[HIGH]** Pre-flight the `Status: approved` check in parent before spawning planner → saves ~21k tokens per gate rejection.
- **[HIGH]** Teach implementer that each listed AC/EC needs a 1:1 `it()` block (currently treated as guidance).
- **[HIGH]** Teach plan-verifier to spot-check at least one test file per module for tautology.
- **[MEDIUM]** Agents should qualify the `SendMessage` continuation hint with "if available".
- **[MEDIUM]** Planner gate-rejection message should include the exact fix command.
- **[LOW]** Compute diff range once in parent; embed as shared block in both reviewer prompts.
