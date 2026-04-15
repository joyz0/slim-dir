# Slim CLI Design

## Goal
Build a React Ink based CLI tool that scans a user-specified base directory, identifies stale development projects, and helps the user reclaim disk space safely. The tool should especially support programmer workspaces where dependency and build output directories consume large amounts of space.

## Product scope
The first version targets macOS and provides an end-to-end TUI flow.

The tool should:
- Recursively scan a specified base directory for development projects.
- Support common project types: Node.js, Python, Java, Go, and Rust.
- Let the user choose which project types to scan via multi-select, with all types selected by default.
- Estimate each project's last-used time using a hybrid strategy.
- Show candidate projects for slimming, defaulting to those beyond a stale threshold while allowing the user to view all.
- Let the user choose per project whether to clean generated directories or delete the full project.
- Show a final confirmation list before any deletion.
- Move deleted paths to Trash instead of permanently removing them.
- When a full project with a git remote is deleted, record its git URLs in a unified manifest so the user can quickly clone it again later.

## Non-goals
The first version does not target Linux or Windows.
The first version does not perform permanent deletion.
The first version does not manage global language caches.
The first version does not attempt aggressive identification of unknown project types.

## User flow
1. Launch the tool with a base directory, for example `slim <baseDir>`.
2. If no base directory is passed, prompt for one in the TUI.
3. Show scan configuration:
   - Project type multi-select: Node.js, Python, Java, Go, Rust.
   - Default state: all selected.
   - Candidate visibility mode: stale-only by default, with an option to view all.
   - Sort mode: oldest last-used first by default.
4. Run a recursive project-root scan using a pruned traversal strategy.
5. Display discovered projects with progressively enriched metadata.
6. Let the user choose an action per project:
   - Skip
   - Clean generated dirs
   - Delete project
7. Show a final confirmation screen summarizing:
   - Number of generated-directory cleanups
   - Number of full-project deletions
   - Estimated reclaimed space
   - Number of git remotes that will be recorded
8. Execute actions by moving targets to Trash.
9. Show a result summary with successes, failures, reclaimed space, and manifest writes.

## Project detection
The scanner should detect project roots using language-specific markers.

### Node.js / JavaScript / TypeScript
Primary markers:
- `package.json`

Supporting markers:
- `pnpm-lock.yaml`
- `package-lock.json`
- `yarn.lock`
- `node_modules`

### Python
Primary markers:
- `pyproject.toml`
- `requirements.txt`
- `Pipfile`

Supporting markers:
- `poetry.lock`
- `.venv`
- `venv`

### Java
Primary markers:
- `pom.xml`
- `build.gradle`
- `build.gradle.kts`

Supporting markers:
- `.mvn`
- `.gradle`

### Go
Primary markers:
- `go.mod`

Supporting markers:
- `go.sum`

### Rust
Primary markers:
- `Cargo.toml`

Supporting markers:
- `Cargo.lock`
- `target`

### Git signal
`.git` acts as a supporting signal for project-ness and as the source for remote detection.

If a directory lacks clear language markers, it should not be treated as a supported project in the first version.

## Recursive scanning strategy
The scanner should use a pruned recursive traversal for acceptable performance in large developer workspaces.

### Two-phase scan
Phase 1: discover project roots
- Perform lightweight recursive traversal.
- Inspect only directory names and a small set of marker files.
- Record candidate project roots.

Phase 2: enrich discovered projects
- Compute last-used estimates.
- Detect generated directories.
- Compute sizes.
- Detect git remotes.

### Pruning rules
During traversal, do not recurse into heavy generated directories. Instead, record their existence and treat them as generated-dir candidates or size targets.

Pruned directories include:
- `node_modules`
- `.venv`
- `venv`
- `target`
- `build`
- `.gradle`
- `__pycache__`
- `.git`

### Nested projects
By default, once a directory is identified as a project root, the scanner should avoid continuing normal recursive discovery under that directory to reduce duplicate work.

However, the design should allow future exceptions for monorepos or workspaces. The first version can stay conservative and favor one normalized root over aggressive nested-project discovery.

## Last-used estimation
The tool should estimate `lastUsedAt` using a hybrid strategy.

### Priority order
1. Prefer access time from the project directory or key files if available and credible.
2. If access time is missing or unreliable, fall back to file-activity inference.

### Activity inference sources
Potential signals include:
- `.git` activity timestamps
- `package.json`
- language lockfiles
- source directories such as `src/` or `app/`
- other key project files for the detected language

The estimator should choose the best representative recent activity signal and store both:
- `lastUsedAt`
- `lastUsedSource` such as `atime`, `git activity`, or `source mtime`

## Candidate presentation and stale filtering
The tool should classify projects by coldness.

Suggested model:
- Cold
- Very cold
- Extremely cold

The UI should default to showing only projects older than the configured stale threshold, while letting the user switch to view all projects.

The UI should support sorting by:
- Oldest last-used first
- Largest reclaimable space first
- Largest total project size first

## Generated-directory cleanup targets
The cleanup action should be language-aware.

### Node.js
- `node_modules`

