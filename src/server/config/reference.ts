export const CONFIG_REFERENCE = `# code-atlas.json — format reference

code-atlas.json sits at the project root. Plain JSON, no comments. Every key is optional.

## Keys
- include: string[] — globs of the files to analyse. Default ["src/**"], or ["**"] without a src folder.
- exclude: string[] — globs to skip. Default tests, *.d.ts, node_modules, dist.
- tsconfig: string — the tsconfig used to resolve imports; its "references" are followed. Default "tsconfig.json". In a monorepo, the name of each package's tsconfig.
- workspaces: string[] — the package folders of a monorepo: "apps/*", "!apps/legacy". Default: the "packages" of pnpm-workspace.yaml, or the "workspaces" of package.json; [] analyses the root as one project. A folder counts when it holds a package.json and the tsconfig.
  - Every package is analysed in one pass, each file with its own package's tsconfig; an import of another package through node_modules is an edge to its sources.
  - Default include and features apply inside each package: "apps/*/src/**", "apps/web/src/*".
  - Feature ids keep the full path ("apps/web/src/views"), so layers and rules can name one package or all: "apps/*/src/views".
- features: string[] — ordered patterns grouping files into features.
  - "*" binds exactly one folder and the file must sit deeper: "src/components/*" makes one feature per subfolder of src/components.
  - A pattern without "*" names a file or a folder literally: "src/routes".
  - The first matching pattern wins; a file no pattern matches belongs to its parent folder.
  - Feature ids are paths: "src/components/board", "src/lib", "src".
- docs: string[] — where a feature's doc is, in order; the first Markdown file found wins. "{feature}" is the feature id, "{name}" its last folder. Default ["{feature}/README.md", "{feature}/AGENTS.md", "{feature}/CLAUDE.md"]; for docs kept apart: "docs/features/{name}.md", ".kiro/specs/{name}/design.md".
  - A doc may open with a front matter — "description", "owner", "status", "title" — which the page and the "feature" MCP tool show; without one, its first heading and paragraph stand in.
  - In a monorepo, a package's doc is looked for the same way, with the package folder as "{feature}".
- layers: { "name": string, "features": string[], "siblings"?: boolean }[] — from the top of the stack to the foundation.
  - "features" are globs over feature ids: "src/lib/*", "src/{pages,routes}".
  - A feature belongs to the first layer that matches it; a feature in no layer is "unlayered".
  - "siblings": true means the features of that layer must not depend on each other.
- allow: [from, to][] — pairs of feature-id globs accepted despite the layers (drawn dashed, never a violation).
- rules: Rule[] — when present, replaces the default rule set entirely.
- ai: { "model"?: string, "language"?: string } — defaults for "ai" rules: "sonnet", "English".
  - "model" is what Claude Code's --model takes: an alias ("opus", "sonnet", "haiku", "fable"), which follows the latest model of its line, or a full model name to pin one.
- database (beta): the Drizzle schema, read as source from the first drizzle.config.* found under the project (or its workspace).
  - "config": path of the Drizzle config to read, relative to the project root, when several exist.
  - "features": { "name": string, "tables": string[] }[] — ordered globs over table names ("customer_*", "backoffice.*"); the first match wins. A table no pattern matches is grouped by the first word of its name.
  - "layers": same shape as the top-level layers, over database feature names.
  - "allow": [from, to][] pairs of database feature globs.
  - "junctions": string[] — table names (globs) to treat as junction tables, beyond those detected (two foreign keys to distinct tables under one composite primary key or unique constraint).

## Edges between features (type-only imports are ignored)
- down: to a lower layer — normal.
- up: to a higher layer — reported by the "layers" rule.
- mutual: both directions exist (unless the two features sit in different layers, where one direction is "up") — reported by "mutual". Without any layer, every pair importing both ways is mutual.
- sibling: inside a "siblings" layer — reported by "siblings".
- lateral: inside a normal layer. allowed: listed in "allow". unlayered: one end has no layer.
- junction (database only): every foreign key behind the edge belongs to a junction table — the accepted way for two features to meet.

## Rules
Every rule: { "id": unique string, "family": "architecture" | "clean-code" | "tooling" | "ai" (or any name), "severity": "critical" | "high" | "medium" | "low", "kind": one of the kinds below, "title"?: string }, plus the fields of its kind:
- "layers" — upward edges.
- "mutual" — mutual edges.
- "siblings" — sibling edges.
- "no-cycle" — import cycles between files (static imports and re-exports).
- "forbid-import" { "from": glob, "to": glob, "types"?: boolean } — an import from a file matching "from" to a file matching "to".
- "max-lines" { "max": number, "files"?: glob } — files longer than max lines.
- "complexity" { "max": number, "files"?: glob } — functions whose cyclomatic complexity exceeds max.
- "max-params" { "max": number, "files"?: glob } — functions with more parameters than max.
- "pattern" { "pattern": regex, "flags"?: string, "files"?: glob, "exclude"?: glob } — code that must not appear; one violation per match.
- "docs" { "features"?: glob } — features without a doc (see "docs"), those whose id matches "features" when given; one violation per feature.
- "db-layers", "db-mutual", "db-siblings" — the same three over the database feature graph, where an edge is a foreign key from a table of one feature to a table of another. Beta: scored in their family, never in the overall score, never in --check.
- "command" { "run": string, "timeoutSec"?: number } — a shell command run in the project; fails on a non-zero exit (lint, type check, tests).
- "ai" { "prompt": string, "files"?: glob, "model"?: string } — Claude reads the code read-only and reports findings for the prompt.
- "dependency-updates" — one violation when neither Dependabot (.github/dependabot.yml) nor Renovate (renovate.json, .renovaterc*, .github/renovate.json, "renovate" in package.json) is configured.
- "outdated" { "timeoutSec"?: number } — run on demand: npm outdated or pnpm outdated, one violation per dependency behind its latest major (or minor below 1.0) or deprecated. Needs the network; never in --check, since a release upstream must not fail an unchanged CI.
- "duplication" { "timeoutSec"?: number } — run on demand and by --check: the jscpd installed in the project (never downloaded) over the included folders, one violation per block of code written twice, both places given. jscpd's own config (.jscpd.json) sets what counts as a block. Until a baseline holds the rule, --check reports it without checking it. Added by default when the project has jscpd.

Scoring: a rule scores 100 × 0.5^(violations / half-life), half-life 1, 3, 6, 12 for critical, high, medium, low. A family is the severity-weighted mean of its rules (8, 4, 2, 1).

In a monorepo, a violation counts against the package of its file (an edge: the importing file; a cycle: the package holding all of it, else none). Each package is scored on its own violations, over the rules whose "files" (or "from") match some of its files. A rule's score for the whole repository is the mean of its packages' scores weighted by their lines, times the score of the violations no package owns. --check also fails when one package has more violations than its own baseline.

## Example
{
  "features": ["src/components/*", "src/lib/*", "src/*"],
  "layers": [
    { "name": "Screens", "features": ["src", "src/{routes,pages}"] },
    { "name": "Features", "siblings": true, "features": ["src/components/*"] },
    { "name": "Foundation", "features": ["src/lib", "src/lib/*"] }
  ],
  "allow": [["src/lib/api", "src/lib/http"]],
  "rules": [
    { "id": "ARCH-LAYERS", "family": "architecture", "severity": "high", "kind": "layers" },
    { "id": "ARCH-MUTUAL", "family": "architecture", "severity": "medium", "kind": "mutual" },
    { "id": "NO-UI-IN-LIB", "family": "architecture", "severity": "high", "kind": "forbid-import", "from": "src/lib/**", "to": "src/components/**" },
    { "id": "CC-COMPLEXITY", "family": "clean-code", "severity": "medium", "kind": "complexity", "max": 15 },
    { "id": "TL-LINT", "family": "tooling", "severity": "high", "kind": "command", "run": "pnpm lint" }
  ]
}
`
