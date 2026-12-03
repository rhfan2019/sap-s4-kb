// archify diagrams: content/diagrams/<id>.<type>.json → site/dia-<id>.html (+ iframe embed),
// cached by sha256(JSON bytes + archify version).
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

/** Installed archify version (part of the cache key, so an upgrade re-renders). */
export function installedArchifyVersion() {
  try {
    return JSON.parse(fs.readFileSync(path.join(path.dirname(ARCHIFY_BIN), '../package.json'), 'utf8')).version ?? 'unknown';
  } catch { return 'unknown'; }
}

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

/**
 * archify --quality for a diagram: its own meta.quality_profile when that is "standard" (archify's advice for dense
 * ERDs, which cannot avoid every line crossing), otherwise "showcase".
 */
export function archifyQuality(jsonText) {
  try { return JSON.parse(jsonText)?.meta?.quality_profile === 'standard' ? 'standard' : 'showcase'; }
  catch { return 'showcase'; }
}

/** Default runner: archify finalize (validation + real-browser check; needs Chrome). Throws on failure. */
export function archifyRunner({ type, jsonPath, outHtml }) {
  jsonPath = path.resolve(jsonPath); // cwd below is the cache entry, so relative paths would break
  outHtml = path.resolve(outHtml);
  if (!fs.existsSync(ARCHIFY_BIN)) throw new Error(`未找到 archify：${ARCHIFY_BIN}`);
  const quality = archifyQuality(fs.readFileSync(jsonPath, 'utf8'));
  const p = spawnSync(process.execPath,
    [ARCHIFY_BIN, 'finalize', type, jsonPath, outHtml, '--quality', quality, '--json'],
    { cwd: path.dirname(outHtml), encoding: 'utf8', timeout: 300_000, maxBuffer: 64 * 1024 * 1024 });
  if (p.error) throw new Error(`archify 无法运行：${p.error.message}`);
  if (p.status !== 0) throw new Error(archifyFailure(p.stdout, p.stderr));
}

const firstLine = e => String(e?.message ?? e).split('\n').map(s => s.trim()).find(Boolean) ?? '未知错误';

/*
 * Click behaviour inside an embedded diagram (our copy only, never archify's files):
 * - prepareDiagramHtml() unwraps archify's <a class="archify-drilldown-link"> around single-link nodes, so a plain
 *   click focuses the node and opens archify's Semantic Passport (说明 + 子图 buttons) instead of navigating at once;
 *   ERD entities get data-node-drilldowns pointing at their table page, so their passport has an 打开表页 button.
 * - TOP_NAV_SCRIPT sends passport links and double-clicks to the TOP window (archify would navigate its own frame
 *   and add ?from=). It only acts when the diagram is framed; opened full-window (全屏打开) archify behaves normally.
 */
export const TOP_NAV_SCRIPT = `<script data-kb="top-nav">(function () {
  if (window.top === window) return;
  function go(href) {
    var url = new URL(href, location.href);
    url.searchParams.delete('from');
    window.top.location.href = url.href;
  }
  document.addEventListener('click', function (e) {
    if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var a = e.target && e.target.closest && e.target.closest('a.semantic-passport-drilldown[href], a.archify-drilldown-link[href]');
    if (!a) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    go(a.getAttribute('href'));
  }, true);
  document.addEventListener('dblclick', function (e) {
    var g = e.target && e.target.closest && e.target.closest('[data-node-drilldowns]');
    if (!g) return;
    var list;
    try { list = JSON.parse(g.getAttribute('data-node-drilldowns')); } catch (err) { return; }
    if (!list || !list[0] || !list[0].href) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    go(list[0].href);
  }, true);
})();</script>`;

/** Insert <base target="_top"> + TOP_NAV_SCRIPT after <meta charset> (else after <head…>). */
export function injectBaseTop(html) {
  const inject = `<base target="_top">${TOP_NAV_SCRIPT}`;
  const m = /<meta\s+charset\s*=[^>]*>/i.exec(html) ?? /<head(\s[^>]*)?>/i.exec(html);
  return m ? html.slice(0, m.index + m[0].length) + inject + html.slice(m.index + m[0].length) : inject + html;
}

const DRILL_OPEN = /<a class="archify-drilldown-link"[^>]*>/g;

