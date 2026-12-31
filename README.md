<div align="center">

<img src="docs/media/banner.png" alt="code-atlas" width="640">

**Map and audit a TypeScript codebase.**

The feature dependency graph across your layers, the metrics behind it, scripted and AI audit
rules, a score per family and per package of a monorepo, the Drizzle schema beside the code — and
a CI guard that fails only when something got worse.

[![npm](https://img.shields.io/npm/v/@vincweb/code-atlas?style=flat-square&label=npm&labelColor=08090b&color=3b82f6)](https://www.npmjs.com/package/@vincweb/code-atlas)
[![release](https://img.shields.io/github/v/release/Vincweb/code-atlas?style=flat-square&label=release&labelColor=08090b&color=3b82f6)](https://github.com/Vincweb/code-atlas/releases/latest)
[![CI](https://img.shields.io/github/actions/workflow/status/Vincweb/code-atlas/ci.yml?branch=main&style=flat-square&label=CI&labelColor=08090b&color=3b82f6)](https://github.com/Vincweb/code-atlas/actions/workflows/ci.yml)
[![node](https://img.shields.io/badge/node-%E2%89%A5%2020-3b82f6?style=flat-square&labelColor=08090b)](package.json)
[![runtime dependencies](https://img.shields.io/badge/runtime%20deps-0-3b82f6?style=flat-square&labelColor=08090b)](package.json)
[![license](https://img.shields.io/badge/license-MIT-3b82f6?style=flat-square&labelColor=08090b)](LICENSE)

</div>

<br>

<div align="center">
<img src="docs/media/overview.png" alt="The overview of a project: an overall score of 79, one card per family with the score of each rule, and the failing rules that weigh most on the score" width="960">
</div>

<br>

```sh
npx @vincweb/code-atlas            # open the page on the current project
npx @vincweb/code-atlas --check    # fail CI on any regression against the baseline
```

## Why

Lint guards a line. Nothing guards the shape: which feature imports which, whether the layers you
drew on a whiteboard still hold, which corner of the code grows tangled. code-atlas reads the import
graph with your project's own TypeScript, groups files into features, places them in your layers,
and paints every dependency that climbs back up a layer or goes both ways between two features.

## Install

```sh
npx @vincweb/code-atlas               # run it once
npm install -D @vincweb/code-atlas    # or keep it in the project, for CI
```

Installed, the command is `code-atlas`. It serves `http://127.0.0.1:4800` and opens it in your browser — on the current folder when it is a
project, otherwise on a welcome screen with your recent projects and a folder browser. Node 20 or
newer and no runtime dependencies: it uses the `typescript` package the analyzed project already
has (TypeScript 7 ships no compiler API). Nothing leaves the machine, except what an AI rule sends
to Claude when you run one, and an export you share.

| Option              | Default                  | What it does                                               |
| ------------------- | ------------------------ | ---------------------------------------------------------- |
| `--root <dir>`      | the current folder       | the project to open                                        |
| `--config <file>`   | `<root>/code-atlas.json` | another config file                                        |
| `--state <dir>`     | `<root>/.code-atlas`     | where the baseline and the runs are kept                   |
| `--port <n>`        | `4800`                   | the page's port                                            |
| `--host <host>`     | `127.0.0.1`              | the interface to listen on                                 |
| `--no-open`         |                          | do not open the browser                                    |
| `--check`           |                          | compare with the baseline, exit 1 on a regression          |
| `--update-baseline` |                          | record the current state as the baseline                   |
| `--skip-commands`   |                          | with the two above, leave out the rules that run a program |

## The page

<div align="center">
<img src="docs/media/graph.png" alt="The graph page: features in five layer bands from Screens to Foundation, two red edges between cart and checkout, one red edge climbing from lib/api to the shared UI, and the panel listing the most coupled features and the red edges with the import behind each" width="960">
</div>

One page per question, in a sidebar: **Understand** (graph, docs, metrics, database) and **Fix**
(rules, AI audits, security). The project picker above it switches project or package.
<kbd>⌘K</kbd> searches the features, the files and the rules of the project, and checks it like the
CI would, without writing anything.

- **Overview** — the overall score and its curve over the last commits, a score per family
  (architecture, clean code, tooling, database, AI audits), the failing rules that weigh most, the
  packages of a monorepo worst first, and the next steps.
- **Graph** — one band per layer, top to bottom. Red for a dependency that climbs a layer or goes
  both ways, amber for coupling between sibling features. Click a feature for its files, its
  coupling, its doc, and the import statements behind each red edge.
- **Docs** — what each feature is for, in its own words: the `README.md`, `AGENTS.md` or
  `CLAUDE.md` of its folder, rendered, with the owner and status of its front matter. A feature
  without one shows where its doc was looked for, and hands Claude Code a prompt to write it.
- **Rules** — the rules on the left, failing first; on the right the one you opened: what it means,
  why it matters, how to fix it, and its violations with the code of each, <kbd>J</kbd> and
  <kbd>K</kbd> to go through them. Command and AI rules run from here, one after the other; they go
  on when you leave or close the page, and their output is there when you come back.
- **AI audits** — what an AI rule does and the prompt it sends, a gallery of ready-made audits, and
  the findings of each run.
- **Security** — runs [Strix](https://github.com/usestrix/strix), an open-source AI pentester, on
  a copy of the project and shows its findings, and checks whether Strix is wired into the CI.
- **Metrics** — complexity and file-size distributions, each feature's size and instability, the
  most complex functions and the largest files.
- **Database** (beta) — when the project has a `drizzle.config.*`: the schema as a diagram, one
  feature at a time; the feature graph of the database, where an edge is a foreign key and a
  junction table is the accepted way for two features to meet; and the migration DAG, drawn by
  [drizzle-graph](https://github.com/Vincweb/drizzle-graph).
- **Config** — the effective config explained section by section, or a draft to start from.

<div align="center">
<img src="docs/media/rules.png" alt="The rules page: the list of rules by family on the left, the mutual-dependencies rule open on the right with what it means, why it matters, how to fix it, its two violations and the code of the first one, and buttons to hand the fix to Claude Code" width="960">
</div>

<br>

<div align="center">
<img src="docs/media/docs.png" alt="The docs page: 2 of 14 features documented, the features listed by layer with their one-line definition, and the cart's README rendered — its description, owner and status from the front matter, a table of its entry points" width="960">
</div>

<br>

<div align="center">
<img src="docs/media/metrics.png" alt="The metrics page: files, lines, functions, average complexity, features and instability, the distribution of function complexity and file size, and the table of features" width="960">
</div>

## Config

`code-atlas.json` at the project root. Without one, defaults apply and the Configuration page drafts one
from the graph — layers by dependency depth — to write into the project and correct.

```json
{
  "$schema": "https://raw.githubusercontent.com/Vincweb/code-atlas/main/schema.json",
  "features": ["src/components/*", "src/lib/*", "src/*"],
  "layers": [
    { "name": "Entry", "features": ["src", "src/pages"] },
    { "name": "Features", "siblings": true, "features": ["src/components/*"] },
    { "name": "Core", "features": ["src/lib", "src/lib/*"] }
  ],
  "allow": [["src/lib/api", "src/lib/http"]],
  "rules": [
    { "id": "ARCH-LAYERS", "family": "architecture", "severity": "high", "kind": "layers" },
    {
      "id": "CC-COMPLEXITY",
      "family": "clean-code",
      "severity": "medium",
      "kind": "complexity",
      "max": 15
    },
    {
      "id": "TL-LINT",
      "family": "tooling",
      "severity": "high",
      "kind": "command",
      "run": "pnpm lint"
    },
    {
      "id": "AI-NAMING",
      "family": "ai",
      "severity": "medium",
      "kind": "ai",
      "prompt": "Review naming…"
    }
  ]
}
```

- **features** — ordered patterns; `*` binds one directory, first match wins.
- **docs** — where a feature's doc is, in order: `{feature}` is its id, `{name}` its last folder.
  Default `{feature}/README.md`, then `AGENTS.md`, then `CLAUDE.md`, next to the code; a project
  that keeps its docs apart writes `docs/features/{name}.md` or `.kiro/specs/{name}/design.md`. A
  front matter (`description`, `owner`, `status`) gives the feature its one-line definition.
- **layers** — top to bottom. A dependency may only go down; `siblings` forbids coupling inside one.
- **rules** — static kinds (`layers`, `mutual`, `siblings`, `no-cycle`, `forbid-import`,
  `max-lines`, `complexity`, `max-params`, `pattern`, `docs`, `dependency-updates`, `db-layers`,
  `db-mutual`, `db-siblings`) are computed on every analysis; `command` and `ai` rules run on a
  click or under `--check`. `outdated` asks npm or pnpm for the dependencies a major version
  behind, or deprecated, on a click only: a release upstream must not fail an unchanged CI.
  `duplication` runs the [jscpd](https://github.com/kucherenko/jscpd) installed in your project
  and reports each block of code written twice, both places side by side; see
  [Duplicated code](#duplicated-code) below.

- **workspaces** — the package folders of a monorepo; read from `pnpm-workspace.yaml` or the
  `workspaces` of `package.json` when left out, `[]` to analyze the root as one project.
- **database** — which Drizzle config to read, how tables group into features, their layers and
  junction tables; see [Database (beta)](#database-beta) below.

A rule scores `100 × 0.5^(violations / halfLife)`, its weight set by its severity; a family is the
weighted mean of its rules, the overall score the mean of the families.
[examples/tidy-shop](examples/tidy-shop) is a small fictitious project with a full config — the one
in the screenshots.

## Duplicated code

Code Atlas does not look for duplicated code itself: [jscpd](https://github.com/kucherenko/jscpd)
does it well, in more than 150 formats. A project that has jscpd in its dependencies gets one more
default rule, `CC-DUP`, of kind `duplication`:

```json
{ "id": "CC-DUP", "family": "clean-code", "severity": "low", "kind": "duplication" }
```

- It runs the jscpd of your `node_modules`, never a downloaded one, over the folders `include`
  covers, on a click in the Rules page and under `--check` (not with `--skip-commands`).
- A block counts when both its places are files of the analysis: its TypeScript and JavaScript,
  so a copy in a test, a stylesheet or a build script is left out. What counts as a block, such as
  its smallest size, is set in jscpd's own config (`.jscpd.json`). Tried with jscpd 4 and 5.
- The page shows each block with its double: both files, the lines marked, one click from one
  to the other.
- A baseline recorded before the rule does not hold it, and neither does a project without a
  baseline. `--check` then reports the blocks without failing, and fails on new ones once
  `--update-baseline` has counted them: a project never turns red for the duplication it already
  had.

Without jscpd, the Rules page suggests it, with the commands to copy. It installs nothing.

## Monorepos

Open the root of a pnpm, npm or yarn workspace and code-atlas finds its packages — every folder the
workspace names that holds a `package.json` and a `tsconfig.json` — and reads them in one pass, each
file with its own package's tsconfig. An import of `@acme/ui` through `node_modules` becomes an edge
to the package's sources, so the graph shows which package uses which.

- **A score per package.** Each violation counts against the package of its file, and each package
  is scored on its own violations, as if analyzed alone. The Overview lists the packages worst
  first; the project picker scopes every page — overview, graph, rules, metrics — to one of them.
- **A score for the repository** — each rule's score is the mean of its packages', weighted by their
  lines: ten packages with three violations each score like one package with three, not like one
  with thirty.
- **The graph of packages.** The whole view draws one node per package, red when two packages
  import each other; open a package for its own features and layers.
- **Commands.** A `command` rule runs at the root (`pnpm lint`, through turbo or `pnpm -r`): the
  paths a task prints are read relative to the package its `<package>:<task>:` prefix names.
- **`--check`** fails when the repository or any single package has more violations than in the
  baseline, which records both.

Default `include` and `features` apply inside each package (`apps/*/src/**`, `apps/web/src/*`), and
feature ids keep the full path, so layers and rules can name one package or all of them:
`"apps/*/src/views"`.

## Database (beta)

With a `drizzle.config.*` under the project — or under its workspace, for a package that uses a
sibling's schema — code-atlas reads the schema the config names, as source: the config is never
executed and nothing connects to a database. Tables group into features by the first word of
their name (`customers`, `customer_calls` and `customers_projects` land together), or as
`database.features` says; `database.layers` works like `layers`. The three `db-*` rules mirror
`layers`, `mutual` and `siblings` over foreign keys, with one exception: a foreign key held by a
junction table — two keys to distinct tables under one composite primary key — never nests two
features. A 1:N key from a feature to the layer below is normal; a direct key between siblings,
or in both directions, is not.

```json
{
  "database": {
    "config": "packages/db/drizzle.config.ts",
    "features": [
      { "name": "customer", "tables": ["customer_*", "customers", "customers_*"] },
      { "name": "catalog", "tables": ["products", "backoffice.*"] }
    ],
    "layers": [
      { "name": "Features", "siblings": true, "features": ["customer", "sell_in"] },
      { "name": "Reference", "features": ["catalog", "users"] }
    ],
    "junctions": ["customer_product_prices"]
  }
}
```

The database family scores on the page but counts neither in the overall score nor in `--check`
while the page is in beta. The migrations view needs the Drizzle Kit v1 layout, one folder per
migration with its `snapshot.json`.

## AI rules

An `ai` rule runs Claude Code headless (`claude -p`) in the project, read-only (`Read`, `Grep`,
`Glob`), until Claude is done, and gets its findings back as structured data. It uses your own
Claude Code login, or `ANTHROPIC_API_KEY` when it is set: code-atlas never handles a key, and sets
no spending cap — it is your login and your plan. Results are kept per rule and marked stale when
the commit moves. They never gate `--check`: two runs on the same
commit can disagree.

The model is `ai.model` in the config, or a rule's own `model`: whatever Claude Code's `--model`
takes. An alias — `opus`, `sonnet`, `haiku`, `fable` — follows the latest model of its line, so
nothing has to be edited when a new one comes out; a full model name pins one. Each result keeps the
model that answered, and the page shows it. The default is `opus`, the model Anthropic recommends
starting from for work on code; `"ai": { "model": "sonnet" }` runs the audits on a faster, cheaper
one.

## Security tests

The Security page runs [Strix](https://github.com/usestrix/strix) headless on a copy of the project:
what git tracks or would track, without ignored files, symbolic links or `node_modules`, since
Strix mounts its target writable. Its agents run in Docker and use the model in `STRIX_LLM` with
`LLM_API_KEY` (or `~/.strix/cli-config.json`) from the environment code-atlas was started in; the
code goes to that provider. Which models suit it is Strix's to say: see
[its providers](https://docs.strix.ai/llm-providers/overview). Strix's telemetry is off unless `STRIX_TELEMETRY` says otherwise.

```sh
curl -sSL https://strix.ai/install | bash   # Strix itself, and Docker running
```

Pick a mode — quick, standard or deep — and a spending cap. The scan carries on when you leave the
page and stops with code-atlas. Each finding comes with its severity, CVSS and CWE, its place in the
code, its proof of concept and a button to hand the fix to Claude Code. Reports land in
`.code-atlas/runs/strix_runs/`, under the folder you already ignore. The page also checks whether a
CI job runs Strix — headless, scan mode, failing severity, secrets — whether its skills are
installed for coding agents, and whether git ignores the reports. A scan counts in no score and
never in `--check`: two runs on one commit find different things.

## Export

```sh
npx @vincweb/code-atlas --check              # optional: run the command rules, to have their results
npx @vincweb/code-atlas export --out atlas   # atlas/index.html and atlas/history.json
```

`index.html` is the page as one file, with the analysis in it: open it from disk, attach it to a CI
run, or have Claude publish it as an artifact, to read the audit of a project worked on in a cloud
session. It is read-only — what runs, writes or opens Claude Code is not there, nor is the Security
tab. The export runs no rule: it shows the last results of the command and AI rules.

`history.json` carries the curve. A file already in the folder is read, the analysed commit is
added, and it is written again: put the previous one back before exporting on a machine that keeps
nothing, and the history goes on. Without `--out`, both land in `.code-atlas/runs/export/`.

Whoever opens the page reads all it holds: the names of files, features and functions, the
violations with their messages, the config with its prompts, the features' docs, the database
schema. It holds no source file and no migration's SQL — a path links to the commit on GitHub when
`origin` is there — and the paths of your machine are taken out.

## Working with Claude Code

```sh
npx @vincweb/code-atlas describe
```

prints the config format and the project's current state — features, layers, red edges with the
imports behind them, rules, scores, the recent history — written for an AI assistant. The page's
"Open in Claude Code" buttons open a new session in the Code tab of the Claude desktop app, on the
project, with a prompt that runs it before editing `code-atlas.json` or fixing a rule, and again to
check the result; the prompt is filled in, never sent. "Copy the prompt" does the same for any
other assistant.

### As an MCP server

```sh
claude mcp add -s project code-atlas -- npx -y @vincweb/code-atlas mcp
```

writes `.mcp.json` at the project root — commit it, and every Claude Code session on the project
gets the tools below. `npx -y @vincweb/code-atlas` runs the version the project installed when it
has one. The file is the generic form, for any MCP client that starts servers over stdio:

```json
{
  "mcpServers": {
    "code-atlas": { "command": "npx", "args": ["-y", "@vincweb/code-atlas", "mcp"] }
  }
}
```

For yourself, on every project, `-s user` instead of `-s project`. Without `-s`, Claude Code
keeps it for you and this folder only. The server starts where Claude Code runs, so start Claude
Code at the project root; `--root` names another project, and each tool also takes a `root`.
`claude mcp list` tells whether it connects.

`code-atlas mcp` speaks the Model Context Protocol on stdio — no dependency, the protocol is a few
JSON lines. The tools:

| Tool         | What it answers                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `overview`   | the scores per family, every rule with its count, the packages of a monorepo, the recent history                                     |
| `violations` | the violations at `file:line`, filtered by rule or file glob, capped with the total                                                  |
| `edges`      | the dependencies between features with the imports behind each — the red ones by default — or the foreign keys of the database graph |
| `feature`    | one feature: its layer, files, coupling, edges in and out                                                                            |
| `check`      | the ratchet against the baseline, as `--check` does; `commands: true` runs the command rules too                                     |
| `config`     | the format of `code-atlas.json` and the effective config, to read before editing it                                                  |
| `describe`   | what `code-atlas describe` prints                                                                                                    |

Every tool analyses the project afresh, so a call takes what an analysis takes: a few seconds on
a large project. In a monorepo, `package` scopes `overview`, `violations` and `edges` to one package.

## CI

```sh
npx @vincweb/code-atlas --update-baseline   # whenever you accept the current state
npx @vincweb/code-atlas --check             # fails when any rule has more violations than the baseline
```

The baseline lives in `.code-atlas/baseline.json` — commit it. The page writes it at its first
analysis of a project that has none, with the static rules' counts, as
`--update-baseline --skip-commands` would, and never replaces one already there; `--check` writes
none, so a CI without a committed baseline still fails on any violation. Runs land in `.code-atlas/runs/`,
with the history and Strix's reports: per machine, never committed. The page's analysis and
`--update-baseline` add `/.code-atlas/runs/` to the project's `.gitignore` when git does not ignore
that folder yet — one line appended, the others untouched, nothing written twice — so there is
nothing to commit after an analysis but the `.gitignore` itself, once. `code-atlas.json` and the
baseline stay versioned; a `.gitignore` that hides the baseline gets a warning, never a rewrite. A rule the baseline has no count for — one you just added, or a new default
after an upgrade — is reported as a warning and not checked until you record the baseline again;
command rules are the exception, a failing lint fails whatever the baseline says.

`--format` picks what `--check` prints, for the machine reading it:

| Format   | What it prints                                                                                                                                                             |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `text`   | the report above, the default                                                                                                                                              |
| `json`   | one document on stdout — scores, rules with their violations, packages, regressions — the report on stderr                                                                 |
| `github` | the report, plus one error annotation per regressed rule and one on each of its violations (ten at most, the runner's limit), and a table of the scores in the job summary |
| `sarif`  | SARIF 2.1.0 on stdout, every violation of every rule that ran, for code scanning                                                                                           |

```yaml
- run: npx @vincweb/code-atlas --check --format github
```

shows a regression inline in the pull request, on the lines of its new violations. For every
violation — new or old — as a code scanning alert, with the new ones flagged on the pull request by
GitHub itself, upload the SARIF:

```yaml
- run: npx @vincweb/code-atlas --check --format sarif > code-atlas.sarif
  continue-on-error: true
- uses: github/codeql-action/upload-sarif@v3
  with:
    sarif_file: code-atlas.sarif
```

Paths in both are relative to `GITHUB_WORKSPACE`, so `--root apps/web` still lands on the right
file.

### History

Every analysis the page makes, and every `--check`, records the scores of the commit in
`.code-atlas/runs/history.jsonl` — one line per commit, the latest state of it. The Overview draws
the curve of the overall score over the last commits, `describe` prints it, and the `overview` MCP
tool returns it. The file lives under `runs/`, so it stays per machine: in CI it is written and
forgotten, on your machine it is the history of your work on the project.

Each entry names its branch, and the page, `describe` and the MCP tools show only the history of
the branch checked out. Off the default branch (the one `origin/HEAD` names, else `main` or
`master`), the header shows the branch in the warning colour and says the scores are that
branch's: you can analyse a branch, you just know you are.

## Security

A `code-atlas.json` names commands to run, like a `package.json` names scripts: only open projects
you trust. Nothing runs when a page opens; running is a click, refused to any other origin. The
server answers only to `localhost` unless `--host` exposes it, and the page reads no dotfile,
nothing in `node_modules` and nothing outside the project — not even through a symlink.

## Development

```sh
pnpm install
pnpm dev --root ../some-project   # API on :4800 with reload, page on :4801
pnpm check                        # lint, types, tests, build
node scripts/readme-images.mjs    # regenerate docs/media from examples/tidy-shop (needs Chrome)
```

[docs/design.md](docs/design.md) records the decisions and the alternatives they beat. The only
bundled package is [drizzle-graph](https://github.com/Vincweb/drizzle-graph), a dev dependency
tsup inlines, so the published package still has no runtime dependency.

## License

MIT
