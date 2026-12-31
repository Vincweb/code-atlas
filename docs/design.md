# Design

Decisions and external facts only — the code says what it does.

## Shape

A CLI that starts a local `node:http` server and serves a React page built by Vite, like
drizzle-graph and claude-context-viewer. **Zero runtime dependencies.** The project shown is in the
URL (`/project?root=<path>&tab=<tab>`), never in the server's memory.

## The page: a side menu, and the projects first

- **A project's pages sit in a side menu**, grouped by what one comes for: Overview, then
  Understand (Graph, Docs, Metrics, Database), then Fix (Rules, AI audits, Security), Config at the
  foot. Nine tabs in a row no longer fitted a 1440 px window in French and scrolled sideways, which
  hid the last ones with their counts. The menu folds to a rail of icons, where a dot stands for a
  count that asks for a look; under 1024 px it is a drawer. The URLs did not change: `tab=` still
  names the page, so a saved link opens what it opened.
- **The folder's path left the title line** for the project switcher at the head of the menu: it
  took the width of the page to say what the project's name already says.
- **The start page lists the recent projects first**, each with how it stood at its last analysis:
  scores per family, failing rules, results older than the code, the move since the baseline. They
  are kept in the browser (`localStorage`, the last eight), so the page says it without analysing
  anything; an entry saved by an earlier version shows what it has. The pitch keeps the place of
  the projects only on a first launch, and the folder explorer is always open beside them.

- **The Overview answers in one screen**: the score and its move since the baseline, the families,
  a table of the failing rules that weigh most with what fixing each brings, and what is left to
  set up. What a rule means and how to fix it moved to the rule's own page, one click away: said
  under every priority, it pushed the families below the fold.
- **The history draws two lines when the analyses did not score the same families.** A `--check`
  without the commands records two families, the page that counted the audits records four, and
  their overall scores drew a drop the code never made. The solid line is the mean of the families
  every analysis shown scored; the recorded scores stay beside it, dotted. With the same families
  everywhere there is one line.
- **The default rule on `any` has a name.** A pattern rule is titled by its expression, which
  reads as noise in a list; the one pattern code-atlas ships is recognised and named.

- **A rule is read beside the list, and its code beside its cases.** The Rules page was a stack of
  cards to unfold, and a file opened in a window over the page: reading the next case meant closing
  it, finding the case, opening again. Now the list stays on the left, the rule the URL names shows
  on the right, and its cases sit next to the code of the one being read, where J and K step to the
  next and the previous. A narrow window shows the list or the rule, not both.
- **The page links to the editor, it does not start it.** « Open in VS Code » is a link in the
  scheme the editor registered (`vscode://file/…:line`); which editor is a choice kept in the
  browser. The server spawns nothing and gains no route, and the browser asks before it follows
  the link.
- **A file opened from another page docks on the right**, without a backdrop: the page stays
  readable and usable beside it.
- **An audit's findings have one presentation**, the Rules page's. The AI audits page keeps what
  is its own (the prompt, the cost, the run) and links to the findings.
- **Code is coloured by a few lines of regular expressions**, not a parser: comments, strings,
  keywords and numbers, which is what telling code from prose at a glance takes. A grammar would
  be a dependency.

- **The search shows, it does not run.** ⌘K (Ctrl K off a Mac) finds the features, the files,
  the rules and the pages of the project in view. Choosing a result shows it: a feature in the
  graph, a file in the panel, a rule on its page. Three results act, and none spends anything:
  analyse again, check like the CI, open another project. A command, an AI audit or a scan is
  reached from the search and still started on its own page, by a click. On the start page there
  is no project to search, so the same key leads to the filter of the folders.
- **Checking from the page writes nothing.** « Check like the CI » answers what
  `--check --skip-commands` would: the regressions against the baseline, the rules the baseline
  never counted. It records no point in the history and no baseline, so asking twice changes
  nothing, and it says which commands it left out.
- **What the graph shows is in its URL**: the feature selected (`node`), the edges kept
  (`edges=problems`), the weight a plain edge needs (`min`), and only what differs from what the
  graph shows by itself. A link made on older code still opens: a feature that is gone is no
  selection, a threshold stays within the graph's weights. Selecting a feature is a step one can
  go back from; a filter replaces the entry. The database's graph keeps its state in memory: it
  shares its page with other views.