/** Remove archify's link wrapper around single-link nodes (the wrapped <g> keeps its data-node-drilldowns). */
export function unwrapNodeLinks(html) {
  let out = '';
  let i = 0;
  for (const m of html.matchAll(DRILL_OPEN)) {
    if (m.index < i) continue; // inside a wrapper we already handled (never expected)
    const close = html.indexOf('</a>', m.index + m[0].length);
    const nested = html.indexOf('<a', m.index + m[0].length);
    if (close < 0 || (nested >= 0 && nested < close)) continue; // unexpected shape: leave untouched
    out += html.slice(i, m.index) + html.slice(m.index + m[0].length, close);
    i = close + '</a>'.length;
  }
  return out + html.slice(i);
}

/** Add data-node-drilldowns to ERD entity groups: links = [{id, href, label}]. */
export function addEntityDrilldowns(html, links) {
  for (const l of links) {
    const attr = esc(JSON.stringify([{ href: l.href, label: l.label }]));
    const re = new RegExp(`(<g id="node-${l.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" data-node-id="[^"]*")(?![^>]*data-node-drilldowns)`);
    html = html.replace(re, `$1 data-node-drilldowns="${attr}"`);
  }
  return html;
}

/** Our served copy of a rendered diagram: unwrap node links, add ERD entity links, inject top navigation. */
export function prepareDiagramHtml(html, { entityLinks = [] } = {}) {
  return injectBaseTop(addEntityDrilldowns(unwrapNodeLinks(html), entityLinks));
}

/** ERD entities whose id names a table page (table-<id>, case-insensitive): [{id, href, label}]. */
export function erdEntityLinks(json, pageIds) {
  const lower = new Map([...pageIds].map(id => [id.toLowerCase(), id]));
  return (Array.isArray(json?.entities) ? json.entities : []).flatMap(e => {
    const page = typeof e?.id === 'string' && lower.get(`table-${e.id}`.toLowerCase());
    return page ? [{ id: e.id, href: `${page}.html`, label: `打开 ${e.label ?? e.id} 表页` }] : [];
  });
}

const SAFE_HREF = /^[A-Za-z0-9][A-Za-z0-9._-]*\.html(?:[?#][^\s"'<>]*)?$/; // archify relativeHtmlHref, loosely

/** [{href, label}] of node links in an archify JSON (node href / drilldowns), document order, deduped by href. */
export function diagramLinks(json) {
  const seen = new Set();
  return nodeLinks(json).filter(l => SAFE_HREF.test(l.href) && !seen.has(l.href) && seen.add(l.href));
}

/** Every node link: its href, or each drilldown (the first labelled with the node label, the rest with their own). */
function nodeLinks(json) {
  const out = [];
  const walk = v => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v.drilldowns))
      v.drilldowns.forEach((d, i) => {
        if (typeof d?.href === 'string') out.push({ href: d.href, label: String((i === 0 ? v.label : d.label) ?? d.label ?? d.href) });
      });
    else if (typeof v.href === 'string') out.push({ href: v.href, label: String(v.label ?? v.href) });
    for (const k of Object.keys(v)) if (k !== 'meta' && k !== 'drilldowns') walk(v[k]);
  };
  walk(json);
  return out;
}

/** Every string href of a node or drilldown entry (unfiltered, for validation), with node-href-vs-drilldowns rule. */
function allHrefs(json) {
  const out = [];
  const walk = v => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== 'object') return;
    if (!Array.isArray(v.drilldowns) && typeof v.href === 'string') // drilldowns wins over href (archify rule)
      out.push({ href: v.href, label: String(v.label ?? v.href) });
    for (const k of Object.keys(v)) if (k !== 'meta') walk(v[k]);
  };
  walk(json);
  return out;
}

