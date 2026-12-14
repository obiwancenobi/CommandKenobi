---
description: Open a PR, answer every review comment, then ask before the merge
agent: build
---

Open a pull request for the current work, push it, watch it, and answer every reviewer comment with a fix or a reason. When the PR is green, ask the user whether to merge it yourself or leave the merge to them. Run autonomously until then. Stop early only for a real blocker: a conflict you cannot resolve, a failing check whose fix is ambiguous, or feedback that needs a human decision.

Optional extra context from the user: $ARGUMENTS

## Pre-flight Checks

Run every shell command below in the project shell.

### Step 0 — Read the project rules first

Project rules beat every default in this file. Before any git command, read what exists of:

- `CLAUDE.md`, `AGENTS.md`, `.kilocode/rules/`, `.cursor/rules/`, `CONTRIBUTING.md` (repo root, plus any user-level rules or memory your tool loads)
- `.github/pull_request_template.md` and `.github/PULL_REQUEST_TEMPLATE/`
- Branch protection, if readable: `gh api repos/{owner}/{repo}/branches/<base>/protection`

Write down the answers to these before continuing. Where the project is silent, use the default.

| Question | Default when the project has no rule |
|---|---|
| Base branch for PRs | `develop` if that branch exists on the remote, else the repo default branch |
| Working branch name | `<type>/<short-slug>`, type from the change (feat, fix, chore, docs, refactor, test) |
| Commit message format | Conventional Commits |
| PR title and body | Title = commit subject. Body = the PR template if one exists, else Summary / Changes / Test Plan |
| Commit or PR attribution lines | None, unless your tool or the project requires them |
| Pre-push verification (lint, analyze, tests) | Run whatever the project documents; if nothing is documented, run nothing extra |
| Which checks are non-blocking | None: treat every check as blocking |
| Merge method | `--merge` (a merge commit). Never squash unless a project rule explicitly says so |
| Remote branch after merge | Keep it |
| Local branch after merge | Keep it, stay on it |

A rule may depend on the branches involved (for example "release PRs into `main` use a merge commit, never squash"). Apply the rule that matches this PR's head and base.

### Step 1 — Assess state

- `git status`, `git branch --show-current`, `git remote get-url origin`, `gh auth status`.
- No remote, or `gh` not authenticated: stop and tell the user what to run.
- Find an existing PR for this branch: `gh pr view --json number,url,state,baseRefName`. If one is open, reuse it and skip to Step 4.

## Workflow

### Step 2 — Branch, commit, push

- On a protected branch (`main`, `master`, `develop`, `release/*`, or anything the project protects): create a working branch from the current work, named per the rule from Step 0. Never commit to a protected branch.
- If there are uncommitted changes: stage the real source changes only. Leave out build output, binaries, secrets (`.env`, credentials), and editor junk. Look at untracked files before staging them.
- Run the pre-push verification from Step 0. If it fails, fix it or stop and report; do not push a known-red branch.
- Commit in the project's format. Push with `git push -u origin <branch>`.
- If the branch is behind the base and the project wants branches current, update it the way the project says (merge or rebase). Without a rule, merge the base in; never rebase commits that are already pushed.

### Step 3 — Open the PR

- `gh pr create --base <base> --title "<title>" --body-file -` with the body on stdin.
- The body states what changed, why, and exactly what verification you ran. Mark anything not verified as not verified.
- Report the PR URL to the user straight away.

### Step 4 — Watch

Repeat until the PR is green (definition below) or you hit a stop condition.

1. Checks: `gh pr checks <#>`. While checks run, wait with `gh pr checks <#> --watch --interval 30`, or poll about every 30 seconds if `--watch` is unavailable. Do not busy-loop.
2. State: `gh pr view <#> --json mergeable,mergeStateStatus,reviewDecision,statusCheckRollup`.
3. Feedback, all three kinds, every round:
   - Inline review threads (GraphQL, gives thread ids and resolved state):
     `gh api graphql -f query='query($o:String!,$r:String!,$n:Int!){repository(owner:$o,name:$r){pullRequest(number:$n){reviewThreads(first:100){nodes{id isResolved isOutdated comments(first:50){nodes{databaseId author{login} body path line}}}}}}}' -f o=<owner> -f r=<repo> -F n=<#>`
   - Review summaries: `gh api repos/{owner}/{repo}/pulls/<#>/reviews`
   - Conversation comments: `gh api repos/{owner}/{repo}/issues/<#>/comments`
4. Keep a list of comment ids you have already handled, so each one is answered exactly once.

Reviewers arrive late. After checks finish, keep watching until two polls in a row, at least 60 seconds apart, show no new comment and no review still running. If the project names a reviewer bot, wait for its review or its check to finish.

### Step 5 — Answer every comment

Every reviewer comment gets a reply. None is left silent. Handle them one at a time:

