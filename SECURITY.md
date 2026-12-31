# Security Policy

## Scope

This covers `m3l-plugins`: the catalog in `.claude-plugin/marketplace.json`, the scripts in `bin/`, and the CI that checks them. The catalog decides which code Claude Code users install, so a wrong or tampered pin is the main risk. Each entry is pinned to a full commit SHA, and `bin/check-catalog.mjs` fails unless that SHA is what the release tag resolves to.

## Supported versions

| Version | Supported |
| --- | --- |
| Latest commit on `main` | Yes |
| Anything else | No |

This is a two-owner project with one active author. Only the latest commit on `main` gets a fix.

### Scope and duration of support

Support covers the catalog as it stands on `main`, the scripts in `bin/` and the CI that checks them. This repository publishes no releases, so there is no older version to support.

A commit is supported until the next commit lands on `main`. From then on it receives no fixes, security fixes included, and the remedy is to update to `main`. There is no fixed calendar duration and no long-term-support line. A plugin pinned in the catalog is supported by its own repository, under its own policy.

## Reporting a vulnerability

Use GitHub's [private vulnerability reporting](https://github.com/monte3l/m3l-plugins/security/advisories/new) for this repository.

> [!IMPORTANT]
> Do not open a public issue for a suspected vulnerability.

Include the affected plugin and pin, the steps to reproduce and the impact you think it has. A vulnerability in a listed plugin itself belongs in that plugin's repository, so report it there.

You should get an acknowledgment within 7 days, and you will hear back before a fix ships.

## Response process

1. **Acknowledge** the report within 7 days.
2. **Triage.** Reproduce it, and decide its severity and scope: this repository, or a listed plugin's own repository.
3. **Fix privately** in a security advisory's temporary private fork. A confirmed vulnerability of medium or higher severity is fixed within 60 days of confirmation, and a critical one as fast as a review allows.
4. **Request a CVE** through the advisory when the issue warrants one.
5. **Publish** the advisory once the fix is on `main`, crediting the reporter unless they ask not to be. The default disclosure date is the day the fix merges, and a reporter who wants a different date should say so in the report.

## Credit

A reporter of a vulnerability that is fixed and disclosed is credited in the GitHub security advisory and the CHANGELOG line, unless they ask to stay anonymous. There is no bug bounty. No vulnerability has been reported and resolved yet.

## What you can and cannot expect

**What this project guarantees.** Every catalog entry is pinned to a release tag and the full commit that tag resolves to, and `bin/check-catalog.mjs` re-checks both on every pull request. The scripts use only the Node standard library, take no input they do not validate, and run no code from a plugin they list. The repository holds no plugin code.

**What it does not guarantee.** It does not review a plugin's code: that is the plugin repository's job, and a listed plugin is trusted because the organization wrote it, not because this catalog audited it. It does not guarantee a plugin is free of vulnerabilities, only that you get the commit that was reviewed when its pin moved. See [`docs/assurance-case.md`](docs/assurance-case.md) for the threat model.

## Dependency and code-scanning findings

This is the policy for two kinds of automated finding: software composition analysis (SCA), meaning known vulnerabilities and licenses in dependencies, and static analysis (SAST), meaning CodeQL. It describes what is enforced today.

### What runs

| Check | When | On a finding |
| --- | --- | --- |
| Dependency Review (`dependency-review.yml`), required on `main` | Every pull request | Fails the PR if it adds or updates a dependency with a high or critical known vulnerability, or a license outside the allow-list in that file |
| CodeQL default setup, `javascript-typescript` and `actions`. Its `CodeQL` check is required on `main` | Every push and pull request | Fails the PR on a new alert of error severity or critical or high security severity, which is GitHub's default threshold |
| GitHub secret scanning with push protection | Every push | Blocks a push that holds a secret it recognizes |
| Secret scan (`secret-scan.yml`), run by Betterleaks, required on `main` | Every pull request and push to `main`, and weekly in full | Fails the PR |
| Dependabot alerts and updates (`dependabot.yml`) | Weekly, for GitHub Actions and the three npm tool directories | Opens an update PR. An alert on a locked dependency published after a merge is how a late advisory is caught |
| zizmor and actionlint (`workflow-lint.yml`) | Every change to a workflow | Fails the PR |

