# BeadsBoard — Agent Context

## What This Project Is
BeadsBoard is a standalone localhost Kanban web UI for the Beads (bd) issue tracker with Dolt backend. Connects to Dolt sql-server via MySQL protocol. Express + React 19 + Vite. Localhost only, no auth.

## Architecture
- **Backend:** Express 5, TypeScript, Node.js, mysql2 driver
- **Frontend:** React 19, Vite, TailwindCSS v4, @dnd-kit/core
- **Database:** Dolt (MySQL-compatible), accessed via mysql2 pool
- **Testing:** Vitest (NOT Jest)
- **Task tracking:** Beads (bd CLI, prefix: BB)
- **Monorepo:** npm workspaces (packages/server, packages/client)

## Key Design Decisions
- No auth — localhost only (127.0.0.1 binding)
- Direct SQL against Dolt schema — reads bd's actual tables (issues, dependencies, events/activity)
- Pool switches database via `USE db` / recreate pool — see `switchDatabase()` in db.ts
- Optimistic UI updates with server reconciliation on failure
- 30-second polling (no WebSockets for simplicity)

## Project Structure
```
packages/
  server/
    src/
      config/       db.ts, env.ts
      services/     issueService.ts, projectService.ts, activityService.ts
      routes/       issues.ts, projects.ts, activity.ts, health.ts
      middleware/   errorHandler.ts
      __tests__/
  client/
    src/
      types/        index.ts (Issue, Priority, Status constants)
      services/     api.ts (all fetch calls)
      store/        useAppStore.ts (React state, no Zustand)
      hooks/        useIssues.ts
      components/
        board/      KanbanBoard.tsx, KanbanColumn.tsx, IssueCard.tsx
        filters/    FilterBar.tsx
        issues/     IssueDetailPanel.tsx
        layout/     Header.tsx, ActivitySidebar.tsx
      __tests__/
```

## Conventions
- **Response format:** `{ success: boolean, data?: T, error?: string }`
- **Services:** singleton pattern — `export async function fooService()` (stateless)
- **Error handling:** `asyncHandler` wrapper in middleware/errorHandler.ts
- **State:** `useAppStore` hook — no external state library
- **Tests:** Vitest, vi.mock for db/fetch, no jest globals
- **Imports:** Always use `.js` extension in TypeScript imports (Node ESM compat)

## Beads Schema (Dolt tables)
BeadsBoard reads from `bd`-created Dolt databases. Key tables:
- `issues` — id (VARCHAR, e.g. "PROJ-1"), title, description, status, priority (0-3), type, labels (CSV), assignee, created_at, updated_at
- `dependencies` — blocker_id, blocked_id (may not exist in all projects)
- `events` / `activity` / `issue_events` — activity log (optional, tried in order)

## Current Work
- Stories: `docs/stories/*.md`
- Tests: `packages/server/src/__tests__/*.test.ts`, `packages/client/src/__tests__/*.test.ts`

## Running Locally
```bash
# 1. Install deps
npm install

# 2. Copy env
cp .env.example .env
# Edit DOLT_DATABASE if you have a specific db to connect on startup

# 3. Start dolt sql-server in your project:
# cd /media/bob/I/AI_Projects/FlowInCash && dolt sql-server

# 4. Start dev servers (both client and server)
npm run dev

# Frontend: http://localhost:5173
# API: http://localhost:3001
```

<!-- BEGIN BEADS INTEGRATION -->
## Issue Tracking with bd (beads)

**IMPORTANT**: This project uses **bd (beads)** for ALL issue tracking. Do NOT use markdown TODOs, task lists, or other tracking methods.

### Why bd?

- Dependency-aware: Track blockers and relationships between issues
- Git-friendly: Auto-syncs to JSONL for version control
- Agent-optimized: JSON output, ready work detection, discovered-from links
- Prevents duplicate tracking systems and confusion

### Quick Start

**Check for ready work:**

```bash
bd ready --json
```

**Create new issues:**

```bash
bd create "Issue title" --description="Detailed context" -t bug|feature|task -p 0-4 --json
bd create "Issue title" --description="What this issue is about" -p 1 --deps discovered-from:bd-123 --json
```

**Claim and update:**

```bash
bd update bd-42 --status in_progress --json
bd update bd-42 --priority 1 --json
```

**Complete work:**

```bash
bd close bd-42 --reason "Completed" --json
```

### Issue Types

- `bug` - Something broken
- `feature` - New functionality
- `task` - Work item (tests, docs, refactoring)
- `epic` - Large feature with subtasks
- `chore` - Maintenance (dependencies, tooling)

### Priorities

- `0` - Critical (security, data loss, broken builds)
- `1` - High (major features, important bugs)
- `2` - Medium (default, nice-to-have)
- `3` - Low (polish, optimization)
- `4` - Backlog (future ideas)

### Workflow for AI Agents

1. **Check ready work**: `bd ready` shows unblocked issues
2. **Claim your task**: `bd update <id> --status in_progress`
3. **Work on it**: Implement, test, document
4. **Discover new work?** Create linked issue:
   - `bd create "Found bug" --description="Details about what was found" -p 1 --deps discovered-from:<parent-id>`
5. **Complete**: `bd close <id> --reason "Done"`

### Auto-Sync

bd automatically syncs with git:

- Exports to `.beads/issues.jsonl` after changes (5s debounce)
- Imports from JSONL when newer (e.g., after `git pull`)
- No manual export/import needed!

### Important Rules

- ✅ Use bd for ALL task tracking
- ✅ Always use `--json` flag for programmatic use
- ✅ Link discovered work with `discovered-from` dependencies
- ✅ Check `bd ready` before asking "what should I work on?"
- ❌ Do NOT create markdown TODO lists
- ❌ Do NOT use external issue trackers
- ❌ Do NOT duplicate tracking systems

For more details, see README.md and docs/QUICKSTART.md.

<!-- END BEADS INTEGRATION -->

## Landing the Plane (Session Completion)

**When ending a work session**, you MUST complete ALL steps below. Work is NOT complete until `git push` succeeds.

**MANDATORY WORKFLOW:**

1. **File issues for remaining work** - Create issues for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **PUSH TO REMOTE** - This is MANDATORY:
   ```bash
   git pull --rebase
   bd sync
   git push
   git status  # MUST show "up to date with origin"
   ```
5. **Clean up** - Clear stashes, prune remote branches
6. **Verify** - All changes committed AND pushed
7. **Hand off** - Provide context for next session

**CRITICAL RULES:**
- Work is NOT complete until `git push` succeeds
- NEVER stop before pushing - that leaves work stranded locally
- NEVER say "ready to push when you are" - YOU must push
- If push fails, resolve and retry until it succeeds