- **Duplicated code is jscpd's job.** The `duplication` rule runs the jscpd of the project's
  `node_modules` and reads its JSON report, written outside the project and removed after. It is
  never downloaded: without it the rule is an error that says how to add it, and the Rules page
  suggests it with the commands to copy, installing nothing and writing no config. The report
  decides, not the exit code, since a threshold in the project's jscpd config may fail a run whose
  report is whole. A block is told from its first place in path order and the list is sorted, so
  two runs over the same code store the same thing.
- **It is its own kind of rule, not a command**, because of how a baseline treats a rule it never
  counted: a command compares with zero (a red lint stays red), every other kind is reported and
  not checked. Duplicated code is there before the rule is, so as a command it would turn every
  CI red on the day of the upgrade. As a kind of its own it waits for a baseline, then guards
  against new blocks; and while it waits, a CI without jscpd is not failed by it either.
- **Both places of a block are shown**, one at a time under two names in the bar, each with its
  lines marked. The first place stays the violation's file and line, so the editor link, the
  package that owns it and the files gone since the run keep working as for any rule.

## TypeScript comes from the analyzed project

The engine loads `typescript` with `createRequire(<root>/package.json)`, so it parses and resolves
with the compiler the project itself uses — its `paths`, its `references`, its module resolution.
No type checker: `createSourceFile` and `resolveModuleName` only, which keeps an analysis to seconds.

Consequence: a project without `typescript` installed cannot be analyzed, and TypeScript 7 (the Go
port) ships no compiler API — such a project is refused with a named error.

## The config decides what is red

`code-atlas.json` at the project root, JSON so that loading it needs nothing.

- **Features**: without a config, a folder under `src` holding three subfolders or more is split
  into one feature per subfolder (`src/components/*`), everything else is one feature per folder.
  Ordered patterns; `*` binds exactly one _directory_ segment and the file must sit
  deeper than it; first match wins; a file nothing matches belongs to its parent directory. A
  pattern without `*` names a file or a folder literally.
- **Layers**: ordered top → bottom; a layer lists feature globs; `siblings: true` marks a layer whose
  features should not depend on each other.
- **Edge classes**: `allowed` (listed in `allow`), `mutual` whenever both directions exist outside
  two different layers — with or without layers, a pair that knows each other is a smell —
  `unlayered` (either end in no layer while layers exist — shown, never a violation), `down`, `up`,
  and inside one layer `sibling` or `lateral`. Without any layer, every other edge is `down`. Three rules read them: `layers` reports `up`, `mutual` reports `mutual`, `siblings`
  reports `sibling`. Kept apart so a config can mirror a lint that forbids climbing a layer without
  forbidding two features of one layer from knowing each other.
- Type-only imports vanish at build time and couple nothing: counted, never an edge.

Without a config, defaults apply and the page offers a generated draft — layers from the longest
path in the condensed feature graph — to copy and correct.

## Monorepos: one pass, scored per package

- **One engine pass, not one per package.** Every package's tsconfig is loaded into one list of
  projects, each file resolved with its own package's options (its `paths`), into one file set with
  root-relative paths and one graph. Then everything is partitioned by package. N analyses would
  lose the edges between packages, which are the point of a monorepo's graph.
- **Packages are what the package manager says**: `pnpm-workspace.yaml`'s `packages`, read by hand
  (no YAML dependency), else `package.json`'s `workspaces`; `!pattern` takes folders out. A folder
  counts when it holds a `package.json` and the tsconfig: config packages without code
  (`eslint-config`, `typescript-config`) drop out. The root counts as a package of its own (`.`) when
  its tsconfig holds files no package does.
- **Imports through node_modules.** A workspace package is linked into `node_modules`, so
  TypeScript resolves `@acme/ui` to its real source and still flags it `isExternalLibraryImport`.
  The analyzed file set decides whether an import is an edge, not that flag.
- **Ownership.** A violation counts against the package of its file; an edge, against the importing
  file's; a cycle, against the package holding all of it, else none. A rule narrowed by `files`
  (or `from`) applies to the packages with a matching file, so a frontend-only rule does not lift
  every backend package to 100. Violations are kept up to 500 per package, so a package's page shows
  its own and not the remains of the whole list.
