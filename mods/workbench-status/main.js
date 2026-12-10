import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, agents, focused, theme, run, window, keys, exec, checking } from "herdr";

const POLL_MS = 5000;
const ICON = (name) => `mods/workspace-chrome/${name}.svg`;
const STATUS_ORDER = ["blocked", "done", "working", "idle"];
const MAX_AGENT_ICONS = 10;

function formatShortcut(keys, mac) {
  const labels = mac
    ? { control: "⌃", alt: "⌥", shift: "⇧", platform: "⌘", function: "Fn" }
    : { control: "Ctrl", alt: "Alt", shift: "⇧", platform: "Super", function: "Fn" };
  const modifier = new Map([
    ["ctrl", "control"], ["alt", "alt"], ["shift", "shift"], ["fn", "function"],
    ["cmd", "platform"], ["super", "platform"], ["win", "platform"],
    ["secondary", mac ? "platform" : "control"],
  ]);
  const stroke = (keys ?? "").split(/\s+/).filter(Boolean)[0];
  if (!stroke) return "";
  const parts = stroke.split("-");
  const key = parts.pop();
  const held = new Set(parts.map((p) => modifier.get(p.toLowerCase())).filter(Boolean));
  const label = key.length === 1 ? key.toUpperCase() : key[0].toUpperCase() + key.slice(1);
  return [...Object.keys(labels).filter((m) => held.has(m)).map((m) => labels[m]), label].join(mac ? "" : " ");
}

