# Architecture

`m3l-plugins` is a catalog, not a program. Its one product is `.claude-plugin/marketplace.json`: a list of plugins, each pinned to a release tag and the commit that tag resolves to. Everything else here exists to keep those pins true.

## The catalog

Each entry has a `name`, a `description`, a `homepage`, a `source` and a `metadata.m3l.tagPattern`. The `source` is a full `https://github.com/` URL with a `ref` (a release tag) and a `sha` (the full 40-character commit). An entry never carries a `version`: the plugin's own `plugin.json` owns it.

```text
 Claude Code user                 this repository                    plugin repository
 ----------------                 ---------------                    -----------------
 plugin marketplace add  ====>  marketplace.json  == ref + sha ==>  tag, then its commit
 plugin install          <====  (the catalog)     <== plugin.json ==  .claude-plugin/
```

Claude Code reads the catalog, then clones the pinned commit of the plugin. A pull request here is the only way a new plugin version reaches users.

## Scripts in `bin/`

| Script | What it does | Reads the network? |
| --- | --- | --- |
| `check-catalog.mjs` | Fails unless every pin is a release tag of a `monte3l` repository, its `sha` is what the tag resolves to, `description` equals the pinned `plugin.json`'s, and the README table has a row | Yes: `git ls-remote` and `raw.githubusercontent.com` |
| `bump-pins.mjs` | `--check` reports a pin older than the newest release tag. `--apply` rewrites `ref`, `sha` and `description` | Yes: `git ls-remote` |
| `bump-for-release.mjs` | Run by the `Pins` workflow for one `release-published` dispatch. Checks the repository is listed, bumps only its pins and adds the CHANGELOG line | Through `bump-pins.mjs` |
| `smoke-install.sh` | Adds the catalog to a throwaway `HOME` and installs every plugin from it | Yes: clones each pinned commit |
| `doc-parity.mjs` | Fails when the README plugin table or this document disagrees with the catalog, `bin/`, the workflows or `verify.yml`. `check.mjs` runs it | No |
| `check.mjs` | The documentation check: runs `doc-parity.mjs`, checks the Markdown's relative links, anchors, emphasis, fences and alerts, and checks the design copy against `design/SHA256SUMS`. `verify` runs it | No |

The logic lives in `bin/lib/`. The entry scripts only read arguments and print.

| Module | Responsibility |
| --- | --- |
| `lib/catalog.mjs` | Reading the catalog, parsing `git ls-remote`, matching release tags, the offline entry rules, `checkCatalog`, `parseBumpArgs` and `fetchManifest` |
| `lib/dispatch.mjs` | Validating a `release-published` payload, diffing two catalogs into bumps and writing the CHANGELOG line |
| `lib/signed-range.mjs` | The git-signature helpers used by the push guard in `.claude/hooks/` |
| `lib/parity.mjs` | The table, section and set helpers `doc-parity.mjs` compares with |
| `lib/markdown-checks.mjs` | The Markdown and design-copy checks `check.mjs` runs |

Every network or parse failure throws, so a caller fails closed. Nothing in `bin/` imports a package: the scripts use only the Node standard library.

## The pin workflow

```text
 plugin repo release workflow
        |  repository_dispatch: release-published { repository }
        v
 pins.yml / bump  ---- waits until an owner approves the `release` environment
        |         ---- mint a token for this repository only (monte3l-release App)
        |  bump-for-release.mjs
        |    1. is the repository listed?            (validateDispatch)
        |    2. git ls-remote -> newest tag and sha   (the payload names only the repository)
        |    3. rewrite ref, sha, description; add the CHANGELOG line
        v
 pull request, committed through the API as the App (so GitHub signs it)
        |  required checks run: verify, Dependency Review, Secret scan, DCO sign-off, Commit lint
        |  a code-scanning rule also blocks the merge on a new serious CodeQL alert
        v
 an owner approves and merges -> the pin is live
```

A forged dispatch can at worst open a pull request for a release that really exists, because the new `ref` and `sha` come from `git ls-remote`, never from the payload. A person still reviews and merges. Once a day, `pins.yml / check` runs `bump-pins.mjs --check` and opens or updates one issue when a pin is stale.

