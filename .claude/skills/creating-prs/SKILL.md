---
name: creating-prs
description: >-
  Verify quality gates, push the branch, open a PR with a Conventional Commit
  title and body from commit history, then report its state and merge only on
  the user's yes. Use for /creating-prs, "open a PR", "create a pull request", "ship
  this for review", "get this merged", or after finishing a fix. Requires gh
  CLI auth.
allowed-tools: Bash(git status --porcelain) Bash(git fetch origin) Bash(git log origin/main..HEAD --oneline) Bash(gh pr view *)
---

# creating-prs

Takes a branch with committed work from "ready" to "opened, gated and
reported to the user, who decides the merge". Assumes `starting-work` already put you
on the right branch.

## Steps

### 1 — Preflight

Confirm you're not on `main` and the tree is clean (`git status --porcelain`
empty, or everything intentionally staged). If dirty, resolve before
continuing — an uncommitted file left behind silently ships in the next
commit on this branch.

### 2 — Resync with `origin/main`

```bash
git fetch origin
git rebase origin/main
```

A branch that has drifted from `main` over a long session risks a conflict
surfacing at merge time instead of now, when it's cheaper to resolve.

### 3 — Run the full quality gate

Run every command marked **check** in the Commands table of
`.claude/CLAUDE.md`; together they reproduce the `verify` workflow's lanes:

```bash
node --test --experimental-test-coverage --test-coverage-include='bin/**' --test-coverage-lines=80 --test-coverage-branches=80 --test-coverage-functions=80 "tests/*.test.mjs"
node bin/check.mjs
tools/dev/node_modules/.bin/eslint -c tools/dev/eslint.config.mjs .
node --test "tests/property/*.property.test.js"
shellcheck bin/*.sh
jq empty $(git ls-files '*.json')
claude plugin validate --strict .
node bin/check-catalog.mjs
```

Run `bin/smoke-install.sh` too when the catalog or a source changed: it
clones every pinned plugin. ESLint and the property tests need their
`npm ci` first (see "Environment setup" in `.claude/CLAUDE.md`). Fix
everything these report before pushing — a red check becomes a red CI run and
a round-trip that costs more than fixing it now.

### 4 — Pre-push review (optional but recommended)

For anything beyond a trivial change, dispatch `code-reviewer` (and
`silent-failure-hunter` if the diff has error-handling paths) before pushing.
Give them the range `origin/main...HEAD`: the work is committed by now, so a
plain `git diff` is empty. Catching a Must-fix here is strictly cheaper than catching
it after a human reviewer has already looked.

### 5 — Push

```bash
git push -u origin <branch>
```

Never `git push --force` a shared branch — if history was rewritten
(a rebase), use `--force-with-lease` and only when you're certain no one
else has pushed to this branch.

### 6 — Gather commits since `main`

```bash
git log origin/main..HEAD --oneline
```

This is the raw material for the PR title and body — read every commit
message, don't just count them.

### 7 — Title

A Conventional Commit–shaped title summarizing the PR as a whole (not just
the first commit): `<type>: <subject>`, same rules as an individual commit
subject (imperative, ≤70 chars, lowercase after the colon). If the PR
contains a `feat!:` commit, the title carries `!` too.

### 8 — Body

Structure:

```
## Summary
<1-3 sentences: what this PR does and why>

## Changes
- <bullet per meaningfully distinct change, not per commit>

## Catalog impact
<one sentence: which pins, descriptions or listed plugins changed, or "none">

## Test plan
<how this was verified: the commands above passing, plus anything manual>
```

### 9 — Submit

```bash
gh pr create --title "<title>" --body "$(cat <<'EOF'
<body>
EOF
)"
```

### 10 — Confirm mergeability

```bash
gh pr view --json mergeable,mergeStateStatus
```

If `mergeable: "CONFLICTING"`, resolve the conflict before proceeding to the
next step.

### 11 — Report, and let the user decide the merge

**Never merge a PR or arm auto-merge without the user's explicit yes for that
PR**, however small the change is: a merge to `main` reaches plugin users at
once. Report the PR URL, the state of its checks and what the change does,
then ask.

On a yes, run `gh pr merge <number> --auto`. The merge queue takes the PR when
its required checks pass and squashes it into one commit titled by the PR's
title. `finishing-work` picks up once it has merged.

## Notes

- Use the `gh` CLI for every GitHub operation in this skill (issue/PR reads,
  mutations, checks) rather than the raw REST API.
- If the project has a PR template (`.github/pull_request_template.md`),
  read it first and follow its structure instead of the generic shape above.
