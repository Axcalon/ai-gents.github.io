# Agent instructions

## Branch hygiene

- **Use `main` as the base for agent changes.** Respect reviews, checks, and branch protection.
- **Create only needed branches.** Check `git status` and worktrees first. Use one short-lived branch per change, reuse it for revisions, and preserve others' work. Avoid speculative or duplicate branches.
- **Clean up after a verified merge.** Confirm the changes landed, including after squash/rebase, and that no open PR or unmerged work needs the branch. Delete only your completed task's remote/local branch and worktree; prune stale refs. Never delete default, protected, shared, or unrelated branches.
- **Leave a clean environment.** Check for leftover branches, worktrees, and uncommitted changes. Clean up safely or explain what must remain; never merge or delete when authorization or safety is uncertain.

## Agent prompts

- **Keep agent identities platform-neutral.** Model-facing instructions must describe only the agent's task, scope, tools and output; never tell an agent that it belongs to, works for, or represents Naxus, AI-Gents or any other company, product or platform. Apply this to system/user prompts, shared fragments, injected guidance and launcher-built text, and review the final rendered prompt. Keep names only when needed to use a tool, locate a resource or describe the target; they must not imply agent affiliation.

## PR and Orca worktree lifecycle

- **Main-only pull requests.** All agents must open pull requests against `main` and use a separate branch for changes. Make all changes to `main` through a pull request.
- **Final quality review.** The [Final quality PR agent](.github/workflows/pr-review.yml) reviews every PR, alone merges into `main`, and explains each merge or close in a PR comment. Watch each PR you open until it is merged or closed and start dependent work only after the merge; a close usually needs rework: fix what its comment names, push, and reopen the PR.
- Deliver the pull request URL for each requested change. A draft PR is fine while work continues.
- **Keep every PR complete and scoped.** Include all changes needed to fulfill the requested task (including required tests and documentation) in that PR; do not leave necessary changes only in a local edit, another branch, or a worktree. Before opening or updating the PR, review its diff against the default branch and discard unrelated or unnecessary changes introduced by this task from both the PR and the local task branch/worktree; do not leave stray task edits or commits behind. Preserve other people's or pre-existing work, and report uncertain ownership instead of discarding it.
- If a task will not produce a PR, safely remove only its own task branch (local and remote) and Orca/git worktree after preserving valuable or uncommitted work. Do not leave abandoned branches or worktrees. If cleanup would risk data loss or affect someone else's work, report the blocker rather than deleting it or claiming completion.
- Keep the branch and worktree while its PR is open. After verifying the PR is merged, delete its task branch (remote and local) and Orca/git worktree and verify cleanup. Never delete default, protected, shared, unrelated, or dirty branches/worktrees; respect reviews, required checks, and branch protection.

## Pull request rationale and solution quality

- Before creating or updating any PR, investigate the problem and compare credible options. Implement the best-supported option for this repository, not merely the first one that works: prefer the simplest coherent, well-organized approach that fixes the root cause while being efficient/optimized for the actual workload, maintainable, and resilient to failures and edge cases. Validate tradeoffs with appropriate tests or measurements; do not invent performance or superiority claims.
- Every open PR, including drafts, must have a detailed, current description: why the change was needed; the problem and expected fix/outcome; how the solution works; alternatives considered; why the chosen fix is the simplest, best-organized, most efficient/optimized, and most resilient reasonable option for this context; evidence and verification; remaining risks and tradeoffs. Keep the description synchronized with changes to the PR, and fill in missing rationale when taking over an existing open PR. Do not leave empty or placeholder descriptions.
- If the best option is unclear, investigate further or explicitly describe the uncertainty and tradeoffs instead of claiming unsupported certainty.