The `release` environment has required reviewers, so each `bump` run waits until an owner approves it on the run's page. Each job has its own concurrency group: the daily check uses `pins-check`, and a bump uses `pins-bump-<owner/repo>` for the repository that released. A bump that nobody approves holds only its own repository's group, so it cannot stop the daily check or another repository's bump.

## Workflows

Every workflow starts with `permissions: {}` or `contents: read`, except `scorecard.yml`, which starts with `read-all`, and each write scope is set on the job that needs it. Every action is pinned to a commit SHA. No workflow uses `pull_request_target`. `failure-notice.yml` is the one `workflow_run`: it has no checkout and no action, passes event data to its script only through `env`, and skips a run from a fork.

| Workflow | Trigger | Writes | Secrets |
| --- | --- | --- | --- |
| `verify.yml` | push to `main`, pull request, merge queue | Nothing | None |
| `dependency-review.yml` | pull request, merge queue | Nothing | None |
| `secret-scan.yml` | push to `main`, pull request, weekly, manual, merge queue | Nothing | None |
| `reuse.yml` | push to `main`, pull request | Nothing | None |
| `workflow-lint.yml` | push to `main` and pull request, only when a workflow changes | Nothing | None |
| `commit-lint.yml` | pull request, including an edit of its title, and merge queue | Nothing | None |
| `scancode.yml` | push to `main`, pull request | Nothing | None |
| `labeler.yml` | pull request | `pull-requests: write`, labels only | None |
| `scorecard.yml` | push to `main`, weekly, manual | `security-events: write`, `id-token: write` | None |
| `pins.yml` | daily, `release-published`, manual | `issues: write` in `check`. `bump` mints a repository-scoped App token with `contents: write` and `pull-requests: write` | `RELEASE_APP_*` |
| `dependabot-automerge.yml` | pull request from Dependabot | Nothing itself. The shared `monte3l/.github` workflow it calls mints an App token that approves a patch or minor update and turns on auto-merge, or labels a major `major-update`. A patch or minor update to a [sensitive tool or folder](https://github.com/monte3l/.github/blob/main/blueprint/README.md#dependabot-auto-merge) gets neither and waits for an owner | `DEPENDABOT_APP_*` (organization Dependabot secrets) |
| `environments.yml` | weekly, manual | Mints an App token that deletes stale GitHub environments | `JANITOR_APP_*`, secrets of the `env-janitor` environment, restricted to `main` |
| `failure-notice.yml` | a run of any other workflow on `main` that fails or times out | Nothing. Posts one line to Slack | `SLACK_ALERTS_WEBHOOK_URL`, secret of the `slack-alerts` environment, restricted to `main` |

The `verify` workflow is the one required lane aggregate. Its jobs are `checks`, `lint`, `property`, `catalog`, `plugin`, `node-lts-1`, `node-lts-2` and `dco`, and the final `verify` job passes only when every one of them reports `success`.

## The docs

The docs are the Markdown files in this repository, which GitHub renders. No site is built or published. `design/` is a verbatim copy of an `m3l-design` release, never hand-edited, and `node bin/check.mjs` fails when it no longer matches `design/SHA256SUMS`.

## The harness

`.claude/` shapes Claude Code sessions in a checkout: deny rules, the signed-push guard, the secret-write guard, and the skills for the branch, commit, pull-request and close-out workflow. None of it runs in CI and none of it is shipped. [`.claude/rules/harness.md`](../.claude/rules/harness.md) describes each file.

## Trust boundaries

| Boundary | What crosses it | What guards it |
| --- | --- | --- |
| Plugin repository to the catalog | A tag name and the commit it resolves to | `check-catalog.mjs` re-resolves the tag and compares the commit, and the pull request is reviewed |
| `repository_dispatch` payload to `bump-for-release.mjs` | A repository slug | `validateDispatch` accepts only a listed `monte3l/<repo>`. The payload never carries a ref or a sha |
| The catalog to a URL | An owner, repo, commit and path | `fetchManifest` refuses anything that is not a plain owner, repo, 40-hex commit and `.claude-plugin/plugin.json` path |
| CI to a secret | A token for one job | Per-job permissions, deploy jobs limited to `main` through their environments, and repository-scoped App tokens |
| This repository to a user's machine | The catalog | Claude Code clones the pinned commit over HTTPS. See [`assurance-case.md`](assurance-case.md) |

The full threat model is in [`assurance-case.md`](assurance-case.md).
