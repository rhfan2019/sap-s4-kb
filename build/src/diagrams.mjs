// archify diagrams: content/diagrams/<id>.<type>.json → site/dia-<id>.html (+ iframe embed), cached by JSON sha256.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ID_RE } from './schema.mjs';
import { esc, DIAGRAM_MISSING } from './html.mjs';

export const MISSING_HTML = DIAGRAM_MISSING;
export const DEFAULT_CACHE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../.cache/diagrams');
export const ARCHIFY_BIN = path.join(os.homedir(), '.claude/skills/archify/bin/archify.mjs');

/** First useful line of an archify --json failure (stdout) or of stderr. */
export function archifyFailure(stdout = '', stderr = '') {
  try {
    const r = JSON.parse(stdout);
    const d = r.diagnostics?.[0];
    if (d?.message) return `archify ${r.failedStage ?? 'finalize'} 未通过：${d.message}`;
    if (r.error) return `archify：${r.error.message ?? r.error}`;
  } catch { /* not JSON */ }
  const line = `${stderr}\n${stdout}`.split('\n').map(s => s.trim()).find(Boolean);
  return line ? `archify：${line}` : 'archify 失败（无输出）';
}

/** Default runner: archify finalize (validation + real-browser check; needs Chrome). Throws on failure. */
export function archifyRunner({ type, jsonPath, outHtml }) {
  if (!fs.existsSync(ARCHIFY_BIN)) throw new Error(`未找到 archify：${ARCHIFY_BIN}`);
  const p = spawnSync(process.execPath,
    [ARCHIFY_BIN, 'finalize', type, jsonPath, outHtml, '--quality', 'showcase', '--json'],
    { cwd: path.dirname(outHtml), encoding: 'utf8', timeout: 300_000, maxBuffer: 64 * 1024 * 1024 });
  if (p.error) throw new Error(`archify 无法运行：${p.error.message}`);
  if (p.status !== 0) throw new Error(archifyFailure(p.stdout, p.stderr));
}

const firstLine = e => String(e?.message ?? e).split('\n').map(s => s.trim()).find(Boolean) ?? '未知错误';

/** Insert <base target="_top"> right after the opening <head> so in-diagram links navigate the whole page. */
export function injectBaseTop(html) {
  const base = '<base target="_top">';
  const m = /<head(\s[^>]*)?>/i.exec(html);
  return m ? html.slice(0, m.index + m[0].length) + base + html.slice(m.index + m[0].length) : base + html;
}

