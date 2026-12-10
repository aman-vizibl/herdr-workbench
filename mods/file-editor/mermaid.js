import { exec, writeTextFile, appHome, theme, checking } from "herdr";

const MMDC = ["mmdc", "/opt/homebrew/bin/mmdc", "/usr/local/bin/mmdc"];
// Outside mods/ so writing a diagram doesn't hot-reload the mod.
const DIR = "data/file-editor-mermaid";
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const BLANK = /^[ \t]*$/;
const MAX_DIAGRAMS = 32;
const diagrams = new Map();

function hash(str) {
  let a = 5381, b = 52711;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = (a * 33) ^ c; b = (b * 33) ^ c; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

function fences(display, from, to) {
  const out = [];
  let open = null;
  for (let at = from; at < to;) {
    let nl = display.indexOf("\n", at);
    if (nl < 0 || nl > to) nl = to;
    const next = nl < to ? nl + 1 : to;
    const line = display.slice(at, nl).replace(/\r$/, "");
    const m = FENCE.exec(line);
    if (open) {
      if (m && m[1][0] === open.marker[0] && m[1].length >= open.marker.length && BLANK.test(m[2])) {
        if (open.mermaid && out.length < MAX_DIAGRAMS)
          out.push({ start: open.start, end: next, source: display.slice(open.body, at).replace(/\r?\n$/, "") });
        open = null;
      }
    } else if (m && (m[1][0] === "~" || !m[2].includes("`"))) {
      const lang = m[2].trim().split(/[\s{]/, 1)[0].toLowerCase();
      open = { marker: m[1], start: at, body: next, mermaid: lang === "mermaid" };
    }
    at = next;
  }
  return out;
}

export function splitMermaid(blocks, display) {
  if (!/(`{3,}|~{3,})[ \t]*mermaid/i.test(display)) return null;
  const all = blocks ?? [{ type: "text", start: 0, end: display.length, text: display, prefixLength: 0 }];
  const out = [];
  let found = false;
  for (const block of all) {
    if (block.type !== "text") { out.push(block); continue; }
    const here = fences(display, block.start, block.end);
    if (!here.length) { out.push(block); continue; }
    found = true;
    const prefixLength = block.prefixLength ?? 0;
    const bom = block.start === 0 && display.charCodeAt(0) === 0xfeff ? 1 : 0;
    const prefix = block.text.slice(bom, bom + prefixLength);
    const text = (start, end) => {
      if (!display.slice(start, end).trim()) return;
      const lead = start === 0 && bom ? 1 : 0;
      out.push({ type: "text", start, end, prefixLength,
        text: display.slice(start, start + lead) + prefix + display.slice(start + lead, end) });
    };
    let at = block.start;
    for (const f of here) {
      text(at, f.start);
      out.push({ type: "mermaid", start: f.start, end: f.end, source: f.source });
      at = f.end;
    }
    text(at, block.end);
  }
  return found ? out : null;
}

const dark = () => {
  const bg = /^#?([0-9a-f]{6})/i.exec(theme().background ?? "")?.[1];
  if (!bg) return true;
  const [r, g, b] = [0, 2, 4].map(i => parseInt(bg.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
};

async function draw(key, source, isDark) {
  const dir = `${appHome()}/${DIR}`, input = `${dir}/${key}.mmd`, output = `${dir}/${key}.png`;
  await exec("mkdir", ["-p", dir]);
  await writeTextFile(input, source, null).catch(() => null);
  let r = null, missing = true;
  for (const bin of MMDC) {
    try {
      r = await exec(bin, ["-q", "-i", input, "-o", output, "-t", isDark ? "dark" : "default", "-b", "transparent", "-s", "2"], { timeout: 60000 });
      missing = false;
      break;
    } catch { /* not on this path */ }
  }
  if (missing) throw new Error("Mermaid diagrams need mermaid-cli: npm install -g @mermaid-js/mermaid-cli");
  if (r.code !== 0) throw new Error((r.stderr || r.stdout).trim().split("\n").slice(0, 6).join("\n") || `mmdc exited with ${r.code}`);
  const size = await exec("sips", ["-g", "pixelWidth", "-g", "pixelHeight", output]);
  const width = Number(/pixelWidth:\s*(\d+)/.exec(size.stdout)?.[1]), height = Number(/pixelHeight:\s*(\d+)/.exec(size.stdout)?.[1]);
  if (!width || !height) throw new Error("Could not read the diagram's size");
  return { file: `${DIR}/${key}.png`, width: width / 2, height: height / 2 };
}

export function mermaidDiagram(source, cx) {
  const isDark = dark(), key = hash(`${isDark}\0${source}`);
  let d = diagrams.get(key);
  if (!d && cx && !checking()) {
    d = { status: "pending" };
    diagrams.set(key, d);
    cx.spawn(async cx => {
      try { Object.assign(d, await draw(key, source, isDark), { status: "ok" }); }
      catch (e) { d.status = "error"; d.error = String(e?.message ?? e); }
      cx.notify();
    });
  }
  return { ...(d ?? { status: "pending" }), retry: () => diagrams.delete(key) };
}
