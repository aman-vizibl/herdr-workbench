# Herdr Workbench

A personal layout for [Herdr](https://herdr.dev): an IDE-like workspace around your terminals and coding agents.

- **Left sidebar:** spaces grouped into folders per machine, plus an agents list where you can mark agents unread and pin them.
- **Tab bar:** terminal tabs with agent status, and Files / Changes buttons that toggle the right panel.
- **Right panel:** a file explorer with file-type icons and git marks, project-wide search (ripgrep), and a git panel with a commit graph, staging and commits.
- **Editor pane:** opens beside the terminal, with tabs, Markdown/CSV/SVG/PDF/image previews, and **mermaid diagrams rendered in Markdown preview**.
- **Diff viewer:** side-by-side or unified diffs, per-hunk staging, file history.
- **Status bar:** machine, repo and subfolder, branch with ahead/behind and change counts, the focused agent (program icon, status, time working) and every other agent as a clickable icon.

## Install

1. Install Herdr from [herdr.dev](https://herdr.dev) and start it once, so it creates `~/.config/herdr-app`.
2. Clone and run the installer:

   ```sh
   git clone https://github.com/aman-vizibl/herdr-workbench.git
   cd herdr-workbench
   ./install.sh
   ```

   The script:
   - copies `mods/*` and `layouts/workbench.json` into `~/.config/herdr-app` (or `$HERDR_APP_HOME`). It skips anything that already exists; `./install.sh --force` backs those up and replaces them;
   - merges `keys.json` into yours, keeping any key you already use, after backing up your file;
   - switches Herdr to the layout.
3. If the layout didn't switch, press **Cmd+Shift+L** (Ctrl+Shift+L on Linux) in Herdr and pick **workbench**.

Herdr reloads mods and layouts live, so you don't need to restart it. To switch back, press Cmd+Shift+L again. To uninstall, delete `layouts/workbench.json` and the mod folders it added.

### Manual install

```sh
cp -R mods/* ~/.config/herdr-app/mods/
cp layouts/workbench.json ~/.config/herdr-app/layouts/
```

Then merge `keys.json` into `~/.config/herdr-app/keys.json` by hand and check each mod with `herdr-app check ~/.config/herdr-app/mods/<name>`.

## Requirements

| Tool | For | Required |
|---|---|---|
| `git` | file marks, git panel, diffs, status bar | yes |
| `rg` (ripgrep) | project search | for search |
| `mmdc` (`npm i -g @mermaid-js/mermaid-cli`) | mermaid diagrams in Markdown preview | optional |
| `gh` | GitHub check status in the git panel | optional |
| `claude` or `codex` CLI | "Write commit message" in the git panel | optional |
| Poppler, Python 3.9+, headless Chromium | PDF and HTML previews in the editor | optional |

macOS is the main target. Most of it works on Linux.

## Keys added

| Key | Does |
|---|---|
| Cmd+Shift+F | toggle project search |
| F4 / Shift+F4 | next / previous search match |
| Cmd+Alt+1…9 | jump to the nth agent in the list |
| Cmd+Z | undo the last move, rename or trash in the file explorer |
| Cmd+Alt+C / Cmd+Alt+Shift+C | copy path / relative path (file explorer) |
| Cmd+Backspace | move to Trash (file explorer) |
| Cmd+S, Cmd+W, Cmd+F, Cmd+\\ … | save, close tab, find, split inside the editor |

## What's inside

| Mod | Origin |
|---|---|
| `workbench-tabs`, `workbench-status` | this repo |
| `spaces-sidebar`, `mark-agents-unread`, `file-explorer`, `project-search`, `git-panel`, `git-diff`, `file-editor`, `editor-links`, `powertools-settings` | [herdr-powertools](https://github.com/stefanoginella/herdr-powertools) by Stefano Ginella |

The layout also uses Herdr's built-in `workspace-chrome` and `pane` mods, which ship with Herdr.

## License

The herdr-powertools mods are under the Apache License 2.0; see `third_party/herdr-powertools-LICENSE` and `third_party/herdr-powertools-NOTICE`. `file-editor` is modified here: `mermaid.js` was added and the Markdown preview in `main.js` now renders ```` ```mermaid ```` blocks.