### Remediation thresholds

| Finding | Threshold |
| --- | --- |
| A critical or high SCA vulnerability | A PR that introduces one does not merge. One published against a dependency already locked is fixed (update, replace or remove) within 60 days of Dependabot raising it |
| A medium SCA vulnerability | Fixed within 60 days, through a dependency update |
| A low SCA vulnerability | Fixed in the normal course of dependency updates, with no deadline |
| A license outside the allow-list | A PR that adds one does not merge. Either the dependency is removed, or the license is added to the allow-list in the same PR with the reason in its description |
| A SAST (CodeQL) alert | A new alert of error severity or critical or high security severity blocks the PR. One in merged code at medium or higher is fixed within 60 days of triage. A dismissed alert records its reason in GitHub |

This repository publishes no releases, so there is no release to hold back. The equivalent gate is the merge: a pull request that fails a check the `main` ruleset requires cannot merge.

### Process

1. **Identify.** The checks above, plus Dependabot and GitHub security advisories.
2. **Prioritize.** Severity first, then whether the code ships. Nothing in this repository ships to users except the catalog. The three npm tool directories run in CI only, so a finding there affects contributors and CI, not people who install a plugin.
3. **Remediate.** Update, replace or remove the dependency. A finding in a tool directory is fixed by moving its pinned version.
4. **Accept, only when nothing else works.** A finding that does not affect the project and has no patched version is dismissed in GitHub with its reason, and a vulnerability judged not exploitable is recorded under the next heading.

### Vulnerabilities that do not affect the project

