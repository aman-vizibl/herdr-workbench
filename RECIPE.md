# Workbench

An IDE-like Herdr layout. On the left are spaces in folders and an agent list; in the centre, terminal tabs with an editor pane split beside them. A toggleable right panel holds files, search and git. A status bar at the bottom shows the repo, git state and every agent as an icon.

## What you see

- **Left sidebar (268 px, chrome background):** a brand bar (`workspace-chrome`, 46 px), Spaces (`spaces-sidebar`) above Agents (`mark-agents-unread`), each half the height, and a footer (`workspace-chrome` with `footer: true`, 69 px).
- **Tab bar (42 px, `workbench-tabs`):** tabs with program icon, working spinner or status dot, a + menu, then Files and Changes buttons that toggle the right panel.
- **Main area:** the active tab's panes, with 8 px padding and gaps. Panes have 10 px radius, a 1 px border and an accent border on focus. Each pane has a 30 px header (`pane`).
- **Right panel (368 px, hidden by default, 280–900 px):** a stack of `file-explorer` (files), `project-search` (search) and `git-panel` (changes).
- **Status bar (28 px, `workbench-status`):** a machine icon, then repo name and subfolder, then the branch with ↑ahead ↓behind and `!` conflicts, `+` staged, `~` modified, `?` untracked (a check when clean). On the right are the focused agent's program icon, its status (spinner while working) and time working. Every other agent follows as a program icon with a status dot; idle ones are faded. Last comes the palette shortcut.

## How it behaves

- Files and Changes buttons, and clicking the folder or git items in the status bar, show the panel at that child.
- Clicking an agent icon focuses it.
- The file explorer opens files in a `file-editor` pane split beside the terminal. ```` ```mermaid ```` blocks in its Markdown preview are drawn with `mmdc` and cached in `data/file-editor-mermaid`.
- The git status in the status bar refreshes every 5 s while the window is active, and right away when the focused folder changes.

## Built from

Layout `layouts/workbench.json`. Root `link_handlers: ["editor-links"]`. A zero-height `search-keys` block (`project-search` with `{keys: true, show: {panel, stack: "panel-body", child: "search"}}`) keeps the search keys alive while the panel is hidden. The status bar reads `spaces()`, `agents()` and `focused()`, and runs `git status --porcelain=v2 --branch` with `exec` on the space's machine.

## Watch out

- Write `mod.json` with `"place": "none"` before `main.js` when creating a mod. Otherwise Herdr docks a copy at the right edge.
- Mermaid needs `mmdc` on PATH or in `/opt/homebrew/bin` or `/usr/local/bin`.

## Done when

- The status bar shows the repo, the branch and a change count that updates after editing a file.
- A Markdown file with a mermaid block previews as a diagram.
- The Files and Changes buttons toggle the right panel.