1. Read the comment, then read the code it points at. Check the claim against the code before believing it; reviewers, bots especially, are sometimes wrong.
2. Decide:
   - **Valid** (bug, security, data loss, broken behaviour, a project rule broken, or a clear improvement inside this PR's scope): fix it. Add or update a test when the fix changes behaviour.
   - **Not applying** (wrong on the facts, out of scope, pure taste that contradicts project conventions, or it would break something): do not apply it.
   - **Needs a human decision** (product behaviour, a trade-off the code cannot settle, or a human reviewer you disagree with): ask the user, then continue with the other comments meanwhile.
3. After the fixes for a round: run the pre-push verification, commit, push to the same branch.
4. Reply on the comment itself:
   - Fixed: what changed, plus the commit SHA.
   - Not applied: the reason in one or two sentences. Be specific and polite; no "good catch" filler.
   - Inline thread reply: `gh api repos/{owner}/{repo}/pulls/<#>/comments/<comment_id>/replies -f body="..."`
   - Conversation comment or review summary: `gh pr comment <#> --body "..."`, quoting the point you answer.
5. Resolve each handled inline thread: `gh api graphql -f query='mutation($id:ID!){resolveReviewThread(input:{threadId:$id}){thread{isResolved}}}' -f id=<thread_id>`. Leave a thread open only when it waits on the user's decision.
6. A summary comment with nothing actionable ("no major issues", a walkthrough) needs no reply. Note it in your final report instead.

Failing checks get the same loop: read the log (`gh run view <run_id> --log-failed`), fix the cause, commit, push. Do not rerun a check hoping it turns green unless the failure is clearly a flake or the project says that check is non-blocking.

Loop guards:

- A bot that re-reviews every push: after three rounds with the same bot, fix only what is still valid, decline the rest with a reason, and stop chasing it.
- A bot review stuck on "Changes requested" after all its threads are resolved may be dismissed: `gh api -X PUT repos/{owner}/{repo}/pulls/<#>/reviews/<review_id>/dismissals -f message="Addressed or declined with rationale in the threads" -f event="DISMISS"`. Never dismiss a human's review.
- Stop condition: 30 minutes with a check still pending or no progress. Report the state and stop.

### Step 6 — Green means ask, not merge

The PR is green when all of these hold:

- Every blocking check passed (non-blocking ones per Step 0 are reported, not waited on).
- Every review comment has a reply, and every inline thread is resolved or explicitly waiting on the user.
- `reviewDecision` is not `CHANGES_REQUESTED`.
- `mergeable` is `MERGEABLE` with no conflicts.

When green, report in a few lines: the PR URL, checks, how many comments were fixed and how many declined (with the declined reasons), and anything you could not verify. Then ask exactly this and wait.

Use question tool to ask user:
- question: "PR is green. How do you want to merge?"
- header: "Merge"
- options:
  - label: "Auto merge"
    description: "I merge it now (<merge method from Step 0>) and clean up the branches per the project rules"
  - label: "Manual merge"
    description: "You merge it yourself; I stop here"
  - label: "Keep watching"
    description: "Wait for more reviews before deciding"

Never merge before the user answers. A green PR is not permission. The only exception: the user already said `auto` or `manual` when starting; then act on that without asking.

### Step 7 — Merge and branch cleanup

**Auto merge**

1. Re-check that the PR is still green. If something changed since the question, go back to Step 4.
2. Merge with the method from Step 0: `gh pr merge <#> --merge` by default. Use `--squash` or `--rebase` only when a project rule explicitly names it. Add `--delete-branch` only if the project rule says the remote branch is deleted after merge.
3. Confirm: `gh pr view <#> --json state,mergeCommit` shows `MERGED`.
4. Local branches, per the project rule. Typical rule: switch to the base branch, `git pull --ff-only`, delete the merged local branch. Without a rule, change nothing locally.
5. Report the PR URL, the merge commit on the base branch, and what happened to the remote and local branches.

**Manual merge**

Stop. Say which merge method and which branch cleanup the project rules expect, so the user can follow them.

## Error Handling

- **gh not installed or not authenticated**: "GitHub CLI required. Install it from https://cli.github.com and run 'gh auth login'." Stop.
- **No remote configured**: "No remote configured. Add a remote with: git remote add origin <url>". Stop.
- **Nothing to ship**: If there are no changes, no unpushed commits, and no open PR, say so and stop.
- **Merge conflict you cannot resolve**: Report the conflicting files and stop for a human decision.
- **Push rejected**: Never force-push over commits you did not make. Report and stop.

## Rules

- Project rules first; this file only fills the gaps.
- Never merge without the user's answer from Step 6.
- Never merge with a failing blocking check, an unanswered comment, or an unresolved blocking review.
- Never force-push over commits you did not make, and never rewrite pushed history unless the project rule demands it.
- Never push to a protected branch or bypass branch protection.
- Never dismiss or resolve a human reviewer's thread you did not actually address.
- Never delete a branch unless the project rule says so.
- Report honestly: failed checks, skipped steps, and unverified claims are stated as such.
