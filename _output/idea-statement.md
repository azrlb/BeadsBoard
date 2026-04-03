# Idea Statement: BeadsBoard

BeadsBoard is a standalone localhost Kanban web UI for the Beads (bd) issue tracker with Dolt backend. It is built for Bob — a solo developer who uses `bd` CLI across multiple projects and needs a visual task management interface that doesn't require a cloud service, external auth, or any SaaS overhead.

**What it does:** Renders Beads issues as a drag-and-drop Kanban board grouped by status. Connects directly to the Dolt sql-server (MySQL protocol). Supports multi-project switching by auto-discovering `.beads/` directories. Provides rich filtering (label, priority, search), dependency visualization, inline quick-edit, issue detail panels, and a dark-mode-default UI.

**Who it's for:** Bob — and any solo dev running Beads locally who wants a visual board without the friction of a hosted tool.

**Core tech stack:**
- Backend: Node.js + Express 5, TypeScript, mysql2 driver (Dolt MySQL protocol)
- Frontend: React 19 + Vite, TypeScript, TailwindCSS v4
- Drag-and-drop: @dnd-kit/core
- Charts/Viz: dependency graph via react-flow or dagre
- No auth, localhost only (127.0.0.1 binding)
- Monorepo: npm workspaces (packages/server, packages/client)

**Key differentiator:** Zero SaaS. Direct Dolt SQL queries — reads the real bd schema so it's always consistent with what `bd` produces. Acts as a visual layer on top of the CLI, not a replacement.