### Python
- `.venv`
- `venv`
- `__pycache__`

### Java
- `target`
- `build`
- `.gradle`

### Rust
- `target`

### Go
The first version should stay conservative.
It may mark obvious project-local generated outputs if clearly detected, but it must not delete global caches.

## Actions
Each project supports exactly one user-selected action:
- `Skip`
- `Clean generated dirs`
- `Delete project`

`Clean generated dirs` removes only language-mapped generated directories for that project.
`Delete project` removes the project root.

## Deletion behavior
Deletion must be safe by default.

Rules:
- Only move targets to Trash.
- Never permanently delete in the first version.
- Only allow deleting paths under the scanned base directory.
- Do not follow symlinks when deleting.
- Revalidate target existence immediately before deletion.
- Failure for one project should not block other projects.
- Result output must clearly report per-project success or failure.

## Git remote manifest
When a full project deletion succeeds and the project has git remotes, record it in a unified manifest.

### Manifest purpose
The manifest serves as a recovery list so the user can later clone deleted repositories back quickly.

### Storage
Store the manifest in the app's data directory on macOS.
A suitable file shape is a single persistent JSON file such as `removed-projects.json`.

### Record shape
Each manifest entry should include:
- `projectName`
- `originalPath`
- `language`
- `deletedAt`
- `lastUsedAt`
- `reclaimedBytes`
- `remotes` (for example `origin`, `upstream`)
- `preferredCloneUrl` (default to `origin` when present)

### Write rules
- Write only after a full-project deletion succeeds.
- Do not write manifest entries for generated-dir cleanup only.
- If git remote inspection fails, allow deletion to proceed but omit the git URL record.

## Internal architecture
Use a core-engine plus TUI-shell structure.

### Core modules
#### scanner
- Recursively traverses the base directory.
- Detects project roots.
- Applies pruning.
- Avoids duplicate project detection.

#### detector
- Identifies project language.
- Maps generated directories.
- Detects git remote configuration.

#### usage-estimator
- Computes `lastUsedAt`.
- Records the source of the estimate.

#### size-analyzer
- Computes total project size.
- Computes reclaimable generated-dir size.
- Supports progressive reporting so UI can update while analysis completes.

#### manifest-store
- Reads and writes the unified deleted-project manifest.

#### pruner
- Moves generated directories or project roots to Trash.
- Enforces deletion safety constraints.
- Returns structured per-target results.

#### ink-ui
- Collects scan options.
- Shows candidate projects.
- Allows per-project action selection.
- Presents final confirmation.
- Shows execution results.

## TUI structure
### Screen 1: scan setup
Fields:
- Base directory input or confirmation
- Multi-select project types, default all selected
- Candidate visibility mode
- Sort mode

### Screen 2: scan results
Per project show:
- Project name
- Path
- Language
- Last-used time
- Coldness level
- Total size
- Reclaimable size
- Git status
- Selected action

### Screen 3: final confirmation
Show summary counts and highlight full-project deletions separately from generated-dir cleanup.

### Screen 4: results
Show:
- Successful cleanups
- Successful project deletions
- Failures with reason
- Total reclaimed space
- Manifest entries written

## Error handling
The design should keep error handling focused on real boundary cases:
- Missing directories after scan
- Permission errors
- Trash operation failures
- Manifest write failures
- Git metadata read failures

These errors should be surfaced clearly in the result screen, but should not automatically abort the entire run unless a global precondition fails.

## Performance model
Recursive scan performance should be protected by:
- Lightweight discovery first
- Strong directory pruning
- Deferred size analysis
- Limited concurrency for filesystem operations

The UI should show discovered projects early and progressively fill in sizes and metadata instead of blocking until full analysis finishes.

## Testing strategy
### Unit tests
Cover:
- Project detection rules per language
- Multi-select project-type filtering with default-all-selected behavior
- Generated-directory mapping per language
- Last-used estimation priority and fallback behavior

### Integration tests
Cover:
- Scanning a synthetic workspace with mixed languages
- Pruned traversal behavior
- Correct action execution for cleanup vs project deletion
- Manifest writes only after successful full-project deletion
- Safety rule enforcement for baseDir-only deletion

### UI tests
Cover:
- Default selected project types
- Candidate filtering and view-all toggle
- Per-project action changes
- Final confirmation summary correctness
- Result rendering for mixed success and failure cases

## Edge cases
### Mixed or nested projects
- Prefer normalized project roots over aggressive nested discovery.
- Support a single primary language for the first version.
- Leave room for future monorepo-specific logic.

### Git edge cases
- No remote present
- Multiple remotes present
- SSH and HTTPS remote URLs
- Broken `.git` metadata

### Deletion edge cases
- Target moved or deleted after scan
- Partial per-project cleanup failure
- Trash operation unavailable for a target

### Scale edge cases
- Very large workspaces
- Many projects under one base directory
- Projects with extremely large generated directories

## Recommended implementation direction
Build the first version as a core engine plus a React Ink TUI shell. Keep the user experience fully interactive while preserving clean module boundaries for detection, estimation, sizing, pruning, and manifest recording.