const SAFE_HREF = /^[A-Za-z0-9][A-Za-z0-9._-]*\.html(?:[?#][^\s"'<>]*)?$/; // archify relativeHtmlHref, loosely

/** [{href, label}] of node links in an archify JSON (node href / drilldowns), document order, deduped by href. */
export function diagramLinks(json) {
  const out = [];
  const seen = new Set();
  const add = (href, label) => {
    if (typeof href !== 'string' || !SAFE_HREF.test(href) || seen.has(href)) return;
    seen.add(href);
    out.push({ href, label: String(label ?? href) });
  };
  const walk = v => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    if (!Array.isArray(v.drilldowns)) add(v.href, v.label); // drilldowns wins over href (archify rule)
    for (const k of Object.keys(v)) if (k !== 'meta') walk(v[k]);
  };
  walk(json);
  return out;
}

/*
 * Spike result (Task 5): archify's viewer handles node clicks in JS (location.assign inside the frame, adding
 * ?from=), so <base target="_top"> alone does not navigate the whole page. The "图中对象" list below the figure
 * is the brief's fallback, so every linked object is reachable with a plain top-level link.
 */
function embedHtml(id, title, links) {
  const figure = `<figure class="diagram"><iframe class="diagram-frame" src="dia-${id}.html" title="${esc(title)} 流程图" loading="lazy"></iframe>`
    + `<figcaption><a href="dia-${id}.html">全屏打开</a></figcaption></figure>`;
  if (!links.length) return figure;
  return `${figure}<nav class="diagram-links" aria-label="图中对象"><span class="diagram-links-label">图中对象</span>`
    + links.map(l => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('') + '</nav>';
}

/**
 * Render every diagram referenced by some page.
 * Returns { embeds: Map<diagramId, figure HTML | MISSING_HTML>, warnings: string[] }. Never throws for a bad diagram.
 * cacheOnly (CLI --no-diagrams): use cached output only, never run archify.
 */
export function renderDiagrams(pages, {
  contentDir, outDir, cacheDir = DEFAULT_CACHE_DIR, runner = archifyRunner, cacheOnly = false,
} = {}) {
  const embeds = new Map();
  const warnings = [];
  const rel = f => path.relative(contentDir, f);

  const users = new Map(); // diagramId → pages referencing it, in page order
  for (const p of pages) if (p.diagram) {
    if (!users.has(p.diagram)) users.set(p.diagram, []);
    users.get(p.diagram).push(p);
  }
  if (!users.size) return { embeds, warnings };

  const pageIds = new Set(pages.map(p => p.id));
  const diaDir = path.join(contentDir, 'diagrams');
  const files = fs.existsSync(diaDir) ? fs.readdirSync(diaDir).sort() : [];

  for (const [id, refs] of users) {
    const fail = reason => {
      embeds.set(id, MISSING_HTML);
      warnings.push(`${refs.map(p => rel(p.file)).join('、')}: 图 "${id}" 未生成 — ${reason}`);
    };
    if (!ID_RE.test(id)) { fail(`diagram id 不符合格式 ${ID_RE}`); continue; }

    const matches = files.filter(n => n.startsWith(`${id}.`) && /^[A-Za-z0-9]+\.json$/.test(n.slice(id.length + 1)));
    if (!matches.length) { fail(`找不到 ${path.join('diagrams', `${id}.<type>.json`)}`); continue; }
    if (matches.length > 1) {
      fail(`同一个 id 有多个文件：${matches.map(n => path.join('diagrams', n)).join('、')}`);
      continue;
    }
    const jsonPath = path.join(diaDir, matches[0]);
    const type = matches[0].slice(id.length + 1, -'.json'.length);

    const hash = crypto.createHash('sha256').update(fs.readFileSync(jsonPath)).digest('hex').slice(0, 12);
    const entry = path.join(cacheDir, `${id}-${hash}`);
    const cached = path.join(entry, `dia-${id}.html`);

    if (!fs.existsSync(cached)) {
      if (cacheOnly) { fail(`缓存中没有当前版本（--no-diagrams 不运行 archify）`); continue; }
      try {
        fs.rmSync(entry, { recursive: true, force: true }); // leftovers of a failed attempt
        fs.mkdirSync(entry, { recursive: true });
        runner({ type, jsonPath, outHtml: cached });
        if (!fs.existsSync(cached)) throw new Error(`archify 未生成 ${path.basename(cached)}`);
      } catch (e) {
        fs.rmSync(entry, { recursive: true, force: true });
        fail(`${path.join('diagrams', matches[0])}: ${firstLine(e)}`);
        continue;
      }
    }

    let links = [];
    try { links = diagramLinks(JSON.parse(fs.readFileSync(jsonPath, 'utf8'))); } catch { /* archify accepted it; list is optional */ }
    links = links.filter(l => {
      const ok = pageIds.has(l.href.replace(/[?#].*$/, '').slice(0, -'.html'.length));
      if (!ok) warnings.push(`${path.join('diagrams', matches[0])}: 节点链接 ${l.href} 指向不存在的页面（图中点击会是死链）`);
      return ok;
    });
    fs.writeFileSync(path.join(outDir, `dia-${id}.html`), injectBaseTop(fs.readFileSync(cached, 'utf8')));
    embeds.set(id, embedHtml(id, refs[0].title, links));
  }
  return { embeds, warnings };
}
