// SPDX-FileCopyrightText: 2026 Enrico Lionello (enri3l), Giulia Montevecchi (giulmonte), monte3l
// SPDX-License-Identifier: MIT

// Shared helpers for check-catalog.mjs and bump-pins.mjs. Zero dependencies;
// every network or parse failure throws, so callers fail closed.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export const CATALOG = new URL("../../.claude-plugin/marketplace.json", import.meta.url);

export function readCatalog() {
  return JSON.parse(readFileSync(CATALOG, "utf8"));
}

/** The git URL and `owner/repo` slug an entry's source points at. */
export function repoOf(source) {
  const m = /^https:\/\/github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(source.url ?? "");
  if (!m) throw new Error(`cannot read a GitHub owner/repo from "${source.url}"`);
  return { owner: m[1], repo: m[2], url: `https://github.com/${m[1]}/${m[2]}.git` };
}

/** Where plugin.json sits inside the pinned repo. */
export function manifestPath(source) {
  const dir = source.source === "git-subdir" ? `${source.path.replace(/\/$/, "")}/` : "";
  return `${dir}.claude-plugin/plugin.json`;
}

/** Parses `git ls-remote --tags` output into a map of tag name -> { direct, peeled }. */
export function parseLsRemote(out) {
  const tags = new Map();
  for (const line of out.split("\n").filter(Boolean)) {
    const [sha, ref] = line.split("\t");
    // A line that is not `<40-hex sha>\t<ref>` is skipped, so the tag it
    // might have named reads as missing and check-catalog reports it.
    if (!/^[0-9a-f]{40}$/.test(sha) || typeof ref !== "string") continue;
    const peeled = ref.endsWith("^{}");
    const name = ref.replace(/^refs\/tags\//, "").replace(/\^\{\}$/, "");
    const t = tags.get(name) ?? {};
    t[peeled ? "peeled" : "direct"] = sha;
    tags.set(name, t);
  }
  return tags;
}

function lsRemoteTags(url, ...patterns) {
  const out = execFileSync("git", ["ls-remote", "--tags", url, ...patterns], {
    encoding: "utf8",
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
  return parseLsRemote(out);
}

/**
 * The commit a tag resolves to: the peeled SHA for an annotated tag, the
 * direct SHA for a lightweight one. Returns null when `ref` is not a tag.
 */
export function resolveTag(url, ref) {
  const t = lsRemoteTags(url, `refs/tags/${ref}`, `refs/tags/${ref}^{}`).get(ref);
  return t ? (t.peeled ?? t.direct) : null;
}

/** Every tag matching a `tagPattern` glob, as `{ tag, version, sha }`, stable releases only, newest first. */
export function matchReleaseTags(tags, pattern) {
  const [head, tail] = pattern.split("*");
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`^${esc(head)}(\\d+\\.\\d+\\.\\d+)${esc(tail ?? "")}$`);
  const found = [];
  for (const [tag, t] of tags) {
    const m = re.exec(tag);
    if (m) found.push({ tag, version: m[1], sha: t.peeled ?? t.direct });
  }
  return found.sort((a, b) => cmpSemver(b.version, a.version));
}

export function releaseTags(url, pattern) {
  return matchReleaseTags(lsRemoteTags(url, `refs/tags/${pattern.split("*")[0]}*`), pattern);
}

export function cmpSemver(a, b) {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

/**
 * A homepage is any https URL whose host has a dot, such as the plugin's GitHub
 * repository. Plain http, credentials in the URL and local names such as
 * localhost are refused, because users follow this link from the plugin list.
 */
export function isPublicHomepage(value) {
  if (typeof value !== "string") return false;
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === "https:" && url.hostname.includes(".") && !url.username && !url.password;
}

/**
 * The rules an entry must meet that need no network: returns one message per
 * broken rule, empty when the entry is fine.
 */
export function entryProblems(entry, readme) {
  const problems = [];
  const { source } = entry;
  if (!["url", "git-subdir"].includes(source?.source)) {
    return [`source must be url or git-subdir, got ${source?.source}`];
  }
  // The `github` source type and `owner/repo` shorthand make Claude Code clone
  // over SSH, which fails for anyone without a GitHub key, so require the full
  // HTTPS URL.
  if (!/^https:\/\/github\.com\//.test(source.url ?? "")) {
    problems.push("source url must be a full https://github.com/ URL, not owner/repo shorthand");
  }
  if ("version" in entry) problems.push("must not set version; plugin.json owns it");
  if (!/^[0-9a-f]{40}$/.test(source.sha ?? "")) problems.push("sha must be 40 lowercase hex characters");
  if (!source.ref) problems.push("ref (a release tag) is required");
  if (!isPublicHomepage(entry.homepage)) {
    problems.push("homepage must be a public https:// URL, such as the plugin's GitHub repository");
  }
  if (!readme.includes(`| \`${entry.name}\` |`)) problems.push("no row in the README plugin table");
  return problems;
}

/**
 * check-catalog.mjs requires an entry's description to equal the pinned
 * plugin.json's, so a bump copies it. Returns whether it changed. An empty or
 * missing description is ignored: check-catalog fails on that, loudly, and
 * overwriting a good description with nothing would hide it.
 */
export function syncDescription(entry, manifest) {
  const next = manifest?.description;
  if (typeof next !== "string" || next === "" || next === entry.description) return false;
  entry.description = next;
  return true;
}

export async function fetchManifest(source) {
  const { owner, repo } = repoOf(source);
  const path = manifestPath(source);
  // The pin comes from the catalog, which is reviewed, but it ends up in a
  // URL, so refuse anything that is not a plain owner, repo, commit and path.
  const safe = [
    [owner, /^[A-Za-z0-9._-]+$/],
    [repo, /^[A-Za-z0-9._-]+$/],
    [source.sha, /^[0-9a-f]{40}$/],
    [path, /^(?:[A-Za-z0-9._@-]+\/)*\.claude-plugin\/plugin\.json$/],
  ];
  for (const [value, re] of safe) {
    if (!re.test(value ?? "") || String(value).includes("..")) {
      throw new Error(`refusing to fetch with unexpected value "${value}"`);
    }
  }
  const url = `https://raw.githubusercontent.com/${owner}/${repo}/${source.sha}/${path}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return res.json();
}

/**
 * Every problem in the catalog, one `name: message` per broken rule: the
 * offline rules, then each pin against its release tag and the plugin's own
 * manifest. `resolve` and `manifestOf` are injected so the network stays out of
 * the tests. A lookup that throws is reported, never swallowed.
 */
export async function checkCatalog(plugins, readme, { resolve = resolveTag, manifestOf = fetchManifest } = {}) {
  const problems = [];
  const seen = new Set();

  for (const entry of plugins) {
    const bad = (msg) => problems.push(`${entry.name}: ${msg}`);
    const { source } = entry;

    if (seen.has(entry.name)) bad("duplicate name");
    seen.add(entry.name);
    entryProblems(entry, readme).forEach(bad);
    if (!["url", "git-subdir"].includes(source?.source)) continue;

    try {
      const { owner, url } = repoOf(source);
      if (owner !== "monte3l") bad(`repo owner is ${owner}, not monte3l`);
      const tagSha = resolve(url, source.ref);
      if (!tagSha) bad(`ref ${source.ref} is not a tag in ${url}`);
      else if (tagSha !== source.sha) bad(`ref ${source.ref} is ${tagSha}, pinned sha is ${source.sha}`);

      const manifest = await manifestOf(source);
      if (manifest.name !== entry.name) bad(`plugin.json name is ${manifest.name}`);
      if (!manifest.version) bad("plugin.json has no version");
      if (manifest.description !== entry.description) bad("description differs from plugin.json");
    } catch (err) {
      bad(`could not verify the pin: ${err.message}`);
    }
  }
  return { problems, checked: seen.size };
}

/**
 * Parses bump-pins.mjs's argv: `[--check | --apply] [--only owner/repo]`.
 * Returns `{ mode, only }`, or `{ error }` when the usage is wrong.
 */
export function parseBumpArgs(args) {
  const onlyAt = args.indexOf("--only");
  const only = onlyAt === -1 ? undefined : args[onlyAt + 1];
  const rest = args.filter((_, i) => onlyAt === -1 || (i !== onlyAt && i !== onlyAt + 1));
  const mode = rest[0] ?? "--check";
  if (!["--check", "--apply"].includes(mode) || rest.length > 1 || (onlyAt !== -1 && !/^[\w.-]+\/[\w.-]+$/.test(only ?? ""))) {
    return { error: "usage: bump-pins.mjs [--check | --apply] [--only owner/repo]" };
  }
  return { mode, only };
}
