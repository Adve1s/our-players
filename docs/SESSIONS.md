# Sessions

How a Claude Code session runs here, the one planned session left (S15), and prompts to paste for everything else. Finished sessions are in git history and their pull requests.

## Running a session

1. Start on an up-to-date `main` (`git switch main && git pull --ff-only`), in **auto** mode (D-094).
2. Set the effort (`/effort medium` or `/effort high`); a typed level stays for later sessions.
3. Paste the prompt. A planned session then goes: design → you approve → plan → you approve → build. Push back on the design and the plan: it's the cheapest moment to change direction. Building runs without pausing; press `Esc` when it heads somewhere wrong.
4. When Claude says it's ready, run **`/handoff`**. Read the briefing's files and the review comments on the pull request. For findings you accept, use the "Review fixes" template on the same branch, then `/handoff` again.
5. When CI is green, merge with **Create a merge commit**, and start the next session fresh.

**Size.** One reviewable change, usually a few hundred to 1,500 changed lines. At about 200K tokens of context, stop at a task boundary without `/handoff` and continue with the "Resume" template on the same machine: superpowers' ledger under `.superpowers/sdd/` isn't in git.

**In the cloud.** Start at claude.ai/code (branch `main`, Auto) or with `claude --cloud "<prompt>"`; `claude --teleport` brings the branch and the conversation to your terminal, but not the ledger, so let a plan finish first. Cloud machines run Ubuntu with Node 22 and can't reach the NHL and ESPN APIs or context7, so live checks stay on your machine.

## Rules for a planned session

For Claude: these override the superpowers skills. Read them before the first skill and again after a compaction.

- The session's section below is the contract: scope, out of scope and acceptance criteria. It is already reviewed, so ask only about real gaps.
- Flow: `superpowers:brainstorming` → `superpowers:writing-plans` → `superpowers:subagent-driven-development` → I run `/handoff`. No code before I approve the design and the plan.
- Read the `.claude/rules/` files (adapters, mobile, tests) of the areas you'll touch before brainstorming; they load by themselves only when a matching file is touched.
- Specs and plans go to `docs/superpowers/specs/` and `docs/superpowers/plans/`, named `YYYY-MM-DD-<session-id>-<slug>.md` and committed. Keep the design short; it quotes the acceptance criteria and out-of-scope list verbatim, and the plan's Global Constraints copy them.
- My steps (criteria marked "run by you" or "run with you", console work) never go in the plan. After the final review, walk me through them one at a time; those that come after `/handoff` or the merge go in the briefing's Next.
- Every superpowers helper agent runs with `model: opus`; fix rounds 4 and 5 still get a fresh implementer. The final whole-branch review goes to the project's `reviewer` agent, with the ledger's path.
- `pnpm verify` is green before each commit, except a red-phase `test:` commit the plan asks for: there only the new tests may fail, and only on "not implemented".
- Ponytail stays at `full`: `ultra` challenges requirements, and here the criteria are the contract. LSP diagnostics are hints; `pnpm verify` decides.
- While a plan runs, superpowers' four stops apply plus one: a red-phase test or a fixture looks wrong. Everything else becomes a `Ruling:` line in the ledger, and its five-round fix loop replaces CLAUDE.md's "fails twice".

## S15 — Production access + runbook

**When:** you start it once 12+ testers have been opted in for 14 continuous days.

**Goal:** the production-access answers and the runbook are ready and merged. After the merge you apply and, once approved, release the app publicly, with no PR waiting for Google.

Branch `s15-launch`, medium effort, on your machine.

**In scope**
- Draft the production-access answers (`docs/store/production-access.md`) from your private tester notes, with no tester names or emails (the repo is public).
- Fix tester-reported issues first, each in its own bug-fix session (template below).
- Check `docs/store/play-requirements.md` against Google's current rules.
- `docs/SECURITY-CHECKS.md` re-run before the production release; results in the pull request (VISION §12).
- `docs/RUNBOOK.md`: upstream breakage (detect via the staleness alert and `job_runs` → record a fresh fixture → red test → fix the adapter), season rollover, adding a nationality override, adding a league (checklist), switching NHL to the ESPN backup.

**Acceptance criteria**
1. Answers saved in `docs/store/production-access.md`.
2. `RUNBOOK.md` covers the five scenarios.
3. Security re-run results in the pull request (run with you).
4. `pnpm verify` green.

**After merging, you (with Claude):** submit the application; Google says review usually takes seven days or less. If it asks for more testing, carry on adding testers. Once it's approved, release to production. Afterwards, one more `/walkthrough the whole system end to end` for yourself.

