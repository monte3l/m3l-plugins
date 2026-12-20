# Changelog

This repository publishes no releases. The catalog is the product: every change to `.claude-plugin/marketplace.json` takes effect for users as soon as it lands on `main`, so each pin bump is recorded here.

## Unreleased

- The repository's homepage is its GitHub page, since the docs site is retired. A listed plugin's `homepage` may be any public `https://` URL, such as its GitHub repository, instead of a `monte3l.com` address; `bin/check-catalog.mjs` enforces the new rule (tracker: M3L-298).
- The Cloudflare and janitor secrets moved from organization secrets into the `docs-cloudflare` and `env-janitor` environments, so only a job on `main` in that environment reads them. `SECURITY.md`, the assurance case and the architecture page describe it.
- Catalog for the `monte3l` marketplace, listing `m3l-groundwork-customize` at `@monte3l/groundwork@1.0.5` and `m3l-prompt-optimizer` at `m3l-prompt-optimizer--v1.0.0`.
- `bin/check-catalog.mjs`, `bin/bump-pins.mjs` and `bin/smoke-install.sh`.
- Repository baseline, design system `v1.1.0` (vendored tier) and a docs site at plugins.monte3l.com.
- Sources use full HTTPS URLs (`url` and `git-subdir`), not the `github` type or `owner/repo` shorthand, which clone over SSH and fail without a GitHub key. `bin/check-catalog.mjs` enforces it, and validates the values it puts in a URL.
- `SECURITY.md` records the accepted OpenSSF Scorecard findings.
- Unit tests for the catalog checks in `tests/`, run by `verify`, and a test policy in `CONTRIBUTING.md`.
- Listed `m3l-output-governor` at `m3l-output-governor--v1.0.0`.
- The `Pins` workflow opens a pull request when a plugin repository dispatches `release-published`: `bin/bump-for-release.mjs` checks the repository is listed, runs `bin/bump-pins.mjs --apply --only <owner/repo>` and records the CHANGELOG line, and the workflow commits it as the release App so it is signed. The daily issue stays as the safety net.
- `bin/bump-pins.mjs --apply` also copies the new pin's `plugin.json` description into the entry, because `bin/check-catalog.mjs` requires them to be equal and the first automated pin pull request failed that check. A pin pull request closed without merging no longer blocks the next dispatch for the same release.
- Moved `m3l-prompt-optimizer` to `m3l-prompt-optimizer--v1.1.0`, and its description to match `plugin.json`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.1.0`.
- `verify` gates `bin/` at 80% statement, branch and function coverage, lints the JavaScript with ESLint (`.github/dev-tools/`), and runs fast-check property tests of the parsers (`tests/property/`). `bin/check-catalog.mjs` and `bin/bump-pins.mjs` keep their logic in `bin/lib/catalog.mjs` so the tests can reach it.
- `parseLsRemote` skips a line that is not `<sha><tab><ref>`, and a dispatch payload whose `repository` is an object no longer throws in `validateDispatch`. Both were found by the property tests.
- `GOVERNANCE.md`, `ROADMAP.md`, `docs/architecture.md` and `docs/assurance-case.md`, and a fuller `SECURITY.md` (support scope, response process, remediation thresholds, an accurate secrets inventory) and `CONTRIBUTING.md` (setup, coding standards, review, dependencies, account security), toward the OpenSSF Best Practices Silver badge and Baseline 3.
- `.bestpractices.json` answers `version_tags_signed` Unmet (the form takes no N/A) and `hardening` Met.
- `.bestpractices.json` answers `external_dependencies` N/A, the only status the form accepts for a project whose shipped scripts have no dependencies.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.1.1`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.2.0`.
- Moved `m3l-claude-mentor` to `m3l-claude-mentor--v0.2.0`, and its description to match `plugin.json`.
- Moved `m3l-prompt-optimizer` to `m3l-prompt-optimizer--v1.1.2`, and its description to match `plugin.json`.
- Moved `m3l-claude-mentor` to `m3l-claude-mentor--v0.2.1`.
- Moved `m3l-claude-mentor` to `m3l-claude-mentor--v0.2.2`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.2.1`.
- Moved `m3l-claude-mentor` to `m3l-claude-mentor--v0.3.0`.
- Moved `m3l-claude-mentor` to `m3l-claude-mentor--v1.0.0`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.3.0`.
- Moved `m3l-prompt-optimizer` to `m3l-prompt-optimizer--v1.1.3`.
- Moved `m3l-output-governor` to `m3l-output-governor--v1.0.1`, and its description to match `plugin.json`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.3.1`.
- Moved `m3l-claude-mentor` to `m3l-claude-mentor--v1.1.0`.
- Moved `m3l-claude-mentor` to `m3l-claude-mentor--v1.2.0`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.3.2`.
- Moved `m3l-output-governor` to `m3l-output-governor--v1.0.2`.
- Moved `m3l-prompt-optimizer` to `m3l-prompt-optimizer--v1.1.4`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.4.0`.
- Moved `m3l-prompt-optimizer` to `m3l-prompt-optimizer--v1.1.5`.
- Moved `m3l-mentor` to `m3l-mentor--v2.1.0`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.5.0`.
- Moved `m3l-mentor` to `m3l-mentor--v2.1.1`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.6.0`.
- Moved `m3l-mentor` to `m3l-mentor--v2.1.2`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.6.1`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.6.2`.
- Moved `m3l-mentor` to `m3l-mentor--v2.1.3`.
- Moved `m3l-prompt-optimizer` to `m3l-prompt-optimizer--v1.1.6`.
- Moved `m3l-output-governor` to `m3l-output-governor--v1.1.0`.
- Moved `m3l-mentor` to `m3l-mentor--v2.2.0`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.7.0`.
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.8.1`.
- The `plugin` lane of `verify` installs Claude Code with `--ignore-scripts` and runs the native binary from its platform package, so no lane runs a package's install script. `SECURITY.md` no longer lists that lane as an accepted risk.
- Each `Pins` job has its own concurrency group. A pin bump waiting for approval on the `release` environment held the one shared group, so from 2026-12-16 every later dispatch and every daily stale-pin check was cancelled, and the pin stayed at `@monte3l/groundwork@1.8.1` (tracker: M3L-378).
- Moved `m3l-groundwork-customize` to `@monte3l/groundwork@1.10.0`.
