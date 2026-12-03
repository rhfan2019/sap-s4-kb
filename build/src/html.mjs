// HTML fragment helpers for site.mjs: page sections, index groups, shared header.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIAGRAM_SLOT } from './markup.mjs';

export const DIAGRAM_MISSING = '<div class="diagram-missing">图未生成</div>';
export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const SITE_NAME = 'SAP 业务知识库';

export const TYPE_LABELS = {
  basics: '基础', process: '流程', concept: '概念', object: '业务对象',
  table: '表', bapi: 'BAPI', enhancement: '增强', tcode: '事务码',
};

/** Index groups, in display order. A group has either `type` or `subgroups`. */
export const INDEX_GROUPS = [
  { title: 'L0 基础', type: 'basics' },
  { title: 'L1 端到端流程', type: 'process' },
  { title: '业务概念', type: 'concept' },
  { title: 'L2 业务对象', type: 'object' },
  { title: 'L3 技术参考', subgroups: ['table', 'bapi', 'enhancement', 'tcode'] },
];

const templatesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../templates');
const cache = new Map();
/** Fill {{name}} placeholders in build/templates/<name>; values are inserted verbatim (pre-escaped). */
export function fillTemplate(name, vars) {
  if (!cache.has(name)) cache.set(name, fs.readFileSync(path.join(templatesDir, name), 'utf8'));
  return cache.get(name).replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');
}

export const chip = type => `<span class="chip chip-${esc(type)}">${esc(TYPE_LABELS[type] ?? type)}</span>`;

export const header = () => `<header class="site-header">
  <div class="site-header-inner">
    <a class="brand" href="index.html">${SITE_NAME}</a>
    <div class="search">
      <input type="search" class="search-input" placeholder="搜索：采购、EKPO、PO…" aria-label="搜索页面" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="search-results">
      <ul class="search-results" id="search-results" role="listbox" hidden></ul>
    </div>
  </div>
</header>`;

export const footer = () => `<footer class="site-footer"><a href="index.html">返回首页</a></footer>`;

const section = (cls, title, inner) => `<section class="section ${cls}"><h2>${title}</h2>${inner}</section>`;

/** Compact link card list: title + chip + summary. */
export function linkList(pages) {
  return `<ul class="link-list">${pages.map(p => `<li><a class="link-card" href="${esc(p.id)}.html">
    <span class="link-title">${esc(p.title)}</span>${chip(p.type)}
    <span class="link-summary">${esc(p.summary)}</span></a></li>`).join('')}</ul>`;
}

export function badges(page) {
  const out = [];
  if (page.verified?.release) {
    const tip = page.verified.date ? ` title="核对日期 ${esc(page.verified.date)}"` : '';
    out.push(`<span class="badge badge-verified"${tip}>${esc(page.verified.release)} 已核对</span>`);
  }
  if (page.unverified.length)
    out.push(`<span class="badge badge-unverified">未核对：${page.unverified.map(esc).join('、')}</span>`);
  return out.length ? `<div class="badges">${out.join('')}</div>` : '';
}

export function pageSections(page, { pagesById, backlinks, diagramHtml }) {
  const refs = ids => ids.map(id => pagesById.get(id)).filter(Boolean);
  const s = {};
  s.prereqs = page.prereqs.length ? section('prereqs', '读这页之前要懂', linkList(refs(page.prereqs))) : '';
  s.diagram = page.diagram ? section('diagram', '流程图', diagramHtml || DIAGRAM_MISSING) : '';
  s.sources = page.sources.length
    ? section('sources', '出处', `<ol class="source-list">${page.sources.map((src, i) => {
      const t = esc(src.title);
      const link = /^https?:\/\//i.test(src.url)
        ? `<a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${t}</a>` : t;
      return `<li id="src-${i + 1}">${link}</li>`;
    }).join('')}</ol>`)
    : '';
  s.related = page.related.length ? section('related', '相关页面', linkList(refs(page.related))) : '';
  s.backlinks = backlinks.length ? section('backlinks', '被这些页面引用', linkList(backlinks)) : '';
  return s;
}

const BODY_OPEN = '<article class="card body">', BODY_CLOSE = '</article>';

/**
 * Splice the 流程图 section into the body where renderBody left DIAGRAM_SLOT (closing and reopening the body card).
 * Returns { body, diagram } for page.html: without a slot the body is unchanged and the diagram keeps its place after it.
 * The body template var holds the inner html of the card; empty cards left by a slot at either end are dropped.
 */
export function placeDiagram(bodyHtml, diagramSection, diagramSlot) {
  if (!diagramSlot) return { body: bodyHtml, diagram: diagramSection };
  const body = bodyHtml.replace(DIAGRAM_SLOT, () => `${BODY_CLOSE}\n  ${diagramSection}\n  ${BODY_OPEN}`);
  return { body, diagram: '' };
}

/** Drop body cards with nothing in them (a diagram marker at the very start or end of the body). */
export const dropEmptyCards = html => html.replace(/<article class="card body">\s*<\/article>\s*/g, '');

/** "关键字段" section for table pages; check tables link to table-<check> when that page exists. */
export function fieldsSection(page, pagesById) {
  if (page.type !== 'table' || !page.fields.length) return '';
  const lower = new Map([...pagesById.keys()].map(id => [id.toLowerCase(), id]));
  const rows = page.fields.map(f => {
    let check = '';
    if (f.check) {
      const target = lower.get(`table-${f.check}`.toLowerCase());
      check = target ? `<a href="${esc(target)}.html">${esc(f.check)}</a>` : esc(f.check);
    }
    const key = f.key === true ? ' <span class="chip chip-key">主键</span>' : '';
    return `<tr id="f-${esc(f.name)}"><td><code>${esc(f.name)}</code>${key}</td><td>${esc(f.desc)}</td><td>${check}</td></tr>`;
  }).join('');
  return section('fields', '关键字段', `<div class="table-scroll"><table class="field-table">
<thead><tr><th>字段</th><th>说明</th><th>检查表</th></tr></thead><tbody>${rows}</tbody></table></div>`);
}

export const borLabel = page =>
  page.type === 'object' && page.bor ? `<span class="bor">BOR: ${esc(page.bor)}</span>` : '';

export function indexGroups(pages) {
  const of = type => pages.filter(p => p.type === type);
  return INDEX_GROUPS.map(g => {
    if (g.type) {
      const list = of(g.type);
      return list.length ? `<section class="group"><h2>${g.title}</h2>${linkList(list)}</section>` : '';
    }
    const subs = g.subgroups.map(t => [t, of(t)]).filter(([, l]) => l.length);
    if (!subs.length) return '';
    return `<section class="group"><h2>${g.title}</h2>${subs.map(([t, l]) =>
      `<div class="subgroup"><h3>${TYPE_LABELS[t]}</h3>${linkList(l)}</div>`).join('')}</section>`;
  }).filter(Boolean).join('\n');
}
