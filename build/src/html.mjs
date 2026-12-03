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
  const diagramTitle = /data-diagram-type="erd"/.test(diagramHtml ?? '') ? '表关系图' : '流程图';
  s.diagram = page.diagram ? section('diagram', diagramTitle, diagramHtml || DIAGRAM_MISSING) : '';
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

const typeText = f => `${f.type} ${f.length}${f.decimals ? `,${f.decimals}` : ''}`;

/** Check-table cell: links to table-<check> when that page exists. */
function checkCell(check, lower) {
  if (!check) return '';
  if (check === '*') return '<span class="muted" title="系统字典里显示 *：检查表定义在这个字段所在的结构里">（在结构中定义）</span>';
  const target = lower.get(`table-${check}`.toLowerCase());
  return target ? `<a href="${esc(target)}.html">${esc(check)}</a>` : esc(check);
}

/** "重点字段" section for table pages: the hand-written fields (plain-language desc), plus the system text when known. */
export function fieldsSection(page, pagesById) {
  if (page.type !== 'table' || !page.fields.length) return '';
  const lower = new Map([...pagesById.keys()].map(id => [id.toLowerCase(), id]));
  const sys = new Map((page.allFields?.fields ?? []).map(f => [f.name.toLowerCase(), f]));
  const rows = page.fields.map(f => {
    const s = sys.get(f.name.toLowerCase());
    const isKey = f.key === true || s?.key === true;
    const key = isKey ? ' <span class="chip chip-key">主键</span>' : '';
    const sysText = s?.text ? `<div class="field-systext">系统说明：${esc(s.text)}</div>` : '';
    return `<tr id="f-${esc(f.name)}"><td><code>${esc(f.name)}</code>${key}</td><td>${esc(f.desc)}${sysText}</td><td>${checkCell(f.check ?? s?.checktable, lower)}</td></tr>`;
  }).join('');
  return section('fields', '重点字段', `<div class="table-scroll"><table class="field-table">
<thead><tr><th>字段</th><th>说明</th><th>检查表</th></tr></thead><tbody>${rows}</tbody></table></div>`);
}

/** "全部字段" section: every standard field read from the system (DD03L/DD04T), filterable, key fields marked. */
export function allFieldsSection(page, pagesById) {
  const all = page.type === 'table' ? page.allFields : null;
  if (!all) return '';
  const lower = new Map([...pagesById.keys()].map(id => [id.toLowerCase(), id]));
  const picked = new Set(page.fields.map(f => f.name.toLowerCase()));
  const rows = all.fields.map(f => {
    const isPicked = picked.has(f.name.toLowerCase());
    const chips = (f.key ? ' <span class="chip chip-key">主键</span>' : '')
      + (isPicked ? ` <a class="chip chip-pick" href="#f-${esc(f.name)}">重点</a>` : '');
    return `<tr id="af-${esc(f.name)}"${isPicked ? ' class="is-picked"' : ''}><td><code>${esc(f.name)}</code>${chips}</td>`
      + `<td>${esc(f.text ?? '')}</td><td><code>${esc(f.rollname ?? '')}</code></td><td>${esc(typeText(f))}</td>`
      + `<td>${checkCell(f.checktable, lower)}</td></tr>`;
  }).join('');
  const meta = [all.release && `${esc(all.release)}`, all.date && `读取于 ${esc(all.date)}`].filter(Boolean).join('，');
  return section('all-fields', `全部字段（${all.fields.length} 个）`, `<p class="all-fields-note">从系统字典读出的全部标准字段（${meta}；来源 ${esc(all.source ?? 'DD03L/DD04T')}）。说明是系统里数据元素的短文本，客户自己加的增强字段不列出。标“重点”的字段在上面有详细解释。</p>
<details class="all-fields"><summary>展开全部 ${all.fields.length} 个字段</summary>
<div class="all-fields-tools"><input type="search" class="field-filter" placeholder="过滤：字段名、说明或数据元素…" aria-label="过滤字段" autocomplete="off" spellcheck="false">
<label><input type="checkbox" class="field-only-picked"> 只看主键和重点字段</label><span class="field-count" aria-live="polite"></span></div>
<div class="table-scroll"><table class="field-table all-field-table">
<thead><tr><th>字段</th><th>说明（系统）</th><th>数据元素</th><th>类型</th><th>检查表</th></tr></thead><tbody>${rows}</tbody></table></div></details>`);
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