An [OpenVEX](https://openvex.dev) document would state which published advisories do not affect the catalog and why. None is needed today: as of 2026-10-23 GitHub reports no open Dependabot alert and no open code-scanning alert, and no advisory has been judged not exploitable. When one is, the statement is added at `docs/m3l-plugins.openvex.json` in the same PR that dismisses the alert, with the reasoning in its description. The catalog itself declares no dependencies and bundles none.

## Secrets and credentials

This is the policy for the secrets this repository uses: how they are stored, who can reach them and when they are replaced. The first rule is to hold as few as possible.

### What the project does not store

- **No signing key for artifacts.** The repository publishes none.
- **No personal access token.** Where a job needs more than `GITHUB_TOKEN`, it mints a short-lived GitHub App installation token instead.
- **No Anthropic API key.** No workflow holds one.

### Inventory

As of 2026-11-26, read from the workflows and from the GitHub API, which lists secret names and dates and never values. The rows for `DEPENDABOT_APP_*` and `SLACK_ALERTS_WEBHOOK_URL` were added on 2026-12-30, from the workflows and `blueprint/` in `monte3l/.github`. The row for `GITLEAKS_LICENSE` was checked again on 2026-12-31:

| Secret | What it is | Stored at | Used by | Scope and expiry |
| --- | --- | --- | --- | --- |
| `RELEASE_APP_CLIENT_ID`, `RELEASE_APP_PRIVATE_KEY` | Client ID and private key of the `monte3l-release` GitHub App | Secrets of the `release` environment, which deploys from `main` only | `pins.yml`, `bump` job, to open a pin pull request. The job runs in the `release` environment | The token it mints is limited to this repository with `contents: write` and `pull-requests: write`, and lasts an hour. The App is installed in every organization repository. The private key has no expiry date in GitHub and is rotated by hand every year |
| `JANITOR_APP_CLIENT_ID`, `JANITOR_APP_PRIVATE_KEY` | Client ID and private key of the `monte3l-env-janitor` GitHub App | Secrets of the `env-janitor` environment, which deploys from `main` only | `environments.yml`, the weekly cleanup | The token it mints is limited to this repository: `administration: write`, `deployments: write`, `environments: read`, never repository secrets. The private key has no expiry date in GitHub and is rotated by hand every year |
| `DEPENDABOT_APP_CLIENT_ID`, `DEPENDABOT_APP_PRIVATE_KEY` | Client ID and private key of the organization's Dependabot auto-merge GitHub App | Organization Dependabot secrets, with access for all repositories. GitHub gives a Dependabot secret only to a run that Dependabot starts | `dependabot-automerge.yml`, which passes them by name to the shared `dependabot-merge.yml` in `monte3l/.github`, to approve a patch or minor Dependabot update and turn on auto-merge | The token it mints is limited to this repository: `contents: write`, `pull-requests: write`, `workflows: write`. The private key has no expiry date in GitHub and is rotated by hand every year |
| `SLACK_ALERTS_WEBHOOK_URL` | An incoming webhook of a Slack channel | Secret of the `slack-alerts` environment, which deploys from `main` only | `failure-notice.yml`, to post one line when a workflow run on `main` fails or times out | It posts to that channel and reads nothing |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | A Cloudflare API token and the account id | Secrets of the `docs-cloudflare` environment, limited to `main` | Nothing. No workflow reads them since this repository stopped publishing a docs site (tracker: M3L-298). They are deleted with the environment | The token is limited to Workers Scripts and Routes on the `monte3l.com` zone, with an expiry of at most one year |
| `GITLEAKS_LICENSE` | The license key of a secret scanner this repository no longer runs | Organization secret, visible to selected repositories, this one included | Nothing. No workflow here reads it since Betterleaks became the only scanner (tracker: M3L-285). It exists until the organization deletes it | It licenses a scanner and authenticates to nothing else |
| `GITHUB_TOKEN` | GitHub's automatic per-run token | Created for each run | Every workflow | Every workflow sets `permissions:` at the top, a job that needs a write scope sets its own block, and the repository default is read-only |

### Storing

- A secret lives only in GitHub's Actions or Dependabot secrets, at the narrowest scope that works. It never goes in a file, a repository variable or a log.
- Secret scanning and push protection are on, and Betterleaks scans every pull request and push to `main` and runs weekly in full (`secret-scan.yml`, `.betterleaks.toml`). It needs no secret.

> [!NOTE]
> The janitor and release App secrets and the Slack webhook are secrets of the `env-janitor`, `release` and `slack-alerts` environments, each limited to `main`, so only a job running on `main` in that environment can read them. The unused Cloudflare secrets in the `docs-cloudflare` environment are held the same way until the environment is deleted. No organization secret of those names is shared with this repository. The Dependabot App keys are **organization Dependabot secrets**, because a run that Dependabot starts reads no Actions or environment secret. No other run can read them. `GITLEAKS_LICENSE` is the one **organization** Actions secret still shared with this repository. No workflow uses it, but until it is deleted GitHub makes it available to every workflow in the repository, on any branch. For it the control is review: the `main` ruleset requires one approval from someone with write access other than the author, so one owner cannot merge a workflow change alone. The exception is a patch or minor Dependabot update, which can move the commit an action is pinned to: the auto-merge App approves it, and it merges once the required checks pass.

### Accessing

- Only the two organization owners, `enri3l` and `giulmonte`, can create, replace or delete a secret. GitHub never shows a stored value back. The organization requires two-factor authentication, by authenticator app or hardware key (see [`CONTRIBUTING.md`](CONTRIBUTING.md#account-security)).
- No fork pull request receives a secret, and no workflow uses `pull_request_target`. `failure-notice.yml` is the one `workflow_run`: it has no checkout and no action, passes event data to its script only through `env`, and skips a run from a fork.

### Rotating

1. **At once** when a secret is exposed or suspected to be, or when someone with access to it leaves or loses a device that held a key.
2. **A credential that can expire is issued with an expiry of at most one year.** None is in use. The unused Cloudflare token is deleted, not renewed.
3. **A credential that cannot expire is replaced at least once a year.** That includes the three GitHub App private keys. For the janitor and release Apps, generate a new key in the App's settings, store it with [`bin/env-secrets.sh`](https://github.com/monte3l/.github/blob/main/bin/env-secrets.sh)` set JANITOR_APP_PRIVATE_KEY` or `set RELEASE_APP_PRIVATE_KEY`, which writes it to the `env-janitor` or `release` environment of every repository that has one. Those two keys were last rotated on 2026-12-01 and are next due on 2027-12-01. An owner stores the Dependabot App's new key in the organization's Dependabot secrets, which that script does not write. Prove the new key as the table below says, and delete the old one after that.
4. **`GITLEAKS_LICENSE`** is deleted, not renewed, because no workflow here uses it.
5. A rotation is recorded in the PR or issue that makes it, never with the value.

| Key | What proves the new one in this repository |
| --- | --- |
| Janitor App | A manual run of `environments.yml`, which is a dry run by default and still mints the token |
| Release App | The next `release-published` dispatch from a plugin repository. Only that event starts the `bump` job of `pins.yml`: a manual run starts the stale-pin check, which does not use the key |
| Dependabot App | The next Dependabot pull request. No one can start `dependabot-automerge.yml` by hand |

To compare this inventory with what is set, list names and dates with `gh api orgs/monte3l/actions/secrets`, `gh api orgs/monte3l/dependabot/secrets`, `gh api repos/monte3l/m3l-plugins/actions/organization-secrets` and `gh api repos/monte3l/m3l-plugins/environments/ENVIRONMENT/secrets` for `release`, `env-janitor`, `slack-alerts` and `docs-cloudflare`. `bin/env-secrets.sh check` in `monte3l/.github` does the same for the environment secrets of every repository and flags a copy a rotation missed.

### If one is exposed

Revoke it at the source first (the App's private key, the Slack webhook, the license, or the unused Cloudflare token), then replace it and update the GitHub secret. Prove a new App key as the table under "Rotating" says. Review the runs since the exposure. If it could have changed the catalog, handle it as a vulnerability report under "Response process".

## Packages installed in CI

The `plugin` lane of `verify.yml` installs `@anthropic-ai/claude-code` from `tools/ci/` with `--ignore-scripts`, so its install script does not run. That script only copies the native binary out of the platform package, which npm already fetched from the same lockfile, so the lane puts that package's directory on `PATH` and runs the binary from there. The lockfile pins both packages by integrity hash, Dependabot proposes bumps after a one-day cooldown, and the job holds read-only permissions and no secrets. The same lane installs the listed plugins into a throwaway profile, which clones each pinned commit.

`secret-scan.yml` downloads the Betterleaks release archive and checks it against a SHA-256 written in the workflow before it unpacks it. The job holds read-only permissions and no secrets. Dependabot does not read that pin, so it is moved by hand, version and digest together.

## Accepted OpenSSF Scorecard findings

Background, not policy: this explains the Scorecard results for anyone who looks them up. `scorecard.yml` runs weekly and surfaces its findings as Code Scanning alerts. The ones below are dismissed as deliberate or time-based, not defects. Do not "fix" the first one into a standing bypass.

| Check | Score | Why it stays |
| --- | --- | --- |
| Branch-Protection | 8 | The next tier asks for two approvals and a code-owner review. The organization has two members, so a PR has one reviewer who is not its author, and requiring two would block every merge unless a standing bypass existed. The `main` ruleset has an empty bypass list on purpose. Code-owner review is off because the Dependabot auto-merge App cannot be a code owner, and its approval must count for a patch or minor update. The ruleset does require one approval, approval of the last push, stale-review dismissal, resolved review threads, the required checks, no new CodeQL alert of error severity or of high or critical security severity, and signed commits, and it blocks force-pushes and deletion. A branch need not be up to date itself: a merge queue tests each PR on top of `main`, which Scorecard counts as the same protection |
| Maintained | 0 | Scorecard scores any repository under 90 days old as 0. This one was created on 2026-10-20, so it resolves itself in January 2027 |

The `lint` and `property` lanes of `verify.yml` also install packages (`eslint` and `fast-check`, with their dependencies). Both also install with `--ignore-scripts` from a committed lockfile, hold read-only permissions and no secrets, and are Dependabot-tracked with a one-week cooldown. The scripts in `bin/` still use only the Node standard library.

The OpenSSF Best Practices badge is tracked at [project 15760](https://www.bestpractices.dev/projects/15760). It holds Passing, and the project is working toward Silver and Baseline 3. Gold stays out of reach for the two reasons in [`GOVERNANCE.md`](GOVERNANCE.md#gold-level-criteria-this-project-does-not-meet).