- **Scores.** A package is scored on its own violations with the usual formula. The repository's
  score of a rule is the mean of its packages' scores weighted by their lines, times the score of
  the violations no package owns. The half-lives were set for one project: summed over ten apps,
  every monorepo would score near zero whatever its health. Outside a monorepo nothing changes.
  The server sends each rule's score, so the page never recomputes it from a count.
- **The page scopes, the server does not.** One analysis carries every package's scores, figures
  and distributions; the page derives a package's view from it (`?pkg=apps/web`), so switching
  package is instant and every tab works unchanged. Config and Security stay project-wide.
- **`--check`** keeps the repository's ratchet and adds one per package, recorded in the baseline's
  `packages`: fixing two violations in one package does not pay for adding one in another. A
  baseline recorded before packages existed is only checked as a whole.
- **Commands** run once at the root. turbo prefixes a task's lines with `<package>:<task>:` and
  `pnpm -r` with `<folder> <script>:`, and the paths after the prefix are relative to that package:
  they are mapped back before the file is checked to exist. ESLint's stylish format, a file on its
  own line and its messages under it, is read too.

## Two kinds of rules

- **Static** (`layers`, `siblings`, `no-cycle`, `forbid-import`, `max-lines`, `complexity`,
  `max-params`, `pattern`): computed on every analysis, reproducible.
- **Run** (`command`, `ai`, `outdated`): they execute something, so they run on an explicit click
  or under `--check` (`outdated` never: it reads the registry, whose answer changes with no commit),
  never when a page opens. A `code-atlas.json` from a cloned repository is code
  execution, like its npm scripts. The routes that run are refused to other origins
  (`Sec-Fetch-Site`), and a server bound to loopback answers no `Host` but a loopback name — a
  page whose domain was rebound to 127.0.0.1 would otherwise pass as same-origin. Results are kept under `.code-atlas/runs/`, keyed by the rule's hash, and
  marked stale when the commit moved.
- **A stale result still counts, and says so.** Leaving it out would drop the tooling and AI
  families from the score at every commit and lift the number without anything being fixed. The
  page shows its age wherever it shows the result, and the Overview says how many results are
  older than the code. A finding whose file is gone since is marked when the run is read, never in
  the stored run, since the file may come back; it is shown without a link, and `/api/file` says
  when a file is missing so that the viewer offers no retry that cannot succeed.
- **A run belongs to the server, not to the page.** The first versions streamed a run over
  server-sent events and cancelled it when the stream closed, so leaving the tab killed an audit
  minutes in, and a "run them all" queue lived in the component and died with it. The server now
  keeps the runs of each project — `POST /api/run` queues rules, `GET /api/runs` lists them,
  `POST /api/run/cancel` stops one or all — and the page polls the list while one is active, once
  for every tab. One run at a time per project: two audits at once would compete for the same
  login, and a lint next to a test run for the same CPU. A finished run's output stays until the
  rule runs again; a cancelled one keeps the previous result on disk; stopping the server cancels
  them all, so no `claude -p` outlives it.

## AI rules run Claude Code headless

