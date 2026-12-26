---
name: handoff
description: End-of-session ritual for this repo — verify, make sure the final review ran, update PROGRESS and DECISIONS, commit, push, open the session's pull request, brief the human, run /code-review on the PR and report CI. Run when a session's work is done.
disable-model-invocation: true
argument-hint: "[notes]"
allowed-tools: Bash(pnpm verify) Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git add *) Bash(git commit *) Bash(gh pr view *) Bash(gh pr checks *)
---

# Handoff

Do these steps in order. If a step fails, stop and report instead of improvising. This replaces `superpowers:finishing-a-development-branch`: never merge locally.

**Branch.** Any branch except `main` gets its own PR into `main` (`s<nn>-<slug>` for a planned session, else `fix-…`, `chore-…` or another short name). On `main`, or in a cloud session still on its own `claude/…` branch, stop and ask me which branch to use. In a cloud session (`CLAUDE_CODE_REMOTE` is `true`), GitHub calls go through a proxy: if a `gh` command is refused, use the built-in GitHub tools or the REST fallback the error names (`gh api repos/{owner}/{repo}/…`).

1. **Verify.** Run `pnpm verify` (on my laptop, its variant from CLAUDE.md). If it fails, fix it within this session's scope or stop and report. Never weaken a test to get to green.
2. **Final review.** If the `reviewer` agent ran in this session as the final whole-branch review of subagent-driven development, and only its own fix wave and scoped re-review followed, use its report. Otherwise run it now, with the session ID and the acceptance criteria from `docs/SESSIONS.md` (without a session ID: the agreed change from the template prompt or PR body and its checks, and say there is no session section): on a Review fixes handoff, over `git diff @{upstream}`; otherwise over everything since the branch left `main` (`git diff $(git merge-base origin/main HEAD)`, plus untracked files from `git status`). Fix every in-scope Critical and Important finding; for any you leave, say why.
3. **Re-verify** if anything changed.
4. **`docs/PROGRESS.md`.** Rewrite "Current state": last session, branch and PR, what is live and what waits for a deploy, what comes next, and anything the next session must know. Every session loads it, so keep it under about 3,500 characters: state only, no how-it-works notes. Those go in `docs/app-notes.md`, `docs/DEPLOY.md`, `docs/store/release.md` or `docs/SECURITY-CHECKS.md`. Update Known issues and Parking lot (include new `shortcut:` comments worth tracking), and delete what is done: there is no session log, the PR is the record.
5. **`docs/DECISIONS.md`.** Add this session's decisions under their topic (highest number so far + 1, date, decision, why, what was turned down). When one changes an older decision, edit the older entry instead. Skip if there were none.
6. **CLAUDE.md.** If you learned something *every* future session needs (a command, a gotcha), show me the exact edit and wait for my OK. Area-specific knowledge belongs in `docs/` or `.claude/rules/`. Keep CLAUDE.md short: for a line you add, look for one to remove.
7. **Commit** with Conventional Commit message(s), including the session's spec and plan under `docs/superpowers/`, if it has them. Delete specs and plans there that belong to sessions already merged (D-097).
8. **Push:** `git push -u origin HEAD`. If there's no `origin` remote, or `gh pr view` says you aren't logged in, stop and tell me.
9. **Pull request.** If `gh pr view` finds none, create it (`gh pr create --base main`, not a draft) titled `S<nn> — <session name>`, with the session goal and acceptance criteria from `docs/SESSIONS.md` as a checklist and links to the spec and plan (as commit permalinks: a later session deletes the files). On a branch without a session ID (`fix-…`, `chore-…`, docs), title it after the change and put the problem and how it was verified in the body. If the PR exists (review fixes), leave its body and continue.
10. **Briefing.** Write it in exactly this shape, and post it as a comment headed `S<nn> — <session name>: handoff`, or `<branch>: handoff` without a session ID (`gh pr comment --body-file -`):
    - **Done** — 3–6 bullets, user-visible changes first
    - **Decisions** — key choices and why
    - **Read these** — 3–7 files in reading order, one line each on why it matters (core logic over boilerplate)
    - **Try it** — exact commands to see it working
    - **Review** — the final review's verdict, what was fixed, what was deliberately left
    - **Rulings** — every `Ruling:` from subagent-driven development's "Rulings I made" list, one line each with its cost if wrong, or "none"
    - **Shortcuts** — new `shortcut:` comments (file:line, one line each), or "none"
    - **Open questions / risks**
    - **Next** — what comes next (a session ID or a template), and any change you suggest to its prompt in `docs/SESSIONS.md`
11. **PR review.** Run the built-in `/code-review high <PR number> --comment`, so its findings land as inline PR comments. Skip it when this handoff only pushed fixes for an earlier `/code-review` of the same PR.
12. **CI.** Run `gh pr checks --watch` with a Bash timeout of about 6 minutes (or as a background command). If it reports no checks yet, run it once more.
13. **Reply** with the briefing, the PR link, the number of `/code-review` findings, and the CI result: passed, failed (name the failing check), or still running.

My notes: $ARGUMENTS
