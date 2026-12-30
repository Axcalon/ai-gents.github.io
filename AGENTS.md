# Agent instructions

## Documentation map

[README.md](README.md#current-landing-and-access-requests) owns page behavior. Verify build scripts in [package.json](package.json) and publishing in [nextjs.yml](.github/workflows/nextjs.yml). Keep the page map current when a route changes.

Keep setup and validation steps in README.md. Keep AGENTS.md focused on mandatory rules and task links. Read the relevant section first. Verify facts against code or workflows, update the owner in the same PR and link it elsewhere. Remove stale references and check paths and heading anchors after moves.

## Agent prompts

Keep model-facing identities platform-neutral across prompts, fragments and injected text. Check the rendered result. Include only task, scope, tools and output. Name resources, targets or tools only when necessary. Never imply company or platform affiliation.

## PR and Orca worktree lifecycle

Check status and worktrees. Reuse one task branch from `main` per change. Change `main` by PR only. Review the full diff, include required tests and docs, remove only your stray edits and return the PR URL. Respect checks, reviews and branch protection.

Keep open PR worktrees and branches. Verify merge (including squash/rebase) or preserve work if no PR. Check remaining PRs and unmerged work before deleting only this task’s clean local/remote branches and Git/Orca worktree. Prune stale refs and verify cleanup. Protect default, shared, protected, dirty or unrelated work. Report uncertainty before merging or deleting.

## Pull request rationale and solution quality

Compare alternatives before opening or updating a PR. Keep descriptions current, including drafts and inherited PRs. Explain the problem, expected result, implementation and why this root fix is simplest to maintain. Cover alternatives, workload efficiency, failure handling, verification, risks and tradeoffs. Test claims or state uncertainty.