`claude -p` with `--output-format stream-json --verbose`, `--json-schema` (the findings land in the
`result` event's `structured_output`), `--tools Read,Grep,Glob`, `--strict-mcp-config`,
`--disable-slash-commands`, `--no-session-persistence` and `--model`. It uses the user's own
Claude Code login; the tool handles no key. The child's environment drops `CLAUDECODE` and
`CLAUDE_*`, which mark a nested session.

The config holds an alias (`sonnet`, `opus`…), never a version: Claude Code resolves it, so a new
model needs no release of code-atlas. What an alias stood for on a given day is read from the
stream's `init` event and kept with the result, since the alias alone cannot tell a reader which
model wrote the findings. For the same reason the Security page names no model for Strix and links
to Strix's own list: the example it once carried was two generations old within a year.

No spending cap. The first versions passed `--max-budget-usd` and asked the user to confirm a
number per audit; it is their own login and their own plan, and nobody tuned the knob — it only
cut audits short. No cost is shown either: Claude's `total_cost_usd` is an estimate at API
prices, which on a subscription is not what the user pays, and a figure that looks like a bill
but is not one misleads. Runs recorded before carry it; it is dropped when they are read. A
`budgetUsd` in an older config is accepted and ignored, so the config keeps loading; the schema no
longer offers it, since the schema says what to write and the loader forgives what was written.

## Score

Per rule: `100 × 0.5^(violations / half-life)`, half-life by severity — critical 1, high 3, medium
6, low 12 — so a score never reaches zero and every fix shows. Per family: the mean of its rules
weighted 8 / 4 / 2 / 1 by severity, over the rules that have a result. Overall: the mean of the
families. One global number alone hides which family regressed, so the page leads with families.

A move is measured on the families both sides scored. Two analyses do not always count the same
families: a baseline never holds the AI audits (see `--check`), and one recorded with
`--skip-commands` holds no command. Subtracting two overall scores then reports a drop no change
in the code made: code-atlas on itself read "-12 points since the baseline" above four family
cards that each read "same as the baseline". So the Overview compares the mean of the common
families, names the ones left out, and does the same between the last two points of the history.
A move is coloured by its direction, never by the band of the score it lands on: a drop to 85 is
still a drop. It stops at families: a rule added to a family since the baseline still moves it.

## `--check`

Compares every non-AI rule's violation count with `.code-atlas/baseline.json` and fails on any
increase — a ratchet. Without a baseline, any violation fails. `--update-baseline` writes the
current state. AI rules never gate: two runs on the same commit can differ.

A static rule the baseline never counted is reported — a warning in the text, a `::warning` on
GitHub, `newRules` in JSON — and not checked until the baseline is recorded again. Every static
rule is counted when a baseline is recorded, so a missing one was added since: to the config, or
to the defaults by a newer code-atlas, and an upgrade must not fail a CI whose code did not move.
The alternative, a missing count read as zero, did exactly that. Command rules keep comparing
with zero: a baseline recorded with `--skip-commands` lacks them, and a red lint stays red.

### The first baseline

The page's first analysis of a project without `.code-atlas/baseline.json` writes one, so the
Overview measures from the first day instead of waiting for a `--update-baseline` nobody had run.
Only the recorded analysis (`/api/analysis`, the one that writes the history) does it; `describe`
and the MCP read tools write nothing, and `--check` and MCP `check` do not either: a CI whose
baseline was never committed would otherwise write a fresh one on every run and pass forever,
and the CI is not detected from the environment (see `--format`). Without a baseline, `--check`
still fails on any violation. The file holds what `--update-baseline --skip-commands` would: the
static rules' counts, the scores over them and each package's, never a stored command run, which
may be stale and was not run for this. It is created, never replaced: an existing file is kept
even when it does not parse — a baseline mid-merge is the user's, not a missing one.

## Writing into the project

One route writes, and only on a click: `POST /api/config/create` turns the draft into
`code-atlas.json`, refuses other origins, and never overwrites a file (`wx`). Everything else the
tool writes lives under `.code-atlas/`: the runs and the history, and the first baseline, which
`/api/analysis` creates the same way (see `--check`) — with one exception, the `.gitignore`.

### Ignoring the runs

Someone who watches many projects should not have to commit after every analysis. So the recorded
analysis (`/api/analysis`) and `--update-baseline` append `/<state>/runs/` to the project's
`.gitignore`, after a comment that says why, when `git check-ignore` says that folder is not
ignored yet, by any rule in any ignore file. The other lines are never touched and nothing is
written twice. Only `runs/`: the config and the baseline are the project's, and a CI without the
baseline fails on any violation. A rule that already hides the baseline (`.code-atlas/` whole) is
the user's and stays; the page shows a warning, `--update-baseline` prints it. Nothing is written
outside a git repository, for a `--state` outside the project, by `--check` (a CI checkout would
only turn dirty) or by `describe` and the MCP tools, which write nothing.

## Database (beta)

A project with a `drizzle.config.*` gets a Database tab: the schema as a diagram, the feature
graph of the schema, the migration DAG. Decisions:

- **Static, from the source.** The config is read as text for `schema`, `out`, `dialect` and
  `casing` — it is user code that loads `.env` and credentials — and the schema files it names are
  parsed with the project's TypeScript (`createSourceFile`, no checker), following relative
  imports and re-exports from the entry so a barrel works. Nothing connects to a database and
  drizzle-kit never runs. Symbols are matched across files by name, through each file's relative
  imports; snapshots carry no `file:line`, so they are not the source.
- **Found under the project, then under its workspace.** A package often uses a sibling's schema
  (`apps/backend` and `packages/db`), so the walk falls back to the nearest ancestor holding
  `pnpm-workspace.yaml` or `.git`. `database.config` names one explicitly. A schema file outside
  the project shows as text: `/api/file` keeps refusing it.
- **Tables group into features by the first word of their name**, singular and plural together,
  unless `database.features` says otherwise. The alternative — the file's folder — collapses a
  flat `schema/` of 250 files into one feature. The draft config writes the guess out as patterns
  to correct.
- **The same edge classes and rules.** An edge is a foreign key from a table of one feature to a
  table of another, classified by `classify` with `database.layers` and `database.allow`; the three
  `db-*` rules mirror `layers`, `mutual` and `siblings`. One class is new: `junction`, for an edge
  every key of which belongs to a junction table — at least two keys to distinct tables, and a
  composite primary key or unique constraint covering two of them, or a name in
  `database.junctions`. A junction edge is never red and never counts toward `mutual`: it is the
  accepted way for two features to meet. A 1:N key down a layer is normal; routing it through a
  junction would lose the "exactly one" guarantee, so "only through junctions" applies to siblings
  and to pairs, not to the stack.
- **Beta means: never a gate.** The `db-*` rules score their family, which the page marks beta and
  the overall score leaves out, and `--check` and the baseline skip them. A project with a Drizzle
  config and no `code-atlas.json` would otherwise fail CI on the day the tab appears.
- **drizzle-graph draws the migrations.** Its `createScanner` is bundled from a dev dependency, so
  the package keeps zero runtime dependencies. Only `buildGraph` and `readMigrationSql` are
  called — `runDrizzleCheck` spawns drizzle-kit. The graph is a route of its own
  (`/api/migrations`, lazy, guarded like `/api/file`), the folder taken from discovery, never from
  the query. The v0 layout (`meta/_journal.json`) is named, not drawn.

## Feature docs live next to the code

A feature's doc is a Markdown file in its folder — `README.md`, then `AGENTS.md`, then `CLAUDE.md`
— found by convention, not declared. Renaming or deleting the folder takes the doc with it, GitHub
shows it when the folder is browsed, and coding agents already read the nearest `AGENTS.md` or
`CLAUDE.md`: one file serves the reader and the agent. A project that keeps its docs apart — spec
tools write `specs/<feature>/` or `.kiro/specs/<feature>/` — lists its own paths in `docs`, with
`{feature}` and `{name}`; the first file found wins.

- **The definition is a front matter.** `description`, `owner`, `status`, `title`, read by hand
  like `pnpm-workspace.yaml` — no YAML dependency, `key: value` lines and folded block scalars.
  Without one, the first level-1 heading and the first paragraph of prose stand in. The
  description shows in the graph's panel, `describe` and the `feature` MCP tool, which also
  returns the text: the doc feeds the agent that edits the feature, not only the page.
- **Read at analysis, served by feature.** The analysis carries each doc's path and definition,
  not its text; the page reads the text from `/api/doc?feature=`, guarded like `/api/file`. The
  server rebuilds the path from the config, never from the query, so a dot folder can be read
  (`.kiro`) where `/api/file` refuses one: only Markdown, inside the project once links are
  followed, outside `node_modules`.
- **Rendered without HTML or images.** A README from a cloned repository is untrusted, on a page
  whose routes run commands: raw HTML is dropped, not rendered. A remote image would tell its host
  the project was opened, so an image shows its alt text. A relative link opens its file in the
  viewer. The renderer (react-markdown, remark-gfm) is a dev dependency bundled into the page.
- **A rule, low.** `docs` reports each feature without a doc — never a package — against the
  package that holds it, narrowed by a glob over feature ids. It sits in the architecture family
  at low severity: a missing doc is a gap, not a fault, and a family of its own would weigh as
  much in the overall score as all the architecture rules together. A project on the default
  rules gains it; a baseline recorded before has no count for it, so `--check` warns about it
  without failing until the baseline is recorded again (see `--check`).

## Handing work to Claude Code

A prompt is offered two ways: copied, or opened in the Code tab of the Claude desktop app through
its `claude://code/new` link (`q` = the prompt, cut at about 14,000 characters; `folder` = the
project's absolute path, which the app asks to confirm). The prompt is filled in, never sent. The
copy button stays as the fallback for anyone without the desktop app.

## Security tests run Strix, outside the score

Strix is a Python CLI that drives LLM agents inside Docker; code-atlas runs it as a process, like
`claude -p`, and bundles nothing. A scan is not a rule: it takes minutes to hours, costs money, and
two runs on one commit find different things, so it has its own tab and stays out of the score and
`--check`, like the AI rules.

- **A copy, not the project.** Strix mounts local targets writable and has no read-only switch, so
  the scan targets a temporary copy: `git ls-files -co --exclude-standard`, or a walk without git,
  minus `.code-atlas`, `strix_runs`, `node_modules` and symbolic links, deleted afterwards. The copy
  has no history, hence `--scope-mode full`.
- **Owned by the server, not the page.** The rules stream one run per open `EventSource` and
  closing it cancels; a 30-minute scan would die when the user switches tabs. The server keeps one
  scan per project, the page polls `GET /api/security` while it runs, and stopping is a `POST`.
  Shutting code-atlas down stops it.
- **Progress from files, not stdout.** Headless Strix draws a rich panel meant for a terminal; the
  run's `run.json` (status, cost) and `vulnerabilities.json` (findings) are read every two seconds
  instead. The run folder is the one that appears in `strix_runs/` — Strix has no `--run-name`.
  Strix starts in `<state>/runs`, so its reports land under the folder the README says to ignore.
- **Stopping** sends SIGTERM to the process group — Strix's handler marks the run interrupted and
  tears its sandbox down — and SIGKILL only 20 seconds later. A run still marked running that no
  scan drives reads as interrupted.
- **Telemetry** is turned off with `STRIX_TELEMETRY=0` unless the user set it, in keeping with a
  tool where nothing leaves the machine but what a scan or an audit sends to its model.
- Paths in findings are relative to Strix's workspace (`<name>/src/a.ts`, `/workspace/<name>/…`);
  they are mapped back to the project and checked to exist before the page links them.

## `--format`: the report for the machine reading it

`--check` prints a text report for a human in the log. `--format json` prints one document on
stdout and sends the text report to stderr, so `> report.json` works without parsing around
progress lines. `--format github` keeps the text on stdout and adds GitHub Actions workflow
commands — one `::error` per regressed rule and one per violation of those rules with a file, ten
at most since the runner drops the rest — and a Markdown table of the scores appended to
`$GITHUB_STEP_SUMMARY`. `--format sarif` prints SARIF 2.1.0 with every violation of every rule that
ran, not only the regressions: code scanning keeps the alerts and tells new from old itself, which
the count-only baseline cannot. Severity maps to level — critical and high `error`, medium
`warning`, low `note` — and a violation without a line (a cycle, a file over the limit) gets a
location without a region, since `startLine` may not be 0. Paths are made relative to
`GITHUB_WORKSPACE` (else the working directory), because `--root apps/web` makes the violations'
paths relative to the package, and an annotation on `src/a.ts` would point nowhere. No automatic
detection of the CI from the environment: a format is asked for, like everything else.

## History: one point per commit

The README promised to show what degrades, and a single number cannot: the page recorded one
analysis, the baseline one snapshot. Now `.code-atlas/runs/history.jsonl` keeps the scores of each
analysis — overall, per family, the counts per rule, per package in a monorepo — as JSON lines,
capped at 500. Written by the page's `/api/analysis` and by `--check` and `--update-baseline`, never
by `describe` or by the MCP read tools, which only read it (`check` writes, like the CLI). One
entry per commit: an analysis on the same commit as the last entry replaces it, so a day of
re-analyses is one point, the latest state of that commit. Under `runs/` because that folder is
already ignored (`git status --porcelain` lists untracked files, and a new file under
`.code-atlas/` would have marked every analysis dirty): the history is per machine, like a run.
A project that has not ignored the folder yet would still turn dirty on its second analysis, so
`gitState` leaves `.code-atlas/` out of what it counts as a change: the tool's own state never
dirties the project it measures. And since `/api/analysis` now writes, it refuses other origins
like every route that does. In
CI it is written and lost with the checkout; on a developer's machine it is their own history of
the project, which is the one they look at. The Overview draws a sparkline of the overall score,
scaled around the scores shown (never narrower than 20 points) because on a 0–100 axis a drop
from 79 to 72 is a flat line; a package's view reads each entry's `packages[dir]`.

### One history per branch

Switching branches mixed two lines of work in one curve: a feature branch's point sat between two
of `main`'s. `gitState` now reads the branch (`symbolic-ref`, or on a CI's detached HEAD
`GITHUB_HEAD_REF`, `GITHUB_REF_NAME`, `CI_COMMIT_REF_NAME`) and the default branch (`origin/HEAD`,
else a local `main` or `master`). Each entry records its branch and one point is per commit and
branch, so a branch cut from the last commit adds its own point instead of replacing `main`'s. The
file keeps every branch; the analysis returns only the checked-out branch's entries, and the
entries written before branches were count as the default branch's (every branch's when it is
unknown). Analysing another branch stays allowed: the page's header shows it in the warning colour
(the analysis carries `branch` and `defaultBranch`, not a warning), and `--update-baseline` warns
when it records a baseline off the default branch. `--check` does not: in CI a pull request is always off the default branch.