const PAGE_HREF = /^([A-Za-z0-9][A-Za-z0-9._-]*)\.html(?:[?#].*)?$/;

/** null if href is an external http(s) link or a same-directory <existing-page-id>.html[?#…]; else the problem. */
function hrefProblem(href, pageIds) {
  if (/^https?:/i.test(href)) return null;
  const m = PAGE_HREF.exec(href);
  if (!m) return '格式不对（应为同目录的 <页面id>.html）';
  return pageIds.has(m[1]) ? null : '指向不存在的页面';
}

/** Figure + accessible fallback: a "图中对象" list of plain top-level links to every linked node. */
function embedHtml(id, title, links, type) {
  // The overlay (unhidden by site.js) keeps wheel/touch scrolling on the page until the reader clicks into the diagram.
  const figure = `<figure class="diagram" data-diagram-type="${esc(type ?? '')}"><div class="diagram-stage">`
    + `<iframe class="diagram-frame" src="dia-${id}.html" title="${esc(title)} ${type === 'erd' ? '表关系图' : '流程图'}" loading="lazy"></iframe>`
    + `<button type="button" class="diagram-overlay" hidden><span class="diagram-overlay-hint">点击以操作图</span></button></div>`
    + `<figcaption><a href="dia-${id}.html">全屏打开</a></figcaption></figure>`;
  if (!links.length) return figure;
  return `${figure}<nav class="diagram-links" aria-label="图中对象"><span class="diagram-links-label">图中对象</span>`
    + links.map(l => `<a href="${esc(l.href)}">${esc(l.label)}</a>`).join('') + '</nav>';
}

/** BuildErrors for malformed or dead node hrefs: { file: content-relative JSON path, line?, message }. */
function badLinkErrors(relJson, text, bad) {
  const lines = text.split(/\r?\n/);
  return bad.map(({ href, problem }) => {
    const i = lines.findIndex(x => x.includes(JSON.stringify(href)));
    const message = `图中节点链接 ${href} ${problem}`;
    return i >= 0 ? { file: relJson, line: i + 1, message } : { file: relJson, message };
  });
}

/**
 * ERD checks against the system field lists (table-fields/<id>.json, when the entity's table page has one):
 * every attribute exists there with the same type (written TYPE(len) / TYPE(len,dec)); every `references`
 * names an attribute drawn in this diagram.
 */
function erdFieldErrors(d, json, pages, text) {
  if (d.type !== 'erd' || !Array.isArray(json?.entities)) return [];
  const byLower = new Map(pages.filter(p => p.allFields).map(p => [p.id.toLowerCase(), p.allFields]));
  const lines = text.split(/\r?\n/);
  const out = [];
  const push = (needle, message) => {
    const i = lines.findIndex(x => x.includes(JSON.stringify(needle)));
    out.push(i >= 0 ? { file: d.file, line: i + 1, message } : { file: d.file, message });
  };
  const attrsOf = e => (Array.isArray(e?.attributes) ? e.attributes : []).filter(a => a?.name);
  const drawn = new Set(json.entities.flatMap(e => attrsOf(e).map(a => `${e.id}.${a.name}`.toLowerCase())));
  for (const e of json.entities) {
    for (const a of attrsOf(e))
      if (typeof a.references === 'string' && !drawn.has(a.references.toLowerCase()))
        push(a.references, `ERD 字段 ${e.id}-${a.name} 的 references ${a.references} 不是图中的字段`);
    const all = typeof e?.id === 'string' && byLower.get(`table-${e.id}`.toLowerCase());
    if (!all) continue;
    const sys = new Map(all.fields.map(f => [f.name.toLowerCase(), f]));
    for (const a of attrsOf(e)) {
      const f = sys.get(String(a.name).toLowerCase());
      if (!f) { push(a.name, `ERD 实体 ${e.id} 的字段 ${a.name} 不在系统字段清单 table-fields/${all.table}.json 中`); continue; }
      const want = `${f.type}(${f.length}${f.decimals ? `,${f.decimals}` : ''})`;
      if (a.type !== undefined && f.type !== undefined && a.type !== want)
        push(a.name, `ERD 实体 ${e.id} 的字段 ${a.name} 类型 ${a.type} 与系统 ${want} 不一致（table-fields/${all.table}.json）`);
    }
  }
  return out;
}

/** Only the dead-link check (for `check`, which does not render). */
export function checkDiagramLinks(pages, { contentDir }) {
  return scan(pages, contentDir).flatMap(d => d.errors);
}

/** Resolve each referenced diagram: { id, refs, problem? | file, jsonPath, type, bytes, links (live only), errors }. */
function scan(pages, contentDir) {
  const users = new Map(); // diagramId → pages referencing it, in page order
  for (const p of pages) if (p.diagram) {
    if (!users.has(p.diagram)) users.set(p.diagram, []);
    users.get(p.diagram).push(p);
  }
  const pageIds = new Set(pages.map(p => p.id));
  const diaDir = path.join(contentDir, 'diagrams');
  const files = users.size && fs.existsSync(diaDir) ? fs.readdirSync(diaDir).sort() : [];
  return [...users].map(([id, refs]) => {
    const d = { id, refs, errors: [], links: [] };
    if (!ID_RE.test(id)) return { ...d, problem: `diagram id 不符合格式 ${ID_RE}` };
    const matches = files.filter(n => n.startsWith(`${id}.`) && /^[A-Za-z0-9]+\.json$/.test(n.slice(id.length + 1)));
    if (!matches.length) return { ...d, problem: `找不到 ${path.join('diagrams', `${id}.<type>.json`)}` };
    if (matches.length > 1)
      return { ...d, problem: `同一个 id 有多个文件：${matches.map(n => path.join('diagrams', n)).join('、')}` };
    d.file = path.join('diagrams', matches[0]);
    d.jsonPath = path.join(diaDir, matches[0]);
    d.type = matches[0].slice(id.length + 1, -'.json'.length);
    d.bytes = fs.readFileSync(d.jsonPath);
    const text = d.bytes.toString('utf8');
    let json;
    try { json = JSON.parse(text); } catch { /* invalid JSON: archify reports it */ }
    const bad = [];
    const seenBad = new Set();
    for (const { href } of allHrefs(json)) {
      const problem = hrefProblem(href, pageIds);
      if (problem && !seenBad.has(href)) { seenBad.add(href); bad.push({ href, problem }); }
    }
    d.links = diagramLinks(json).filter(l => !hrefProblem(l.href, pageIds));
    d.entityLinks = d.type === 'erd' ? erdEntityLinks(json, pageIds) : [];
    for (const l of d.entityLinks) if (!d.links.some(x => x.href === l.href)) d.links.push({ href: l.href, label: l.id });
    d.errors = [...badLinkErrors(d.file, text, bad), ...erdFieldErrors(d, json, pages, text)];
    return d;
  });
}

/**
 * Render every diagram referenced by some page.
 * Returns { embeds: Map<diagramId, figure HTML | MISSING_HTML>, warnings: string[], errors: BuildError[] }.
 * Never throws for a bad diagram; a node href to a missing page is a BuildError (checked even on cache hits).
 * cacheOnly (CLI --no-diagrams): use cached output only, never run archify.
 */
export function renderDiagrams(pages, {
  contentDir, outDir, cacheDir = DEFAULT_CACHE_DIR, runner = archifyRunner, cacheOnly = false,
  archifyVersion = installedArchifyVersion(),
} = {}) {
  const embeds = new Map();
  const warnings = [];
  const errors = [];
  const rel = f => path.relative(contentDir, f);

  for (const d of scan(pages, contentDir)) {
    const { id, refs } = d;
    const fail = reason => {
      embeds.set(id, MISSING_HTML);
      warnings.push(`${refs.map(p => rel(p.file)).join('、')}: 图 "${id}" 未生成 — ${reason}`);
    };
    if (d.problem) { fail(d.problem); continue; }
    errors.push(...d.errors);

    const hash = crypto.createHash('sha256').update(d.bytes).update(`\0archify@${archifyVersion}`).digest('hex').slice(0, 12);
    const entry = path.join(cacheDir, `${id}-${hash}`);
    const cached = path.join(entry, `dia-${id}.html`);

    if (!fs.existsSync(cached)) {
      if (cacheOnly) { fail(`缓存中没有当前版本（--no-diagrams 不运行 archify）`); continue; }
      try {
        fs.rmSync(entry, { recursive: true, force: true }); // leftovers of a failed attempt
        fs.mkdirSync(entry, { recursive: true });
        runner({ type: d.type, jsonPath: d.jsonPath, outHtml: cached });
        if (!fs.existsSync(cached)) throw new Error(`archify 未生成 ${path.basename(cached)}`);
      } catch (e) {
        fs.rmSync(entry, { recursive: true, force: true });
        fail(`${d.file}: ${firstLine(e)}`);
        continue;
      }
    }

    fs.writeFileSync(path.join(outDir, `dia-${id}.html`), prepareDiagramHtml(fs.readFileSync(cached, 'utf8'), { entityLinks: d.entityLinks }));
    embeds.set(id, embedHtml(id, refs[0].title, d.links, d.type));
  }
  return { embeds, warnings, errors };
}