function elapsed(since) {
  if (!since) return "";
  const s = Math.max(0, Math.floor((Date.now() - since) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ${m % 60}m` : `${Math.floor(h / 24)}d`;
}

function parseStatus(out) {
  const g = { ahead: 0, behind: 0, upstream: false, staged: 0, modified: 0, untracked: 0, conflicts: 0 };
  for (const line of out.split("\n")) {
    if (line.startsWith("# branch.upstream ")) g.upstream = true;
    else if (line.startsWith("# branch.ab ")) {
      const m = /\+(\d+) -(\d+)/.exec(line);
      if (m) { g.ahead = Number(m[1]); g.behind = Number(m[2]); }
    } else if (line.startsWith("1 ") || line.startsWith("2 ")) {
      const xy = line.slice(2, 4);
      if (xy[0] !== ".") g.staged++;
      if (xy[1] !== ".") g.modified++;
    } else if (line.startsWith("u ")) g.conflicts++;
    else if (line.startsWith("? ")) g.untracked++;
  }
  return g;
}

export default class VizStatus extends View {
  init(_props, cx) {
    this.git = null;
    this.where = null;
    this.key = null;
    this.busy = false;
    if (checking()) return;
    cx.timer.every(POLL_MS, (cx) => {
      if (window()?.visible === false) return;
      if (window()?.active !== false) this.refresh(cx, true);
      cx.notify();
    });
  }

  refresh(cx, force = false) {
    const f = focused(), space = spaces().find((s) => s.active);
    const cwd = f?.cwd ?? null, on = space?.machine ?? null;
    const key = JSON.stringify([cwd, on]);
    if (!force && key === this.key) return;
    const changed = key !== this.key;
    this.key = key;
    if (changed) { this.git = null; this.where = null; }
    if (!cwd || this.busy) return;
    this.busy = true;
    cx.spawn(async (cx) => {
      try {
        const opts = { cwd, on, timeout: 8000 };
        const [top, st] = await Promise.all([
          exec("git", ["rev-parse", "--show-toplevel"], opts).catch(() => null),
          exec("git", ["--no-optional-locks", "-c", "core.fsmonitor=false", "status", "--porcelain=v2", "--branch", "--untracked-files=normal"], opts).catch(() => null),
        ]);
        if (this.key !== key) return;
        const root = top?.code === 0 ? top.stdout.trim() : null;
        const repo = root ? root.split("/").pop() : null;
        const sub = root && cwd.startsWith(root) ? cwd.slice(root.length).replace(/^\//, "") : "";
        const homeish = cwd.replace(/^\/(Users|home)\/[^/]+/, "~");
        this.where = repo ? { repo, sub } : { folder: homeish };
        this.git = root && st?.code === 0 ? parseStatus(st.stdout) : null;
      } finally {
        this.busy = false;
        cx.notify();
      }
    });
  }

  openPanel(child) {
    run("layout.select", { stack: "panel-body", child });
    run("layout.show", { id: "panel" });
  }

  hint() {
    const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
    const key = formatShortcut(b?.keys, window()?.platform === "macos");
    return key || "";
  }

  item(id, t, children, onClick, tip) {
    let el = h_flex().id(id).gap(6).items_center().flex_none().px(6).h(22).rounded(5);
    if (onClick) el = el.cursor_pointer().hover((s) => s.bg(t.hover).text_color(t.foreground)).on_click(() => onClick());
    if (tip) el = el.tooltip(tip);
    return el.children(children);
  }

  render(cx) {
    this.refresh(cx);
    const t = theme();
    const space = spaces().find((s) => s.active);
    const f = focused();
    const list = agents();
    const color = { blocked: t.blocked, done: t.done, working: t.working, idle: t.idle };
    const me = list.find((a) => a.address === f?.agent || a.focused);
    const g = this.git, w = this.where;
    const dot = (c) => div().size(6).rounded(3).flex_none().bg(c);
    const icon = (name, c = t.muted) => svg(ICON(name)).size(13).flex_none().text_color(c);
    const num = (n, c, prefix) => n > 0 ? div().text_color(c).child(`${prefix}${n}`) : null;

    const programIcon = (p, size = 14) => p?.icon
      ? (p.tint ? svg(p.icon).size(size).flex_none().text_color(t.foreground) : image(p.icon).size(size).flex_none())
      : dot(t.dim);
    const badged = (a) => div().relative().flex_none().child(programIcon(a.program))
      .child(div().absolute().right(-3).bottom(-3).size(7).rounded(4).border_1().border_color(t.chrome).bg(color[a.status] ?? t.dim));
    const focusAgent = (a) => run(a.pane ? "pane.focus" : "agent.focus", a.pane ? { pane: a.pane } : { terminal: a.address });

    const left = [
      this.item("vs-machine", t, [icon(space?.machine ? "server" : "monitor"), ...(space?.machine ? [div().child(space.machine)] : [])],
        null, space?.machine ?? "This computer"),
    ];
    if (w) left.push(this.item("vs-where", t, [
      icon("folder"),
      w.repo ? div().text_color(t.foreground).child(w.repo) : div().child(w.folder),
      ...(w.sub ? [div().text_color(t.dim).child(`/${w.sub}`)] : []),
    ], () => this.openPanel("files"), "Show Files"));
    if (space?.branch || g) {
      const dirty = g ? g.staged + g.modified + g.untracked + g.conflicts : 0;
      left.push(this.item("vs-git", t, [
        icon("git-branch"),
        div().child(space?.branch ?? "detached"),
        ...(g && g.ahead ? [div().text_color(t.foreground).child(`↑${g.ahead}`)] : []),
        ...(g && g.behind ? [div().text_color(t.blocked).child(`↓${g.behind}`)] : []),
        ...(g ? [dirty === 0
          ? icon("circle-check", t.dim)
          : h_flex().gap(5).items_center().children([
              num(g.conflicts, t.ansi1, "!"),
              num(g.staged, t.ansi2, "+"),
              num(g.modified, t.ansi3, "~"),
              num(g.untracked, t.dim, "?"),
            ].filter(Boolean))] : []),
      ], () => this.openPanel("changes"), g
        ? `${g.upstream ? `${g.ahead} ahead · ${g.behind} behind` : "No upstream"} · ${g.staged} staged · ${g.modified} modified · ${g.untracked} untracked${g.conflicts ? ` · ${g.conflicts} conflicts` : ""} — open Changes`
        : "Open Changes"));
    }

    const right = [];
    if (me) right.push(this.item("vs-me", t, [
      programIcon(me.program),
      me.status === "working" ? svg(ICON("spinner")).size(12).flex_none().text_color(t.working).spin(900)
        : me.status === "done" ? icon("circle-check", t.done)
        : dot(color[me.status] ?? t.dim),
      ...(me.status === "working" && me.since ? [div().child(elapsed(me.since))] : []),
    ], null, `${me.program?.name ?? me.app ?? "Agent"} · ${me.status} · ${me.title}`));
    const others = STATUS_ORDER.flatMap((s) => list.filter((a) => a.status === s && a !== me));
    const shown = others.slice(0, MAX_AGENT_ICONS);
    if (shown.length) right.push(h_flex().flex_none().gap(2).items_center().children([
      ...shown.map((a, i) => this.item(`vs-agent-${i}`, t, [badged(a)], () => focusAgent(a),
        `${a.program?.name ?? a.app ?? "Agent"} · ${a.status} · ${a.space_name} / ${a.tab_name}`).when(a.status === "idle", (el) => el.opacity(0.45))),
      ...(others.length > shown.length ? [div().px(4).text_color(t.dim).child(`+${others.length - shown.length}`)] : []),
    ]));
    right.push(this.item("vs-palette", t, [icon("search", t.dim), div().text_color(t.dim).child(this.hint())], () => run("app.palette"), "Commands"));

    return h_flex().size_full().px(8).gap(4).items_center().bg(t.chrome).border_t(1).border_color(t.border)
      .text_size(11.8).text_color(t.muted).overflow_hidden()
      .children(left)
      .child(div().flex_1().min_w(0))
      .children(right);
  }
}