## Export: the page without its server

A cloud session has no `localhost` anyone can open, and its disk is gone with it. `code-atlas
export` writes the built page with a `Snapshot` — the answers of the read routes — in a JSON script
element. The client's one `read` function answers from it when it is there, so every tab is the one
the server feeds, not a second page to keep in step. What acts is hidden behind `isExport`.

One file rather than a folder of assets: browsers refuse module scripts from `file://`, and a single
file is what an artifact or a CI attachment takes. So the client is built as one script; the
Markdown renderer, once a chunk of its own, saved 150 kB on a page served from the same machine.

An exported page keeps its address in memory and puts only the tab in the hash: a sandboxed frame
lets nothing else through. The history sits beside the page, not only in it, so the next export can
carry it on without reading the page. A broken `history.json` stops the export instead of being
replaced: it may be the only copy.

A hosted dashboard the CLI pushes to was the alternative: accounts, tokens and a database to keep,
for a page one person reads.

## MCP server, by hand

`code-atlas mcp` serves the project to Claude Code and any MCP client over stdio: newline-delimited
JSON-RPC 2.0, `initialize`, `ping`, `tools/list`, `tools/call`, nothing else of the protocol. Written
by hand — the official SDK brings zod and a dozen packages, and the package has no runtime
dependency. stdout carries nothing but responses; the startup line and any log go to stderr. A
message without an id is a notification and gets no answer. Messages are answered in the order
they arrive, including parse errors, so a client reading a pipe sees a predictable stream.

