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

/** Default runner: archify finalize (validation + real-browser check; needs Chrome). Throws on failure. */
export function archifyRunner({ type, jsonPath, outHtml }) {
  jsonPath = path.resolve(jsonPath); // cwd below is the cache entry, so relative paths would break
  outHtml = path.resolve(outHtml);
  if (!fs.existsSync(ARCHIFY_BIN)) throw new Error(`未找到 archify：${ARCHIFY_BIN}`);
  const p = spawnSync(process.execPath,
    [ARCHIFY_BIN, 'finalize', type, jsonPath, outHtml, '--quality', 'showcase', '--json'],
    { cwd: path.dirname(outHtml), encoding: 'utf8', timeout: 300_000, maxBuffer: 64 * 1024 * 1024 });
  if (p.error) throw new Error(`archify 无法运行：${p.error.message}`);
  if (p.status !== 0) throw new Error(archifyFailure(p.stdout, p.stderr));
}

const firstLine = e => String(e?.message ?? e).split('\n').map(s => s.trim()).find(Boolean) ?? '未知错误';

/*
 * archify's viewer handles node clicks in JS and navigates its own frame (location.assign, adding ?from=), so
 * <base target="_top"> alone does not leave the iframe (Task 5 spike). This capture-phase listener runs only when
 * the diagram is framed and only for plain left clicks on single-target node links (Alt/Ctrl/Shift/Meta keep
 * archify's behaviour); it sends the TOP window to the link without archify's ?from=. Opened full-window
 * (全屏打开) the script is inert and archify navigates normally.
 */
export const TOP_NAV_SCRIPT = `<script data-kb="top-nav">(function () {
  if (window.top === window) return;
  document.addEventListener('click', function (e) {
    if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var a = e.target && e.target.closest && e.target.closest('a.archify-drilldown-link[href]');
    if (!a) return;
    var url = new URL(a.getAttribute('href'), location.href);
    url.searchParams.delete('from');
    e.preventDefault();
    e.stopImmediatePropagation();
    window.top.location.href = url.href;
  }, true);
})();</script>`;

/** Insert <base target="_top"> + TOP_NAV_SCRIPT after <meta charset> (else after <head…>); our copy only, never archify's files. */
export function injectBaseTop(html) {
  const inject = `<base target="_top">${TOP_NAV_SCRIPT}`;
  const m = /<meta\s+charset\s*=[^>]*>/i.exec(html) ?? /<head(\s[^>]*)?>/i.exec(html);
  return m ? html.slice(0, m.index + m[0].length) + inject + html.slice(m.index + m[0].length) : inject + html;
}

const SAFE_HREF = /^[A-Za-z0-9][A-Za-z0-9._-]*\.html(?:[?#][^\s"'<>]*)?$/; // archify relativeHtmlHref, loosely

/** [{href, label}] of node links in an archify JSON (node href / drilldowns), document order, deduped by href. */
export function diagramLinks(json) {
  const seen = new Set();
  return allHrefs(json).filter(l => SAFE_HREF.test(l.href) && !seen.has(l.href) && seen.add(l.href));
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
function embedHtml(id, title, links) {
  // The overlay (unhidden by site.js) keeps wheel/touch scrolling on the page until the reader clicks into the diagram.
  const figure = `<figure class="diagram"><div class="diagram-stage">`
    + `<iframe class="diagram-frame" src="dia-${id}.html" title="${esc(title)} 流程图" loading="lazy"></iframe>`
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
    d.errors = badLinkErrors(d.file, text, bad);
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

    fs.writeFileSync(path.join(outDir, `dia-${id}.html`), injectBaseTop(fs.readFileSync(cached, 'utf8')));
    embeds.set(id, embedHtml(id, refs[0].title, d.links));
  }
  return { embeds, warnings, errors };
}