```text
Session S15 — Production access + runbook. Create branch `s15-launch` from the latest `main`.

Read docs/PROGRESS.md, docs/SESSIONS.md (the rules, and §S15 as the contract), docs/VISION.md §11, and docs/store/. First run the tests.

Brainstorm with §S15 as the spec. The design must cover: the production-access answers based on our real closed test (ask me for tester feedback and numbers); the RUNBOOK.md outline per scenario, grounded in how the code actually works (cite files).

Then plan and write them. Then tell me it's ready for /handoff. After I've merged, walk me through the application and release steps.
```

## Templates

They skip the design doc and plan. A Small change is brainstorming's "quick, clear task": just do it. The others are its "small change" size: agree the change in chat first. Effort: high for Bug fix, Upstream API changed and Docs review, the session's own level for Resume, medium for the rest.

**Branches.** A template that changes code runs on its own branch: start the prompt with "Create branch `fix-<slug>` from the latest `main`." — `/handoff` then opens a pull request for it. Review fixes are the exception: they go on the PR's existing branch.

**Review fixes** (after `/code-review` commented on a PR):
```text
Address the /code-review comments on PR #<number> (branch `<branch>`; switch to it if needed).

Read docs/PROGRESS.md and the PR's review comments (`gh pr view <number> --comments`, `gh api repos/{owner}/{repo}/pulls/<number>/comments`). Use superpowers:receiving-code-review. My decisions:
- <comment or file:line>: accept
- <comment or file:line>: reject — <why>
- <comment or file:line>: defer
<one line per finding>

For each accepted finding: the smallest fix plus the test that proves it, red/green. Leave rejected findings alone and reply on their comment with my reason; move deferred ones to the PROGRESS.md parking lot. When `pnpm verify` is green, tell me it's ready for /handoff.
```

**Bug fix:**
```text
Bug: <symptom in one sentence>.
Where/when: <screen, game day, player, request URL, log line, screenshot>.
Expected: <what should happen>.

Create branch `fix-<slug>` from the latest `main`. First run the tests. Use superpowers:systematic-debugging to find the root cause, then show me: a failing test that reproduces the bug, the fix, and what else might be affected. Fix the cause, not the symptom. After I approve: red/green, then tell me it's ready for /handoff.
```

**Upstream API changed** (local — cloud sessions can't reach the upstream APIs):
```text
The <nhl|espn-nba> adapter broke. Evidence: <job_runs error / failing endpoint / log line>.

Create branch `fix-<source>-<slug>` from the latest `main`. First run the tests. Record a fresh fixture for the failing endpoint with `pnpm fixtures:record … --as <id>-<YYYY-MM-DD>` and show me how its shape differs from the existing fixture. Keep the old fixture; the new one becomes an extra test case. Propose the adapter change and wait for my OK. Then red/green, and tell me it's ready for /handoff.
```

**Small change** (no brainstorm or plan):
```text
Small change: <one sentence>. Create branch `chore-<slug>` from the latest `main`, skip brainstorming and planning, run the affected tests and `pnpm verify`, then tell me it's ready for /handoff.
```

**Resume an interrupted session:**
```text
Continue session S<nn> on branch `<branch>`. Read docs/PROGRESS.md, docs/SESSIONS.md, `git status` and `git log --oneline -10`. Re-invoke superpowers:subagent-driven-development on docs/superpowers/plans/<plan file>; it resumes from its ledger under .superpowers/sdd/. Before dispatching anything, tell me where we stand against the plan and each acceptance criterion in §S<nn>.
```

**Explore an idea** (no code changes):
```text
I'm considering <idea>. Don't change code. Use superpowers:brainstorming to interview me — technical approach, UX, edge cases, trade-offs; skip obvious questions. Instead of a design doc, draft a new session section for docs/SESSIONS.md (goal, in scope, out of scope, acceptance criteria, prompt) for me to review.
```

**Docs review** (fresh session at high effort, in plan mode — `Shift+Tab` before pasting — after you or Claude change VISION.md, SESSIONS.md or the Claude Code setup substantially):
```text
Review the docs changed since <commit or "the last docs review">: <files>. You haven't seen how they were written. Don't change files yet. Present findings as the plan, in a table: ID, severity, file and section, issue, suggested edit. Look for contradictions with the rest of docs/, CLAUDE.md and the installed plugins' behavior, gaps, ambiguous instructions, scope creep, and acceptance criteria that can't be checked. Skip style nits. I'll reply with a decision for each finding; then apply the accepted ones and tell me it's ready for /handoff.
```