The tools return JSON as text, each capped (50 violations, 40 edges, 10 imports behind an edge, 20
violations per rule in `check`) with the total alongside, so an answer never floods a context. They
reuse `analyzeProject`, `describeProject` and `runCheck`, so what Claude reads is what the page
shows; `package` scopes an answer through the same `scopeAnalysis` the page uses, which moved to
`shared/` for that. Every call analyses afresh — the design keeps no project in memory, and a cache
keyed on the working tree would need the walk the analysis makes anyway. A tool error (no such
feature, an invalid config) is a result with `isError`, listing what exists, so the model can
correct its call; a protocol error (unknown method, bad params) is a JSON-RPC error. The server
starts without a project, since a user-level config may serve several: then every tool needs its
`root`.

The install the README and the page lead with is `claude mcp add -s project`: the tool is a
devDependency of the project, so the server belongs to the project too — `.mcp.json` at the root,
committed, and every Claude Code session on the project gets the tools. The default scope would
have kept it in one user's `~/.claude.json`, for that folder only. The repository carries its own
`.mcp.json` on `pnpm exec tsx src/cli.ts mcp`, to run the server from source on itself.

## Context for an AI assistant

`code-atlas describe` prints the config reference and the project's state as plain text, the
recorded history included — the direction in one line. The
prompts the page hands to Claude Code cite it — with the CLI's own path, since the package may not
be installed where Claude runs — before and after editing, and carry a short summary of the state so
they still work if Claude does not run it. The page trims the summary to keep the whole prompt
under 5000 characters, well inside the link's 14,000.
